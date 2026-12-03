import { Router } from 'express';
import { db } from '../db/config.ts';
import { logActivity } from '../db/init.ts';

const router = Router();

interface DbEmployeeRow {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth: string;
  department_id: number;
  department_name?: string;
  designation: string;
  joining_date: string;
  salary: number;
  experience: number;
  status: string;
  address: string;
  created_at: string;
  updated_at: string;
}

function toEmployeeDTO(row: DbEmployeeRow) {
  return {
    empNo: row.id,
    employeeCode: row.employee_code,
    empName: row.full_name,
    doj: row.joining_date,
    gender: row.gender,
    bsalary: Number(row.salary),
    email: row.email,
    phone: row.phone,
    departmentId: row.department_id,
    departmentName: row.department_name || '',
    designation: row.designation,
    experience: Number(row.experience),
    status: row.status,
  };
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeYearsFromDoj(doj: string): number {
  const joinDate = new Date(`${doj}T00:00:00`);
  if (Number.isNaN(joinDate.getTime())) return 0;
  const now = new Date();
  const diffMs = now.getTime() - joinDate.getTime();
  if (diffMs <= 0) return 0;
  const years = diffMs / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 10) / 10;
}

function generateNextEmployeeCode(): string {
  const rows = db.prepare('SELECT employee_code FROM employees').all() as Array<{ employee_code: string }>;
  let maxNum = 1000;
  for (const row of rows) {
    const match = /^EMP-(\d+)$/.exec(row.employee_code);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `EMP-${maxNum + 1}`;
}

function isValidIsoCalendarDate(dateStr: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

function validateV1Payload(body: Record<string, unknown>):
  | { valid: true; data: { empName: string; doj: string; gender: string; bsalary: number } }
  | { valid: false; error: string } {
  const empName = typeof body.empName === 'string' ? body.empName.trim() : '';
  const doj = typeof body.doj === 'string' ? body.doj.trim() : '';
  const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
  const rawBsalary = Number(body.bsalary);

  if (!empName) {
    return { valid: false, error: 'Employee name (empName) is required and cannot be blank.' };
  }
  if (empName.length > 100) {
    return { valid: false, error: 'Employee name (empName) cannot exceed 100 characters.' };
  }
  if (!isValidIsoCalendarDate(doj)) {
    return { valid: false, error: 'Date of Joining (doj) must be a valid YYYY-MM-DD date.' };
  }
  const today = getTodayIso();
  if (doj > today) {
    return { valid: false, error: 'Date of Joining (doj) cannot be in the future.' };
  }
  if (!['Male', 'Female', 'Other'].includes(gender)) {
    return { valid: false, error: 'Gender must be Male, Female, or Other.' };
  }
  if (!Number.isFinite(rawBsalary) || rawBsalary <= 0 || rawBsalary > 99999999.99) {
    return { valid: false, error: 'Basic Salary (bsalary) must be greater than 0 and up to 99,999,999.99.' };
  }

  const bsalary = Math.round(rawBsalary * 100) / 100;
  return { valid: true, data: { empName, doj, gender, bsalary } };
}

function findEmployeeByEmpNo(empNoParam: string): DbEmployeeRow | undefined {
  const trimmed = empNoParam.trim();
  if (/^\d+$/.test(trimmed)) {
    return db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE e.id = ?`
      )
      .get(Number(trimmed)) as DbEmployeeRow | undefined;
  }
  return db
    .prepare(
      `SELECT e.*, d.name AS department_name
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       WHERE UPPER(e.employee_code) = UPPER(?)`
    )
    .get(trimmed) as DbEmployeeRow | undefined;
}

// Report 1: Prefix (/api/v1/employees/reports/prefix?letter=)
router.get('/reports/prefix', (req, res) => {
  try {
    const letter = typeof req.query.letter === 'string' ? req.query.letter.trim() : '';
    if (!letter) {
      return res.status(400).json({ error: 'Query parameter "letter" is required.' });
    }
    const escaped = letter.replace(/[\\%_]/g, '\\$&');
    const rows = db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE LOWER(e.full_name) LIKE LOWER(?) ESCAPE '\\'
         ORDER BY e.full_name ASC`
      )
      .all(`${escaped}%`) as DbEmployeeRow[];

    return res.status(200).json(rows.map(toEmployeeDTO));
  } catch (err) {
    console.error('v1 prefix report error:', err);
    return res.status(500).json({ error: 'Failed to generate prefix report' });
  }
});

