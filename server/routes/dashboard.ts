import { Router } from 'express';
import { db } from '../db/config.ts';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const totals = db.prepare(`
      SELECT
        COUNT(*) AS totalEmployees,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS activeEmployees,
        SUM(CASE WHEN status = 'On Leave' THEN 1 ELSE 0 END) AS onLeaveEmployees,
        SUM(CASE WHEN status = 'Probation' THEN 1 ELSE 0 END) AS probationEmployees,
        SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactiveEmployees,
        COALESCE(ROUND(AVG(salary), 2), 0) AS averageSalary
      FROM employees
    `).get() as {
      totalEmployees: number;
      activeEmployees: number;
      onLeaveEmployees: number;
      probationEmployees: number;
      inactiveEmployees: number;
      averageSalary: number;
    };

    const deptCountRow = db.prepare('SELECT COUNT(*) AS count FROM departments').get() as { count: number };

    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const newThisMonthRow = db.prepare(`
      SELECT COUNT(*) AS count
      FROM employees
      WHERE strftime('%Y-%m', joining_date) = ?
    `).get(currentYearMonth) as { count: number };

    const departmentDistribution = db.prepare(`
      SELECT
        d.id,
        d.name,
        d.code,
        COUNT(e.id) AS count,
        COALESCE(ROUND(AVG(e.salary), 0), 0) AS avgSalary
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id
      GROUP BY d.id
      ORDER BY count DESC, d.name ASC
    `).all();

    const salaryDistribution = db.prepare(`
      SELECT
        bracket,
        COUNT(*) AS count
      FROM (
        SELECT
          CASE
            WHEN salary < 600000 THEN 'Under ₹6L'
            WHEN salary >= 600000 AND salary < 1000000 THEN '₹6L - ₹10L'
            WHEN salary >= 1000000 AND salary < 1500000 THEN '₹10L - ₹15L'
            WHEN salary >= 1500000 AND salary < 2000000 THEN '₹15L - ₹20L'
            ELSE '₹20L+'
          END AS bracket,
          CASE
            WHEN salary < 600000 THEN 1
            WHEN salary >= 600000 AND salary < 1000000 THEN 2
            WHEN salary >= 1000000 AND salary < 1500000 THEN 3
            WHEN salary >= 1500000 AND salary < 2000000 THEN 4
            ELSE 5
          END AS sortOrder
        FROM employees
      )
      GROUP BY bracket, sortOrder
      ORDER BY sortOrder ASC
    `).all();

    // Build last 6 months hiring counts dynamically
    const monthlyHiring: Array<{ month: string; label: string; count: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const row = db.prepare(`
        SELECT COUNT(*) AS count
        FROM employees
        WHERE strftime('%Y-%m', joining_date) = ?
      `).get(ym) as { count: number };
      monthlyHiring.push({ month: ym, label, count: row.count });
    }

    const recentEmployees = db.prepare(`
      SELECT
        e.id,
        e.employee_code,
        e.full_name,
        e.email,
        e.designation,
        e.joining_date,
        e.salary,
        e.status,
        d.name AS department_name
      FROM employees e
      JOIN departments d ON e.department_id = d.id
      ORDER BY e.joining_date DESC, e.id DESC
      LIMIT 6
    `).all();

    const recentActivity = db.prepare(`
      SELECT id, action, entity_type, entity_id, entity_name, details, created_at
      FROM activity_logs
      ORDER BY id DESC
      LIMIT 8
    `).all();

    res.json({
      stats: {
        totalEmployees: totals.totalEmployees || 0,
        activeEmployees: totals.activeEmployees || 0,
        departments: deptCountRow.count || 0,
        averageSalary: totals.averageSalary || 0,
        newEmployeesThisMonth: newThisMonthRow.count || 0,
        onLeaveEmployees: totals.onLeaveEmployees || 0,
        probationEmployees: totals.probationEmployees || 0,
        inactiveEmployees: totals.inactiveEmployees || 0,
      },
      departmentDistribution,
      salaryDistribution,
      monthlyHiring,
      recentEmployees,
      recentActivity,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard metrics' });
  }
});

export default router;
