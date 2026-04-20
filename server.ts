import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

// Neon Connection Pool
// We use lazy initialization in case the key is missing to prevent crash on startup
let pool: pg.Pool | null = null;
function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      console.warn('DATABASE_URL is not set. Sync will be disabled.');
      return null;
    }
    pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false
      }
    });
  }
  return pool;
}

async function initDb() {
  const p = getPool();
  if (!p) return;
  
  try {
    const client = await p.connect();
    await client.query(`
      CREATE TABLE IF NOT EXISTS issues (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL,
        priority TEXT NOT NULL,
        "order" INTEGER NOT NULL,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
      )
    `);
    client.release();
    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Error initializing database:', err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: !!process.env.DATABASE_URL });
  });

  app.post('/api/sync', async (req, res) => {
    const p = getPool();
    if (!p) return res.status(503).json({ error: 'Database not configured' });

    const { issues } = req.body;
    if (!Array.isArray(issues)) return res.status(400).json({ error: 'Invalid payload' });

    try {
      const client = await p.connect();
      await client.query('BEGIN');
      
      for (const issue of issues) {
        await client.query(`
          INSERT INTO issues (id, title, description, status, priority, "order", created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            description = EXCLUDED.description,
            status = EXCLUDED.status,
            priority = EXCLUDED.priority,
            "order" = EXCLUDED."order",
            updated_at = EXCLUDED.updated_at
        `, [
          issue.id,
          issue.title,
          issue.description,
          issue.status,
          issue.priority,
          issue.order,
          issue.createdAt,
          issue.updatedAt
        ]);
      }
      
      await client.query('COMMIT');
      
      // Return all issues back to client to ensure local DB matches remote
      const { rows } = await client.query('SELECT * FROM issues ORDER BY "order" ASC');
      client.release();
      
      const mappedRows = rows.map(r => ({
        id: r.id,
        title: r.title,
        description: r.description,
        status: r.status,
        priority: r.priority,
        order: r.order,
        createdAt: Number(r.created_at),
        updatedAt: Number(r.updated_at),
        synced: true
      }));

      res.json({ success: true, issues: mappedRows });
    } catch (err) {
      console.error('Sync error:', err);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.all('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  await initDb();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
