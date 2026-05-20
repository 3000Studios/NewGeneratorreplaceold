// Cloudflare D1 storage adapter using the D1 HTTP API.
// Works from any Node.js runtime (Vercel, Render, Railway, your own VPS, or Cloudflare Workers).
//
// Required env vars:
//   CF_ACCOUNT_ID            Your Cloudflare account ID
//   CF_D1_DATABASE_ID        The D1 database UUID
//   CF_API_TOKEN or CLOUDFLARE_API_TOKEN   A Cloudflare API token with D1:Edit scope
//
// This adapter is designed to PRESERVE your existing 3000Studios projects schema:
//   projects(id, user_id, title, prompt, industry, status, selected_variation_id,
//            created_at, updated_at, data)
// The `data` column holds the full JSON site spec we generate. If your `data` column
// doesn't exist yet, run:  ALTER TABLE projects ADD COLUMN data TEXT;

const CF_API = 'https://api.cloudflare.com/client/v4';

function cfConfigured() {
  return !!(
    process.env.CF_ACCOUNT_ID &&
    process.env.CF_D1_DATABASE_ID &&
    (process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN)
  );
}

function cfToken() {
  return process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN;
}

async function d1Query(sql, params = []) {
  const url = `${CF_API}/accounts/${process.env.CF_ACCOUNT_ID}/d1/database/${process.env.CF_D1_DATABASE_ID}/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${cfToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sql, params }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`D1 query failed (${res.status}): ${txt}`);
  }
  const json = await res.json();
  if (!json.success) throw new Error('D1 query error: ' + JSON.stringify(json.errors));
  return json.result?.[0] || { results: [] };
}

export const cloudflareD1 = {
  configured: cfConfigured,

  // Best-effort schema check: adds the `data` column if missing.
  // Non-destructive — never drops or rewrites anything.
  async ensureSchema() {
    if (!cfConfigured()) return;
    try {
      const info = await d1Query('PRAGMA table_info(projects)');
      const cols = (info.results || []).map((r) => r.name);
      if (cols.length === 0) {
        // Table doesn't exist — create the minimal version.
        await d1Query(`CREATE TABLE projects (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          title TEXT NOT NULL,
          prompt TEXT NOT NULL,
          industry TEXT,
          status TEXT NOT NULL DEFAULT 'draft',
          selected_variation_id TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          data TEXT
        )`);
      } else if (!cols.includes('data')) {
        await d1Query('ALTER TABLE projects ADD COLUMN data TEXT');
      }
      await d1Query('CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC)').catch(() => {});
    } catch (e) {
      console.warn('D1 schema check failed (non-fatal):', e.message);
    }
  },

  async saveProject(site) {
    const title = site.brand?.name || 'Untitled';
    const industry = site.brand?.industry || null;
    const userId = site.userId || null;
    const status = site.status || 'draft';
    const variation = site.selectedVariationId || null;
    const now = new Date().toISOString();
    await d1Query(
      `INSERT INTO projects (id, user_id, title, prompt, industry, status, selected_variation_id, created_at, updated_at, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         prompt = excluded.prompt,
         industry = excluded.industry,
         status = excluded.status,
         updated_at = excluded.updated_at,
         data = excluded.data`,
      [site.id, userId, title, site.prompt || '', industry, status, variation, site.createdAt || now, now, JSON.stringify(site)]
    );
  },

  async listProjects(limit = 50) {
    const r = await d1Query(
      'SELECT id, title, prompt, industry, status, created_at, updated_at, data FROM projects ORDER BY created_at DESC LIMIT ?',
      [limit]
    );
    return (r.results || []).map((row) => {
      if (row.data) {
        try { return JSON.parse(row.data); } catch { /* fall through */ }
      }
      // Row without `data` (legacy) — return a thin stub so the UI doesn't crash.
      return {
        id: row.id,
        prompt: row.prompt,
        brand: { name: row.title, industry: row.industry },
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        sections: [],
        design: { palette: {}, fonts: {} },
        seo: {},
      };
    });
  },

  async getProject(id) {
    const r = await d1Query('SELECT data, title, prompt, industry, status, created_at, updated_at FROM projects WHERE id = ? LIMIT 1', [id]);
    const row = r.results?.[0];
    if (!row) return null;
    if (row.data) { try { return JSON.parse(row.data); } catch {} }
    return { id, prompt: row.prompt, brand: { name: row.title, industry: row.industry }, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at, sections: [], design: { palette: {}, fonts: {} }, seo: {} };
  },

  async deleteProject(id) {
    await d1Query('DELETE FROM projects WHERE id = ?', [id]);
  },
};
