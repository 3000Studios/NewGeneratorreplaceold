import { NextResponse } from 'next/server';
import { saveProject, listProjects, getProject, deleteProject, currentBackend } from '@/lib/storage';
import { generateWebsite, refineWebsite } from '@/lib/generator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function slug(params) { return (params?.path ?? []).join('/'); }
function err(message, status = 500, extra = {}) { return NextResponse.json({ error: message, ...extra }, { status }); }

export async function GET(_req, ctx) {
  const params = await ctx.params;
  const s = slug(params);
  try {
    if (s === '' || s === 'health') {
      return NextResponse.json({ ok: true, service: 'VoiceToWebsite API', backend: currentBackend(), time: new Date().toISOString() });
    }
    if (s === 'projects') {
      const projects = await listProjects();
      return NextResponse.json({ projects });
    }
    if (s.startsWith('projects/')) {
      const id = s.split('/')[1];
      const doc = await getProject(id);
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
      try { await saveProject(site); } catch (e) { console.warn('save failed (non-fatal)', e.message); }
      return NextResponse.json({ site });
    }
    if (s === 'refine') {
      const body = await req.json();
      const { site, command } = body;
      if (!site || !command) return err('Missing site or command', 400);
      const updated = await refineWebsite(site, command);
      try { await saveProject(updated); } catch (e) { console.warn('save failed (non-fatal)', e.message); }
      return NextResponse.json({ site: updated });
    }
    if (s === 'projects') {
      const body = await req.json();
      const site = body.site;
      if (!site?.id) return err('Missing site.id', 400);
      await saveProject(site);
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
    await deleteProject(id);
    return NextResponse.json({ ok: true });
  }
  return err('Not found', 404);
}
