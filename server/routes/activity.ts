import { Router } from 'express';
import { db } from '../db/config.ts';

const router = Router();

router.get('/', (req, res) => {
  try {
    const action = typeof req.query.action === 'string' ? req.query.action.trim() : '';
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (action && action !== 'all') {
      conditions.push('action = ?');
      params.push(action);
    }

    if (entityType && entityType !== 'all') {
      conditions.push('entity_type = ?');
      params.push(entityType);
    }

    if (search) {
      conditions.push('(entity_name LIKE ? OR entity_id LIKE ? OR details LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const totalRow = db.prepare(`SELECT COUNT(*) AS total FROM activity_logs ${whereClause}`).get(...params) as { total: number };
    const logs = db.prepare(`
      SELECT *
      FROM activity_logs
      ${whereClause}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `).all(...params, limit, offset);

    res.json({
      logs,
      pagination: {
        total: totalRow.total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalRow.total / limit)),
      },
    });
  } catch (err) {
    console.error('Activity log error:', err);
    res.status(500).json({ error: 'Failed to retrieve activity logs' });
  }
});

export default router;
