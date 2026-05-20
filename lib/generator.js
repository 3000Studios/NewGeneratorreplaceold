import { getClient } from './openaiClient';
import { SECTION_VARIANTS, FONT_POOL, STYLE_KEYWORDS } from './schema';
import { v4 as uuidv4 } from 'uuid';

const SYSTEM_PROMPT = `You are the world's best AI brand strategist, copywriter, UX designer, and frontend engineer combined. The user describes a business by voice. You must output a FULLY CUSTOM, UNIQUE, NON-TEMPLATE website specification as strict JSON.

RULES:
- NEVER use lorem ipsum, placeholders, or generic phrases like 'Welcome to our website'.
- Every word of copy must be specific, on-brand, conversion-focused, and unique to THIS business.
- Pick a UNIQUE color palette (do not default to blue). Match the brand mood.
- Pick a UNIQUE font pairing from the provided FONT_POOL list.
- Pick a UNIQUE layout variant for each section (variety matters — do not pick the same family for all sections).
- Sections must be ordered uniquely based on what serves the business best (e.g., a restaurant prioritizes gallery & menu; a SaaS prioritizes features & pricing; a luxury brand prioritizes hero & testimonials).
- Generate 5-9 sections total, plus navbar and footer.
- For each section that uses imagery, provide a concise image_query (2-4 keywords) for free Creative Commons image search.
- All CTAs must be specific and actionable (e.g., 'Book My Detail' not 'Click Here').
- Detect business mood (luxury, playful, professional, bold, etc.) and reflect it in tone, colors, fonts, layouts.

YOU MUST RESPOND WITH VALID JSON ONLY, matching the schema in the user message.`;

function buildUserPrompt(prompt) {
  return `USER VOICE PROMPT (transcribed):
"""
${prompt}
"""

Available section variants (pick one per section): ${JSON.stringify(SECTION_VARIANTS)}

Available font pairings (pick ONE that matches brand mood): ${JSON.stringify(FONT_POOL)}

Available design styles: ${STYLE_KEYWORDS.join(', ')}

Return JSON in EXACTLY this shape:
{
  "brand": {
    "name": "string (the business name, infer if not stated)",
    "tagline": "string (short punchy tagline, max 8 words)",
    "industry": "string",
    "audience": "string",
    "mood": "string (e.g., 'luxury cinematic', 'playful approachable', 'professional bold')",
    "voice": "string (writing tone description)"
  },
  "design": {
    "palette": {
      "bg": "#hex (page background)",
      "fg": "#hex (primary text)",
      "primary": "#hex (brand primary)",
      "secondary": "#hex",
      "accent": "#hex (eye-catching accent)",
      "muted": "#hex (subtle text)",
      "surface": "#hex (card surface)"
    },
    "fonts": { "heading": "string (from FONT_POOL)", "body": "string (from FONT_POOL)" },
    "radius": "0px|4px|8px|16px|24px",
    "style": "one of style keywords",
    "dark": true|false
  },
  "sections": [
    {
      "type": "navbar",
      "variant": "one of navbar variants",
      "content": {
        "logo_text": "string (brand name)",
        "links": [{"label": "string", "href": "#section-id"}],
        "cta": {"label": "string", "href": "#contact"}
      }
    },
    {
      "type": "hero",
      "variant": "one of hero variants",
      "content": {
        "eyebrow": "string (small label above headline, optional)",
        "heading": "string (max 10 words, powerful)",
        "sub": "string (1-2 sentences, specific to business)",
        "primaryCta": {"label": "string", "href": "#contact"},
        "secondaryCta": {"label": "string", "href": "#features"},
        "image_query": "string (2-4 keywords for free image)",
        "badges": ["string"]
      }
    }
  ],
  "seo": { "title": "string", "description": "string", "keywords": ["string"] }
}

ADDITIONAL section types you may include (choose 4-7 that best serve THIS business): features, services, gallery, testimonials, stats, process, pricing, faq, cta, contact, footer.

For 'features' content: { heading, sub, items: [{title, description, icon (lucide icon name), image_query (optional)}] } — 3-6 items.
For 'services' content: { heading, sub, items: [{title, description, price (optional), image_query}] } — 3-6 items.
For 'gallery' content: { heading, sub, items: [{caption, image_query}] } — 4-8 items.
For 'testimonials' content: { heading, items: [{quote, name, role, location}] } — 3-5 items. Use realistic but clearly example names from likely demographic.
For 'stats' content: { items: [{value, label}] } — 3-4 items.
For 'process' content: { heading, sub, items: [{step, title, description}] } — 3-5 steps.
For 'pricing' content: { heading, sub, items: [{name, price, period, features: [string], cta: {label, href}, highlighted: bool}] } — 2-3 tiers.
For 'faq' content: { heading, items: [{q, a}] } — 5-8 items.
For 'cta' content: { heading, sub, primaryCta, secondaryCta, image_query (optional) }.
For 'contact' content: { heading, sub, email, phone, address, hours, fields: [{name, label, type}] }.
For 'footer' content: { tagline, columns: [{title, links: [{label, href}]}], social: [{name, href}], copyright }.

Make every choice INTENTIONAL and UNIQUE to this exact business. Do not output a generic shape. Vary section orderings, variants, and color palettes between different prompts.`;
}

export async function generateWebsite(prompt) {
  const client = getClient();
  const completion = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(prompt) }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.9,
    max_tokens: 4000
  });
  const raw = completion.choices[0].message.content;
  const data = JSON.parse(raw);
  data.id = uuidv4();
  data.prompt = prompt;
  data.createdAt = new Date().toISOString();
  // Ensure each section has an id
  data.sections = (data.sections || []).map((s, i) => ({ id: s.id || `${s.type}-${i}-${Math.random().toString(36).slice(2,7)}`, ...s }));
  return data;
}

export async function refineWebsite(currentSite, command) {
  const client = getClient();
  const completion = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT + '\n\nYou are refining an EXISTING website. Preserve the brand identity unless the user explicitly asks to change it. Apply ONLY the changes the user requests. Return the COMPLETE updated JSON in the same schema.' },
      { role: 'user', content: `CURRENT WEBSITE JSON:\n${JSON.stringify(currentSite)}\n\nUSER REFINEMENT COMMAND (voice):\n"""${command}"""\n\nReturn the updated full JSON.` }
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
    max_tokens: 4000
  });
  const raw = completion.choices[0].message.content;
  const data = JSON.parse(raw);
  data.id = currentSite.id;
  data.prompt = currentSite.prompt;
  data.createdAt = currentSite.createdAt;
  data.updatedAt = new Date().toISOString();
  data.sections = (data.sections || []).map((s, i) => ({ id: s.id || `${s.type}-${i}-${Math.random().toString(36).slice(2,7)}`, ...s }));
  return data;
}