// Report 2: Experience (/api/v1/employees/reports/experience?years=)
// Computes cutoffDate = LocalDate.now().minusYears(years) and returns employees with DoJ < cutoffDate (findByDojBefore)
router.get('/reports/experience', (req, res) => {
  try {
    const yearsParam = req.query.years !== undefined && req.query.years !== '' ? Number(req.query.years) : NaN;
    if (!Number.isFinite(yearsParam) || yearsParam < 0) {
      return res.status(400).json({ error: 'Query parameter "years" must be a non-negative number.' });
    }

    const now = new Date();
    const wholeYears = Math.floor(yearsParam);
    const extraDays = Math.round((yearsParam - wholeYears) * 365.25);
    const cutoff = new Date(now.getFullYear() - wholeYears, now.getMonth(), now.getDate() - extraDays);
    const cutoffIso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(
      cutoff.getDate()
    ).padStart(2, '0')}`;

    const rows = db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE ${yearsParam === 0 ? 'e.joining_date <= ?' : 'e.joining_date < ?'}
         ORDER BY e.joining_date ASC`
      )
      .all(cutoffIso) as DbEmployeeRow[];

    return res.status(200).json(rows.map(toEmployeeDTO));
  } catch (err) {
    console.error('v1 experience report error:', err);
    return res.status(500).json({ error: 'Failed to generate experience report' });
  }
});

// Report 3: Salary (/api/v1/employees/reports/salary?minSalary=)
router.get('/reports/salary', (req, res) => {
  try {
    const minSalary = req.query.minSalary !== undefined ? Number(req.query.minSalary) : NaN;
    if (!Number.isFinite(minSalary) || minSalary < 0) {
      return res.status(400).json({ error: 'Query parameter "minSalary" must be a non-negative number.' });
    }

    const rows = db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE e.salary >= ?
         ORDER BY e.salary DESC`
      )
      .all(minSalary) as DbEmployeeRow[];

    return res.status(200).json(rows.map(toEmployeeDTO));
  } catch (err) {
    console.error('v1 salary report error:', err);
    return res.status(500).json({ error: 'Failed to generate salary report' });
  }
});

// GET /api/v1/employees
router.get('/', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         ORDER BY e.id ASC`
      )
      .all() as DbEmployeeRow[];
    return res.status(200).json(rows.map(toEmployeeDTO));
  } catch (err) {
    console.error('v1 list employees error:', err);
    return res.status(500).json({ error: 'Failed to retrieve employees' });
  }
});

// GET /api/v1/employees/:empNo
router.get('/:empNo', (req, res) => {
  try {
    const row = findEmployeeByEmpNo(req.params.empNo);
    if (!row) {
      return res.status(404).json({ error: `Employee ${req.params.empNo} not found.` });
    }
    return res.status(200).json(toEmployeeDTO(row));
  } catch (err) {
    console.error('v1 get employee error:', err);
    return res.status(500).json({ error: 'Failed to retrieve employee' });
  }
});

// POST /api/v1/employees -> 201 Created
router.post('/', (req, res) => {
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const validation = validateV1Payload(body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { empName, doj, gender, bsalary } = validation.data;
    const empCode = generateNextEmployeeCode();
    const defaultDept = db.prepare('SELECT id FROM departments ORDER BY id ASC LIMIT 1').get() as { id: number } | undefined;
    if (!defaultDept) {
      return res.status(400).json({ error: 'No department configured in database.' });
    }

    const deptId = Number.isInteger(Number(body.departmentId)) && Number(body.departmentId) > 0
      ? Number(body.departmentId)
      : defaultDept.id;

    const slug = empName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'employee';
    const rawEmail = typeof body.email === 'string' && body.email.trim()
      ? body.email.trim().toLowerCase()
      : `${slug}.${empCode.toLowerCase()}@company.com`;

    const duplicateEmail = db.prepare('SELECT id FROM employees WHERE LOWER(email) = LOWER(?)').get(rawEmail);
    if (duplicateEmail) {
      return res.status(400).json({ error: `Email ${rawEmail} is already in use.` });
    }

    const phone = typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : '+91 98000 00000';
    const dob = typeof body.dob === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dob) ? body.dob : '1996-01-01';
    const designation = typeof body.designation === 'string' && body.designation.trim() ? body.designation.trim() : 'Staff Member';
    const experience = body.experience !== undefined && Number.isFinite(Number(body.experience))
      ? Number(body.experience)
      : computeYearsFromDoj(doj);
    const status = typeof body.status === 'string' && body.status.trim() ? body.status.trim() : 'Active';
    const address = typeof body.address === 'string' && body.address.trim() ? body.address.trim() : 'Bengaluru, Karnataka';

    const result = db
      .prepare(
        `INSERT INTO employees (
          employee_code, full_name, email, phone, gender, date_of_birth,
          department_id, designation, joining_date, salary, experience, status, address
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(empCode, empName, rawEmail, phone, gender, dob, deptId, designation, doj, bsalary, experience, status, address);

    const created = db
      .prepare(
        `SELECT e.*, d.name AS department_name
         FROM employees e
         LEFT JOIN departments d ON e.department_id = d.id
         WHERE e.id = ?`
      )
      .get(result.lastInsertRowid) as DbEmployeeRow;

    logActivity('CREATE', 'Employee', created.employee_code, created.full_name, `Added via /api/v1/employees (${created.gender}, DoJ ${created.joining_date})`);

    return res.status(201).json(toEmployeeDTO(created));
  } catch (err) {
    console.error('v1 create employee error:', err);
    return res.status(500).json({ error: 'Failed to create employee' });
  }
});

// PUT /api/v1/employees/:empNo -> 200 OK
router.put('/:empNo', (req, res) => {
  try {
    const existing = findEmployeeByEmpNo(req.params.empNo);
    if (!existing) {
      return res.status(404).json({ error: `Employee ${req.params.empNo} not found.` });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const validation = validateV1Payload(body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { empName, doj, gender, bsalary } = validation.data;
    const experience = body.experience !== undefined && Number.isFinite(Number(body.experience))
      ? Number(body.experience)
      : computeYearsFromDoj(doj);
    const allowedStatuses = ['Active', 'Inactive', 'On Leave', 'Probation'];
    const nextStatus =
      typeof body.status === 'string' && allowedStatuses.includes(body.status.trim())
        ? body.status.trim()
        : existing.status;

    db.prepare(
      `UPDATE employees
       SET full_name = ?, joining_date = ?, gender = ?, salary = ?, experience = ?, status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(empName, doj, gender, bsalary, experience, nextStatus, existing.id);

    const updated = findEmployeeByEmpNo(String(existing.id)) as DbEmployeeRow;

    logActivity('UPDATE', 'Employee', updated.employee_code, updated.full_name, `Updated via /api/v1/employees (DoJ ${updated.joining_date}, Status ${updated.status})`);

    return res.status(200).json(toEmployeeDTO(updated));
  } catch (err) {
    console.error('v1 update employee error:', err);
    return res.status(500).json({ error: 'Failed to update employee' });
  }
});

