import { Router } from 'express';
import { db } from '../db/config.ts';
import { logActivity } from '../db/init.ts';

const router = Router();

const VALID_STATUSES = ['Active', 'On Leave', 'Probation', 'Inactive'];
const VALID_GENDERS = ['Male', 'Female', 'Other', 'Non-Binary', 'Prefer not to say'];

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

function validateEmployeePayload(body: Record<string, unknown>, isUpdate = false): { valid: true; data: Record<string, unknown> } | { valid: false; error: string } {
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
  const dateOfBirth = typeof body.date_of_birth === 'string' ? body.date_of_birth.trim() : '';
  const departmentId = Number(body.department_id);
  const designation = typeof body.designation === 'string' ? body.designation.trim() : '';
  const joiningDate = typeof body.joining_date === 'string' ? body.joining_date.trim() : '';
  const salary = Number(body.salary);
  const experience = Number(body.experience ?? 0);
  const status = typeof body.status === 'string' ? body.status.trim() : 'Active';
  const address = typeof body.address === 'string' ? body.address.trim() : '';

  if (fullName.length < 2) return { valid: false, error: 'Full name must be at least 2 characters.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { valid: false, error: 'Please enter a valid email address.' };
  if (phone.length < 7) return { valid: false, error: 'Please enter a valid phone number.' };
  if (!VALID_GENDERS.includes(gender)) return { valid: false, error: 'Please select a valid gender.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return { valid: false, error: 'Date of birth must be in YYYY-MM-DD format.' };
  if (!Number.isInteger(departmentId) || departmentId <= 0) return { valid: false, error: 'Please select a valid department.' };
  if (designation.length < 2) return { valid: false, error: 'Designation is required.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(joiningDate)) return { valid: false, error: 'Joining date must be in YYYY-MM-DD format.' };
  const todayStr = new Date().toISOString().slice(0, 10);
  if (joiningDate > todayStr) return { valid: false, error: 'Date of joining cannot be in the future.' };
  if (!Number.isFinite(salary) || salary <= 0) return { valid: false, error: 'Basic salary must be greater than 0.' };
  if (!Number.isFinite(experience) || experience < 0 || experience > 60) return { valid: false, error: 'Experience must be between 0 and 60 years.' };
  if (!VALID_STATUSES.includes(status)) return { valid: false, error: 'Please select a valid employment status.' };
  if (address.length < 4) return { valid: false, error: 'Address must be at least 4 characters.' };

  const deptExists = db.prepare('SELECT id, name FROM departments WHERE id = ?').get(departmentId) as { id: number; name: string } | undefined;
  if (!deptExists) return { valid: false, error: 'Selected department does not exist.' };

  const data: Record<string, unknown> = {
    full_name: fullName,
    email,
    phone,
    gender,
    date_of_birth: dateOfBirth,
    department_id: departmentId,
    designation,
    joining_date: joiningDate,
    salary,
    experience,
    status,
    address,
  };

  if (!isUpdate && typeof body.employee_code === 'string' && body.employee_code.trim()) {
    data.employee_code = body.employee_code.trim().toUpperCase();
  }

  return { valid: true, data };
}

router.get('/', (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const minSalary = req.query.minSalary !== undefined && req.query.minSalary !== '' ? Number(req.query.minSalary) : null;
    const maxSalary = req.query.maxSalary !== undefined && req.query.maxSalary !== '' ? Number(req.query.maxSalary) : null;
    const minExp = req.query.minExp !== undefined && req.query.minExp !== '' ? Number(req.query.minExp) : null;
    const maxExp = req.query.maxExp !== undefined && req.query.maxExp !== '' ? Number(req.query.maxExp) : null;
    const joinedFrom = typeof req.query.joinedFrom === 'string' ? req.query.joinedFrom.trim() : '';
    const joinedTo = typeof req.query.joinedTo === 'string' ? req.query.joinedTo.trim() : '';
    const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'joining_date';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const exportAll = req.query.export === 'true';

    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      conditions.push('(e.full_name LIKE ? OR e.employee_code LIKE ? OR e.email LIKE ? OR e.designation LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (department && department !== 'all') {
      if (/^\d+$/.test(department)) {
        conditions.push('e.department_id = ?');
        params.push(Number(department));
      } else {
        conditions.push('d.name = ?');
        params.push(department);
      }
    }

    if (status && status !== 'all') {
      conditions.push('e.status = ?');
      params.push(status);
    }

    if (minSalary !== null && Number.isFinite(minSalary)) {
      conditions.push('e.salary >= ?');
      params.push(minSalary);
    }

    if (maxSalary !== null && Number.isFinite(maxSalary)) {
      conditions.push('e.salary <= ?');
      params.push(maxSalary);
    }

    if (minExp !== null && Number.isFinite(minExp)) {
      conditions.push('e.experience >= ?');
      params.push(minExp);
    }

    if (maxExp !== null && Number.isFinite(maxExp)) {
      conditions.push('e.experience <= ?');
      params.push(maxExp);
    }

    if (joinedFrom) {
      conditions.push('e.joining_date >= ?');
      params.push(joinedFrom);
    }

    if (joinedTo) {
      conditions.push('e.joining_date <= ?');
      params.push(joinedTo);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumnMap: Record<string, string> = {
      name: 'e.full_name',
      full_name: 'e.full_name',
      salary: 'e.salary',
      joining_date: 'e.joining_date',
      experience: 'e.experience',
      employee_code: 'e.employee_code',
    };
    const orderColumn = sortColumnMap[sortBy] || 'e.joining_date';

    const countQuery = `
      SELECT COUNT(*) AS total
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ${whereClause}
    `;
    const totalRow = db.prepare(countQuery).get(...params) as { total: number };

    const baseSelect = `
      SELECT
        e.*,
        d.name AS department_name,
        d.code AS department_code
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ${whereClause}
      ORDER BY ${orderColumn} ${sortOrder}, e.id DESC
    `;

    const rows = exportAll
      ? db.prepare(baseSelect).all(...params)
      : db.prepare(`${baseSelect} LIMIT ? OFFSET ?`).all(...params, limit, offset);

    res.json({
      employees: rows,
      pagination: {
        total: totalRow.total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalRow.total / limit)),
      },
      nextEmployeeCode: generateNextEmployeeCode(),
    });
  } catch (err) {
    console.error('List employees error:', err);
    res.status(500).json({ error: 'Failed to retrieve employees' });
  }
});

router.get('/code/:code', (req, res) => {
  try {
    const rawCode = typeof req.params.code === 'string' ? req.params.code.trim().toUpperCase() : '';
    if (!rawCode) {
      return res.status(400).json({ error: 'Employee number is required' });
    }
    const normalizedCode = /^\d+$/.test(rawCode) ? `EMP-${rawCode}` : rawCode;

    const employee = db.prepare(`
      SELECT
        e.*,
        d.name AS department_name,
        d.code AS department_code,
        d.manager_name AS department_manager
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE UPPER(e.employee_code) = ?
    `).get(normalizedCode);

    if (!employee) {
      return res.status(404).json({ error: `No employee found with ID ${normalizedCode}` });
    }

    return res.json({ employee });
  } catch (err) {
    console.error('Lookup employee by code error:', err);
    return res.status(500).json({ error: 'Failed to look up employee' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    const employee = db.prepare(`
      SELECT
        e.*,
        d.name AS department_name,
        d.code AS department_code,
        d.manager_name AS department_manager
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `).get(id);

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    return res.json({ employee });
  } catch (err) {
    console.error('Get employee error:', err);
    return res.status(500).json({ error: 'Failed to retrieve employee details' });
  }
});

router.post('/', (req, res) => {
  try {
    const validation = validateEmployeePayload(req.body || {}, false);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const d = validation.data;
    const employeeCode = (d.employee_code as string | undefined) || generateNextEmployeeCode();

    const duplicateCode = db.prepare('SELECT id FROM employees WHERE employee_code = ?').get(employeeCode);
    if (duplicateCode) {
      return res.status(409).json({ error: `Employee ID ${employeeCode} already exists.` });
    }

    const duplicateEmail = db.prepare('SELECT id FROM employees WHERE LOWER(email) = LOWER(?)').get(d.email);
    if (duplicateEmail) {
      return res.status(409).json({ error: `Email ${String(d.email)} is already registered to another employee.` });
    }

    const result = db.prepare(`
      INSERT INTO employees (
        employee_code, full_name, email, phone, gender, date_of_birth,
        department_id, designation, joining_date, salary, experience, status, address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      employeeCode,
      d.full_name,
      d.email,
      d.phone,
      d.gender,
      d.date_of_birth,
      d.department_id,
      d.designation,
      d.joining_date,
      d.salary,
      d.experience,
      d.status,
      d.address
    );

    const newEmployee = db.prepare(`
      SELECT e.*, d.name AS department_name, d.code AS department_code
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `).get(result.lastInsertRowid) as { id: number; employee_code: string; full_name: string; designation: string; department_name: string };

    logActivity(
      'CREATE',
      'Employee',
      newEmployee.employee_code,
      newEmployee.full_name,
      `Added ${newEmployee.designation} in ${newEmployee.department_name}`
    );

    return res.status(201).json({ employee: newEmployee });
  } catch (err) {
    console.error('Create employee error:', err);
    return res.status(500).json({ error: 'Failed to create employee record' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    const existing = db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    const validation = validateEmployeePayload(req.body || {}, true);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const d = validation.data;

    const duplicateEmail = db.prepare('SELECT id FROM employees WHERE LOWER(email) = LOWER(?) AND id != ?').get(d.email, id);
    if (duplicateEmail) {
      return res.status(409).json({ error: `Email ${String(d.email)} is already registered to another employee.` });
    }

    db.prepare(`
      UPDATE employees
      SET
        full_name = ?,
        email = ?,
        phone = ?,
        gender = ?,
        date_of_birth = ?,
        department_id = ?,
        designation = ?,
        joining_date = ?,
        salary = ?,
        experience = ?,
        status = ?,
        address = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      d.full_name,
      d.email,
      d.phone,
      d.gender,
      d.date_of_birth,
      d.department_id,
      d.designation,
      d.joining_date,
      d.salary,
      d.experience,
      d.status,
      d.address,
      id
    );

    const updated = db.prepare(`
      SELECT e.*, d.name AS department_name, d.code AS department_code
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `).get(id) as { employee_code: string; full_name: string; designation: string; department_name: string; status: string };

    logActivity(
      'UPDATE',
      'Employee',
      updated.employee_code,
      updated.full_name,
      `Updated profile (${updated.designation}, ${updated.department_name}, ${updated.status})`
    );

    return res.json({ employee: updated });
  } catch (err) {
    console.error('Update employee error:', err);
    return res.status(500).json({ error: 'Failed to update employee record' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid employee ID' });
    }

    const existing = db.prepare(`
      SELECT e.id, e.employee_code, e.full_name, e.designation, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `).get(id) as { id: number; employee_code: string; full_name: string; designation: string; department_name: string } | undefined;

    if (!existing) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    db.prepare('DELETE FROM employees WHERE id = ?').run(id);

    logActivity(
      'DELETE',
      'Employee',
      existing.employee_code,
      existing.full_name,
      `Removed ${existing.designation} from ${existing.department_name}`
    );

    return res.json({ message: 'Employee deleted successfully', id });
  } catch (err) {
    console.error('Delete employee error:', err);
    return res.status(500).json({ error: 'Failed to delete employee record' });
  }
});

export default router;
