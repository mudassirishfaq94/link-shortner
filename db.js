const path = require('path');
const fs = require('fs');

// Use Postgres if DATABASE_URL is provided (Supabase/Neon/Render), otherwise fallback to local SQLite
const usePostgres = !!process.env.DATABASE_URL;

if (usePostgres) {
  const { Pool } = require('pg');

  const sslEnabled = process.env.DATABASE_SSL === 'true' || process.env.NODE_ENV === 'production';
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
  });

  async function ensureSchema() {
    const sql = `
      CREATE TABLE IF NOT EXISTS links (
        code TEXT PRIMARY KEY,
        long_url TEXT NOT NULL,
        click_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `;
    await pool.query(sql);
  }

  // Initialize schema on startup
  ensureSchema().catch((err) => {
    console.error('Failed to ensure schema:', err);
  });

  async function createLink(code, longUrl) {
    await pool.query('INSERT INTO links (code, long_url) VALUES ($1, $2)', [code, longUrl]);
  }

  async function getLinkByCode(code) {
    const { rows } = await pool.query(
      "SELECT code, long_url, click_count, to_char(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at FROM links WHERE code = $1 LIMIT 1",
      [code]
    );
    return rows[0] || null;
  }

  async function incrementClick(code) {
    await pool.query('UPDATE links SET click_count = click_count + 1 WHERE code = $1', [code]);
  }

  async function getStats(code) {
    return getLinkByCode(code);
  }

  module.exports = {
    createLink,
    getLinkByCode,
    incrementClick,
    getStats,
  };
} else {
  // Fallback to local SQLite for development
  const Database = require('better-sqlite3');

  const dbPath = process.env.DB_PATH
    ? path.resolve(__dirname, process.env.DB_PATH)
    : path.join(__dirname, 'data', 'url-shortener.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);

  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      long_url TEXT NOT NULL,
      click_count INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const insertLinkStmt = db.prepare('INSERT INTO links (code, long_url) VALUES (?, ?)');
  const getByCodeStmt = db.prepare('SELECT code, long_url, click_count, created_at FROM links WHERE code = ?');
  const incrementClickStmt = db.prepare('UPDATE links SET click_count = click_count + 1 WHERE code = ?');

  function createLinkSync(code, longUrl) { insertLinkStmt.run(code, longUrl); }
  function getLinkByCodeSync(code) { return getByCodeStmt.get(code) || null; }
  function incrementClickSync(code) { incrementClickStmt.run(code); }
  function getStatsSync(code) { return getByCodeStmt.get(code) || null; }

  module.exports = {
    createLink: async (code, longUrl) => createLinkSync(code, longUrl),
    getLinkByCode: async (code) => getLinkByCodeSync(code),
    incrementClick: async (code) => incrementClickSync(code),
    getStats: async (code) => getStatsSync(code),
  };
}