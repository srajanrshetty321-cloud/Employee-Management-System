import { Router } from 'express';
import { db } from '../db/config.ts';
import { logActivity } from '../db/init.ts';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const departments = db.prepare(`
      SELECT
        d.*,
        COUNT(e.id) AS employee_count,
        SUM(CASE WHEN e.status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        COALESCE(ROUND(AVG(e.salary), 0), 0) AS average_salary,
        COALESCE(SUM(e.salary), 0) AS total_payroll
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      GROUP BY d.id
      ORDER BY d.name ASC
    `).all();

    res.json({ departments });
  } catch (err) {
    console.error('List departments error:', err);
    res.status(500).json({ error: 'Failed to retrieve departments' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid department ID' });
    }

    const department = db.prepare(`
      SELECT
        d.*,
        COUNT(e.id) AS employee_count,
        SUM(CASE WHEN e.status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        COALESCE(ROUND(AVG(e.salary), 0), 0) AS average_salary,
        COALESCE(SUM(e.salary), 0) AS total_payroll
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      WHERE d.id = ?
      GROUP BY d.id
    `).get(id);

    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const employees = db.prepare(`
      SELECT id, employee_code, full_name, email, designation, salary, joining_date, experience, status
      FROM employees
      WHERE department_id = ?
      ORDER BY full_name ASC
    `).all(id);

    return res.json({ department, employees });
  } catch (err) {
    console.error('Get department error:', err);
    return res.status(500).json({ error: 'Failed to retrieve department details' });
  }
});

router.post('/', (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const managerName = typeof req.body?.manager_name === 'string' ? req.body.manager_name.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const budget = Number(req.body?.budget ?? 0);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Department name must be at least 2 characters.' });
    }
    if (code.length < 2 || code.length > 10) {
      return res.status(400).json({ error: 'Department code must be 2 to 10 characters.' });
    }
    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({ error: 'Budget must be a non-negative number.' });
    }

    const duplicate = db.prepare('SELECT id FROM departments WHERE LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?)').get(name, code);
    if (duplicate) {
      return res.status(409).json({ error: 'A department with this name or code already exists.' });
    }

    const result = db.prepare(`
      INSERT INTO departments (name, code, manager_name, description, budget)
      VALUES (?, ?, ?, ?, ?)
    `).run(name, code, managerName, description, budget);

    const created = db.prepare(`
      SELECT d.*, 0 AS employee_count, 0 AS active_count, 0 AS average_salary, 0 AS total_payroll
      FROM departments d WHERE d.id = ?
    `).get(result.lastInsertRowid) as { id: number; name: string; code: string };

    logActivity('CREATE', 'Department', created.code, created.name, `Created department ${created.name} (${created.code})`);

    return res.status(201).json({ department: created });
  } catch (err) {
    console.error('Create department error:', err);
    return res.status(500).json({ error: 'Failed to create department' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid department ID' });
    }

    const existing = db.prepare('SELECT * FROM departments WHERE id = ?').get(id) as { id: number; name: string; code: string } | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const managerName = typeof req.body?.manager_name === 'string' ? req.body.manager_name.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const budget = Number(req.body?.budget ?? 0);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Department name must be at least 2 characters.' });
    }
    if (code.length < 2 || code.length > 10) {
      return res.status(400).json({ error: 'Department code must be 2 to 10 characters.' });
    }
    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({ error: 'Budget must be a non-negative number.' });
    }

    const duplicate = db.prepare(
      'SELECT id FROM departments WHERE (LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?)) AND id != ?'
    ).get(name, code, id);
    if (duplicate) {
      return res.status(409).json({ error: 'Another department with this name or code already exists.' });
    }

    db.prepare(`
      UPDATE departments
      SET name = ?, code = ?, manager_name = ?, description = ?, budget = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(name, code, managerName, description, budget, id);

    const updated = db.prepare(`
      SELECT
        d.*,
        COUNT(e.id) AS employee_count,
        SUM(CASE WHEN e.status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        COALESCE(ROUND(AVG(e.salary), 0), 0) AS average_salary,
        COALESCE(SUM(e.salary), 0) AS total_payroll
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      WHERE d.id = ?
      GROUP BY d.id
    `).get(id) as { id: number; name: string; code: string };

    logActivity('UPDATE', 'Department', updated.code, updated.name, `Updated department details for ${updated.name}`);

    return res.json({ department: updated });
  } catch (err) {
    console.error('Update department error:', err);
    return res.status(500).json({ error: 'Failed to update department' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid department ID' });
    }

    const existing = db.prepare('SELECT id, name, code FROM departments WHERE id = ?').get(id) as { id: number; name: string; code: string } | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Department not found' });
    }

    const empCount = db.prepare('SELECT COUNT(*) AS count FROM employees WHERE department_id = ?').get(id) as { count: number };
    if (empCount.count > 0) {
      return res.status(409).json({
        error: `Cannot delete ${existing.name} because ${empCount.count} employee(s) are currently assigned to it. Reassign them first.`,
      });
    }

    db.prepare('DELETE FROM departments WHERE id = ?').run(id);

    logActivity('DELETE', 'Department', existing.code, existing.name, `Deleted department ${existing.name} (${existing.code})`);

    return res.json({ message: 'Department deleted successfully', id });
  } catch (err) {
    console.error('Delete department error:', err);
    return res.status(500).json({ error: 'Failed to delete department' });
  }
});

export default router;