// PATCH /api/v1/employees/:empNo/status -> 200 OK
router.patch('/:empNo/status', (req, res) => {
  try {
    const existing = findEmployeeByEmpNo(req.params.empNo);
    if (!existing) {
      return res.status(404).json({ error: `Employee ${req.params.empNo} not found.` });
    }
    const rawStatus = typeof (req.body as Record<string, unknown>)?.status === 'string'
      ? ((req.body as Record<string, unknown>).status as string).trim()
      : '';
    const allowedStatuses = ['Active', 'Inactive', 'On Leave', 'Probation'];
    if (!allowedStatuses.includes(rawStatus)) {
      return res.status(400).json({ error: 'Status must be Active, Inactive, On Leave, or Probation.' });
    }

    db.prepare(`UPDATE employees SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(rawStatus, existing.id);
    const updated = findEmployeeByEmpNo(String(existing.id)) as DbEmployeeRow;
    logActivity('UPDATE', 'Employee', updated.employee_code, updated.full_name, `Changed status to ${rawStatus}`);
    return res.status(200).json(toEmployeeDTO(updated));
  } catch (err) {
    console.error('v1 update status error:', err);
    return res.status(500).json({ error: 'Failed to update employee status' });
  }
});

// DELETE /api/v1/employees/:empNo -> 204 No Content
router.delete('/:empNo', (req, res) => {
  try {
    const existing = findEmployeeByEmpNo(req.params.empNo);
    if (!existing) {
      return res.status(404).json({ error: `Employee ${req.params.empNo} not found.` });
    }

    db.prepare('DELETE FROM employees WHERE id = ?').run(existing.id);

    logActivity('DELETE', 'Employee', existing.employee_code, existing.full_name, `Deleted via /api/v1/employees`);

    return res.status(204).send();
  } catch (err) {
    console.error('v1 delete employee error:', err);
    return res.status(500).json({ error: 'Failed to delete employee' });
  }
});

// POST /api/v1/employees/batch-delete -> 200 OK
router.post('/batch-delete', (req, res) => {
  try {
    const rawIds = Array.isArray((req.body as Record<string, unknown>)?.empNos)
      ? ((req.body as Record<string, unknown>).empNos as unknown[])
      : [];
    const empNos = Array.from(
      new Set(
        rawIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0)
      )
    );

    if (empNos.length === 0) {
      return res.status(400).json({ error: 'Select at least one employee to delete.' });
    }

    const placeholders = empNos.map(() => '?').join(', ');
    const targets = db
      .prepare(`SELECT id, employee_code, full_name FROM employees WHERE id IN (${placeholders})`)
      .all(...empNos) as Array<{ id: number; employee_code: string; full_name: string }>;

    if (targets.length === 0) {
      return res.status(404).json({ error: 'No matching employees found for deletion.' });
    }

    const deleteTx = db.transaction((ids: number[]) => {
      db.prepare(`DELETE FROM employees WHERE id IN (${placeholders})`).run(...ids);
    });
    deleteTx(targets.map((t) => t.id));

    for (const target of targets) {
      logActivity('DELETE', 'Employee', target.employee_code, target.full_name, 'Batch deleted from Manage Employees');
    }

    return res.status(200).json({ deletedCount: targets.length, deletedIds: targets.map((t) => t.id) });
  } catch (err) {
    console.error('v1 batch delete error:', err);
    return res.status(500).json({ error: 'Failed to delete selected employees' });
  }
});

export default router;
