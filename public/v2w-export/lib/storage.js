// Unified storage facade.
// Auto-selects Cloudflare D1 if configured, else falls back to MongoDB.
// The API surface is the same for both, so route handlers don't care.

import { getDb as getMongoDb } from './mongo';
import { cloudflareD1 } from './cloudflareD1';

const useD1 = cloudflareD1.configured();
let schemaReady = false;

async function ensureReady() {
  if (useD1 && !schemaReady) {
    await cloudflareD1.ensureSchema();
    schemaReady = true;
  }
}

export async function saveProject(site) {
  await ensureReady();
  if (useD1) return cloudflareD1.saveProject(site);
  const db = await getMongoDb();
  await db.collection('projects').updateOne({ id: site.id }, { $set: site }, { upsert: true });
}

export async function listProjects(limit = 50) {
  await ensureReady();
  if (useD1) return cloudflareD1.listProjects(limit);
  const db = await getMongoDb();
  return db.collection('projects').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(limit).toArray();
}

export async function getProject(id) {
  await ensureReady();
  if (useD1) return cloudflareD1.getProject(id);
  const db = await getMongoDb();
  return db.collection('projects').findOne({ id }, { projection: { _id: 0 } });
}

export async function deleteProject(id) {
  await ensureReady();
  if (useD1) return cloudflareD1.deleteProject(id);
  const db = await getMongoDb();
  await db.collection('projects').deleteOne({ id });
}

export function currentBackend() {
  return useD1 ? 'cloudflare-d1' : 'mongodb';
}
