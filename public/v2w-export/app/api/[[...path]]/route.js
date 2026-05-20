import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongo';
import { generateWebsite, refineWebsite } from '@/lib/generator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function slug(params) {
  const segs = params?.path ?? [];
  return segs.join('/');
}

function err(message, status = 500, extra = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function GET(_req, ctx) {
  const params = await ctx.params;
  const s = slug(params);
  try {
    if (s === '' || s === 'health') {
      return NextResponse.json({ ok: true, service: 'VoiceToWebsite API', time: new Date().toISOString() });
    }
    if (s === 'projects') {
      const db = await getDb();
      const docs = await db.collection('projects').find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(50).toArray();
      return NextResponse.json({ projects: docs });
    }
    if (s.startsWith('projects/')) {
      const id = s.split('/')[1];
      const db = await getDb();
      const doc = await db.collection('projects').findOne({ id }, { projection: { _id: 0 } });
      if (!doc) return err('Not found', 404);
      return NextResponse.json({ project: doc });
    }
    return err('Not found', 404);
  } catch (e) {
    console.error('GET error', e);
    return err(e.message || 'Internal error');
  }
}

export async function POST(req, ctx) {
  const params = await ctx.params;
  const s = slug(params);
  try {
    if (s === 'generate') {
      const body = await req.json();
      const prompt = (body.prompt || '').trim();
      if (!prompt) return err('Missing prompt', 400);
      const site = await generateWebsite(prompt);
      // auto-save
      const db = await getDb();
      await db.collection('projects').insertOne({ ...site });
      return NextResponse.json({ site });
    }
    if (s === 'refine') {
      const body = await req.json();
      const { site, command } = body;
      if (!site || !command) return err('Missing site or command', 400);
      const updated = await refineWebsite(site, command);
      const db = await getDb();
      await db.collection('projects').updateOne({ id: updated.id }, { $set: updated }, { upsert: true });
      return NextResponse.json({ site: updated });
    }
    if (s === 'projects') {
      const body = await req.json();
      const site = body.site;
      if (!site?.id) return err('Missing site.id', 400);
      const db = await getDb();
      await db.collection('projects').updateOne({ id: site.id }, { $set: site }, { upsert: true });
      return NextResponse.json({ ok: true });
    }
    return err('Not found', 404);
  } catch (e) {
    console.error('POST error', e);
    return err(e.message || 'Internal error', 500, { stack: process.env.NODE_ENV !== 'production' ? e.stack : undefined });
  }
}

export async function DELETE(_req, ctx) {
  const params = await ctx.params;
  const s = slug(params);
  if (s.startsWith('projects/')) {
    const id = s.split('/')[1];
    const db = await getDb();
    await db.collection('projects').deleteOne({ id });
    return NextResponse.json({ ok: true });
  }
  return err('Not found', 404);
}
