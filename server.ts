import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { initializeDatabase } from './server/db/init.ts';
import dashboardRoutes from './server/routes/dashboard.ts';
import employeeRoutes from './server/routes/employees.ts';
import employeeV1Routes from './server/routes/employeesV1.ts';
import departmentRoutes from './server/routes/departments.ts';
import reportRoutes from './server/routes/reports.ts';
import activityRoutes from './server/routes/activity.ts';
import settingsRoutes from './server/routes/settings.ts';

async function startServer(): Promise<void> {
  try {
    // Initialize SQLite schema and sample records
    initializeDatabase();

    const app = express();
    const port = Number(process.env.PORT) || 3000;

    app.use(express.json({ limit: '1mb' }));

    // Health check endpoint
    app.get('/api/health', (_req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    // API Routes
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/employees', employeeRoutes);
    app.use('/api/v1/employees', employeeV1Routes);
    app.use('/api/departments', departmentRoutes);
    app.use('/api/reports', reportRoutes);
    app.use('/api/activity', activityRoutes);
    app.use('/api/settings', settingsRoutes);

    // Handle unmatched /api routes with JSON 404
    app.use('/api', (_req, res) => {
      res.status(404).json({ error: 'API endpoint not found' });
    });

    const publicPath = path.resolve(process.cwd(), 'public');
    if (fs.existsSync(publicPath)) {
      app.use(express.static(publicPath));
    }

    const isProd = process.env.NODE_ENV === 'production';
    const distPath = path.resolve(process.cwd(), 'dist');

    if (isProd && fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }

    // Global error handler
    app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('Unhandled server error:', err);
      res.status(500).json({ error: 'Internal server error' });
    });

    app.listen(port, '0.0.0.0', () => {
      console.log(`Employee Management System server running on http://0.0.0.0:${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
