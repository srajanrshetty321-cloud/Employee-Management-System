import { Router } from 'express';
import { db } from '../db/config.ts';

const router = Router();

// Department-wise employee report
router.get('/department', (req, res) => {
  try {
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;

    const summary = db.prepare(`
      SELECT
        d.id,
        d.name,
        d.code,
        d.manager_name,
        d.budget,
        COUNT(e.id) AS total_employees,
        SUM(CASE WHEN e.status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN e.status != 'Active' THEN 1 ELSE 0 END) AS non_active_count,
        COALESCE(ROUND(AVG(e.salary), 2), 0) AS average_salary,
        COALESCE(MIN(e.salary), 0) AS min_salary,
        COALESCE(MAX(e.salary), 0) AS max_salary,
        COALESCE(SUM(e.salary), 0) AS total_payroll,
        COALESCE(ROUND(AVG(e.experience), 1), 0) AS average_experience
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      GROUP BY d.id
      ORDER BY total_employees DESC, d.name ASC
    `).all();

    let employees: unknown[] = [];
    if (departmentId && Number.isInteger(departmentId)) {
      employees = db.prepare(`
        SELECT e.*, d.name AS department_name
        FROM employees e
        JOIN departments d ON e.department_id = d.id
        WHERE e.department_id = ?
        ORDER BY e.full_name ASC
      `).all(departmentId);
    } else {
      employees = db.prepare(`
        SELECT e.*, d.name AS department_name
        FROM employees e
        JOIN departments d ON e.department_id = d.id
        ORDER BY d.name ASC, e.full_name ASC
      `).all();
    }

    res.json({ summary, employees });
  } catch (err) {
    console.error('Department report error:', err);
    res.status(500).json({ error: 'Failed to generate department report' });
  }
});

// Salary report: above or below a selected threshold + distribution brackets
router.get('/salary', (req, res) => {
  try {
    const threshold = Number(req.query.threshold ?? 1000000);
    const comparator = req.query.comparator === 'below' ? 'below' : 'above';
    const safeThreshold = Number.isFinite(threshold) && threshold >= 0 ? threshold : 1000000;

    const op = comparator === 'below' ? '<' : '>=';
    const employees = db.prepare(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE e.salary ${op} ?
      ORDER BY e.salary ${comparator === 'below' ? 'ASC' : 'DESC'}
    `).all(safeThreshold);

    const stats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(ROUND(AVG(salary), 2), 0) AS average,
        COALESCE(MIN(salary), 0) AS minimum,
        COALESCE(MAX(salary), 0) AS maximum,
        COALESCE(SUM(salary), 0) AS totalPayroll
      FROM employees
    `).get();

    const byDepartment = db.prepare(`
      SELECT
        d.name AS department_name,
        COALESCE(ROUND(AVG(e.salary), 0), 0) AS avg_salary,
        COALESCE(SUM(e.salary), 0) AS total_salary,
        COUNT(e.id) AS count
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      GROUP BY d.id
      ORDER BY avg_salary DESC
    `).all();

    res.json({
      threshold: safeThreshold,
      comparator,
      stats,
      byDepartment,
      employees,
    });
  } catch (err) {
    console.error('Salary report error:', err);
    res.status(500).json({ error: 'Failed to generate salary report' });
  }
});

