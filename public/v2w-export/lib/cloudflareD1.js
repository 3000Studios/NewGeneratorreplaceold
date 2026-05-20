// Cloudflare D1 storage adapter using the D1 HTTP API.
// Works from any Node.js runtime (Vercel, Render, Railway, your own VPS).
//
// Required env vars:
//   CF_ACCOUNT_ID        Your Cloudflare account ID
//   CF_D1_DATABASE_ID    The D1 database UUID
//   CF_API_TOKEN         A Cloudflare API token with D1:Edit scope on that DB
//
// One-time schema setup (run via Wrangler `wrangler d1 execute <db> --file=schema.sql`
// or paste into the Cloudflare dashboard SQL console):
//
//   CREATE TABLE IF NOT EXISTS projects (
//     id TEXT PRIMARY KEY,
//     prompt TEXT,
//     brand_name TEXT,
//     data TEXT NOT NULL,        -- full JSON site spec
//     created_at TEXT NOT NULL,
//     updated_at TEXT
//   );
//   CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);

const CF_API = 'https://api.cloudflare.com/client/v4';

function cfConfigured() {
  return !!(process.env.CF_ACCOUNT_ID && process.env.CF_D1_DATABASE_ID && process.env.CF_API_TOKEN);
}

async function d1Query(sql, params = []) {
  const url = `${CF_API}/accounts/${process.env.CF_ACCOUNT_ID}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.CF_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`D1 query failed (${res.status}): ${txt}`);
  }
  const json = await res.json();
  if (!json.success) {
    throw new Error('D1 query error: ' + JSON.stringify(json.errors));
  }
  // result is an array (one per statement); return the first
  return json.result?.[0] || { results: [] };
}

export const cloudflareD1 = {
  configured: cfConfigured,
  async ensureSchema() {
    if (!cfConfigured()) return;
    await d1Query(`CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      prompt TEXT,
      brand_name TEXT,
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT
    )`);
    await d1Query('CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC)');
  },
  async saveProject(site) {
    await d1Query(
      `INSERT INTO projects (id, prompt, brand_name, data, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at, brand_name=excluded.brand_name`,
      [site.id, site.prompt || '', site.brand?.name || '', JSON.stringify(site), site.createdAt, site.updatedAt || site.createdAt]
    );
  },
  async listProjects(limit = 50) {
    const r = await d1Query('SELECT data FROM projects ORDER BY created_at DESC LIMIT ?', [limit]);
    return (r.results || []).map((row) => JSON.parse(row.data));
  },
  async getProject(id) {
    const r = await d1Query('SELECT data FROM projects WHERE id = ? LIMIT 1', [id]);
    const row = r.results?.[0];
    return row ? JSON.parse(row.data) : null;
  },
  async deleteProject(id) {
    await d1Query('DELETE FROM projects WHERE id = ?', [id]);
  },
};
