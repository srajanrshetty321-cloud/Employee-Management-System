import { Router } from 'express';
import fs from 'node:fs';
import { db, DB_PATH } from '../db/config.ts';
import { logActivity, resetDatabaseToSample } from '../db/init.ts';

const router = Router();

router.get('/', (_req, res) => {
  try {
    const empRow = db.prepare('SELECT COUNT(*) AS count FROM employees').get() as { count: number };
    const deptRow = db.prepare('SELECT COUNT(*) AS count FROM departments').get() as { count: number };
    const logRow = db.prepare('SELECT COUNT(*) AS count FROM activity_logs').get() as { count: number };
    const sqliteVersionRow = db.prepare('SELECT sqlite_version() AS version').get() as { version: string };

    let fileSizeBytes = 0;
    try {
      if (fs.existsSync(DB_PATH)) {
        fileSizeBytes = fs.statSync(DB_PATH).size;
      }
    } catch {
      fileSizeBytes = 0;
    }

    res.json({
      application: {
        name: 'Employee Management System',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
      },
      database: {
        engine: 'SQLite',
        sqliteVersion: sqliteVersionRow.version,
        path: 'data/ems.db',
        journalMode: 'WAL',
        sizeBytes: fileSizeBytes,
      },
      counts: {
        employees: empRow.count,
        departments: deptRow.count,
        activityLogs: logRow.count,
      },
    });
  } catch (err) {
    console.error('Settings error:', err);
    res.status(500).json({ error: 'Failed to retrieve system settings' });
  }
});

router.post('/reset', (_req, res) => {
  try {
    resetDatabaseToSample();
    logActivity(
      'SYSTEM',
      'System',
      'DB-RESET',
      'Sample Data Restored',
      'Reset database records to default 6 departments and 24 sample employees'
    );

    const empRow = db.prepare('SELECT COUNT(*) AS count FROM employees').get() as { count: number };
    const deptRow = db.prepare('SELECT COUNT(*) AS count FROM departments').get() as { count: number };

    res.json({
      message: 'Database reset to default sample records successfully.',
      counts: {
        employees: empRow.count,
        departments: deptRow.count,
      },
    });
  } catch (err) {
    console.error('Reset database error:', err);
    res.status(500).json({ error: 'Failed to reset sample data' });
  }
});

export default router;