// Experience report: grouped by experience brackets or filtered by minimum years
router.get('/experience', (req, res) => {
  try {
    const bracket = typeof req.query.bracket === 'string' ? req.query.bracket : 'all';
    const minExpParam = req.query.minExperience !== undefined && req.query.minExperience !== ''
      ? Number(req.query.minExperience)
      : null;

    const grouped = db.prepare(`
      SELECT
        bracket,
        COUNT(*) AS count,
        COALESCE(ROUND(AVG(salary), 0), 0) AS avg_salary,
        COALESCE(ROUND(AVG(experience), 1), 0) AS avg_experience
      FROM (
        SELECT
          salary,
          experience,
          CASE
            WHEN experience < 3 THEN '0-2 Years'
            WHEN experience >= 3 AND experience <= 5 THEN '3-5 Years'
            WHEN experience >= 6 AND experience <= 10 THEN '6-10 Years'
            ELSE '10+ Years'
          END AS bracket,
          CASE
            WHEN experience < 3 THEN 1
            WHEN experience >= 3 AND experience <= 5 THEN 2
            WHEN experience >= 6 AND experience <= 10 THEN 3
            ELSE 4
          END AS sortOrder
        FROM employees
      )
      GROUP BY bracket, sortOrder
      ORDER BY sortOrder ASC
    `).all();

    let whereCondition = '';
    const params: unknown[] = [];

    if (minExpParam !== null && Number.isFinite(minExpParam) && minExpParam >= 0) {
      whereCondition = 'WHERE e.experience >= ?';
      params.push(minExpParam);
    } else if (bracket === '0-2') whereCondition = 'WHERE e.experience < 3';
    else if (bracket === '3-5') whereCondition = 'WHERE e.experience >= 3 AND e.experience <= 5';
    else if (bracket === '6-10') whereCondition = 'WHERE e.experience >= 6 AND e.experience <= 10';
    else if (bracket === '10+') whereCondition = 'WHERE e.experience > 10';

    const employees = db.prepare(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ${whereCondition}
      ORDER BY e.experience DESC, e.full_name ASC
    `).all(...params);

    res.json({ grouped, employees, bracket, minExperience: minExpParam });
  } catch (err) {
    console.error('Experience report error:', err);
    res.status(500).json({ error: 'Failed to generate experience report' });
  }
});

// Name prefix report: employees whose names start with a selected letter or prefix
router.get('/prefix', (req, res) => {
  try {
    const prefix = typeof req.query.prefix === 'string' ? req.query.prefix.trim() : 'A';
    const cleanPrefix = prefix || 'A';

    const employees = db.prepare(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      WHERE LOWER(e.full_name) LIKE LOWER(?)
      ORDER BY e.full_name ASC
    `).all(`${cleanPrefix}%`);

    const letterCounts = db.prepare(`
      SELECT UPPER(SUBSTR(full_name, 1, 1)) AS letter, COUNT(*) AS count
      FROM employees
      GROUP BY letter
      ORDER BY letter ASC
    `).all();

    res.json({ prefix: cleanPrefix, employees, letterCounts });
  } catch (err) {
    console.error('Prefix report error:', err);
    res.status(500).json({ error: 'Failed to generate prefix report' });
  }
});

// Employee joining report: employees hired within a selected date range
router.get('/joining', (req, res) => {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (from) {
      conditions.push('e.joining_date >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('e.joining_date <= ?');
      params.push(to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const employees = db.prepare(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ${whereClause}
      ORDER BY e.joining_date DESC
    `).all(...params);

    const byYear = db.prepare(`
      SELECT strftime('%Y', e.joining_date) AS year, COUNT(*) AS count
      FROM employees e
      ${whereClause}
      GROUP BY year
      ORDER BY year ASC
    `).all(...params);

    res.json({ from, to, employees, byYear });
  } catch (err) {
    console.error('Joining report error:', err);
    res.status(500).json({ error: 'Failed to generate joining report' });
  }
});

// Active and inactive employee report
router.get('/status', (req, res) => {
  try {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';

    const breakdown = db.prepare(`
      SELECT
        status,
        COUNT(*) AS count,
        COALESCE(ROUND(AVG(salary), 0), 0) AS avg_salary
      FROM employees
      GROUP BY status
      ORDER BY count DESC
    `).all();

    const whereClause = statusFilter && statusFilter !== 'all' ? 'WHERE e.status = ?' : '';
    const params = statusFilter && statusFilter !== 'all' ? [statusFilter] : [];

    const employees = db.prepare(`
      SELECT e.*, d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ${whereClause}
      ORDER BY e.status ASC, e.full_name ASC
    `).all(...params);

    res.json({ breakdown, employees, statusFilter });
  } catch (err) {
    console.error('Status report error:', err);
    res.status(500).json({ error: 'Failed to generate status report' });
  }
});

export default router;
