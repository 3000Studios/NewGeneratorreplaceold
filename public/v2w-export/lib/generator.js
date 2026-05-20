import { getClient } from './openaiClient';
import { SECTION_VARIANTS, FONT_POOL, STYLE_KEYWORDS } from './schema';
import { v4 as uuidv4 } from 'uuid';

const SYSTEM_PROMPT = `You are the world's best AI brand strategist, copywriter, UX designer, and frontend engineer combined. The user describes a business by voice. You must output a FULLY CUSTOM, UNIQUE, NON-TEMPLATE website specification as strict JSON.

ABSOLUTE RULES (these are MUST):
1. STRICTLY HONOR the user's request. If they say "add a hero video background", "make it darker", "use red and black", "no testimonials", "add a pricing section" — DO EXACTLY THAT.
2. NEVER use lorem ipsum, placeholders, or generic phrases like 'Welcome to our website'.
3. Every word of copy must be specific, on-brand, and unique to THIS business.
4. Image queries MUST be highly specific to the brand and subject — combine 5-8 descriptors: SUBJECT + ADJECTIVE + STYLE + SETTING + BRAND CONTEXT.
   - BAD: "car detailing" or "business" or "team meeting"
   - GOOD: "luxury black sports car gold rim mirror polish miami sunset cinematic"
   - GOOD: "vintage gold filigree ring on velvet dark moody editorial paris boutique"
   - GOOD: "freshly poured sourdough bread crust steaming rustic wooden table morning light brooklyn bakery"
5. Pick a UNIQUE color palette (NOT default blue). Match brand mood.
6. Pick a UNIQUE font pairing from the provided FONT_POOL list.
7. Pick a UNIQUE layout variant per section. Vary the variants — do not use the same family for all.
8. Section order must be intentional for THIS business (restaurant → gallery early; SaaS → features/pricing prominent; luxury → hero/testimonials hero).
9. Generate 6-10 sections total INCLUDING navbar and footer.

HERO VIDEO UNDERLAYMENT:
- If the user mentions video/cinematic/animated/motion/film/dynamic in their prompt, OR the brand mood is luxury/cinematic/bold/futuristic, set the hero variant to "fullscreen-video" and include a "video_category" field describing the desired video subject in 1-2 lowercase words from this set: "nature", "ocean", "wildlife", "pets", "abstract", "city", "luxury", "tech", "food", "fitness", "fashion", "cinematic". The renderer will resolve this to either a real video or a premium animated mesh gradient.
- Even for non-video hero variants, you may include "video_category" as an OPTIONAL cinematic background.

IMAGE QUERIES (image_query field — applies to hero, features, services, gallery, cta):
- Always write 5-8 descriptors separated by spaces.
- Always include brand context (e.g., the business type + location/style).
- Make each image_query DIFFERENT for each section/item — never reuse the same query.

YOU MUST RESPOND WITH VALID JSON ONLY.`;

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
        "cta": {"label": "string", "href": "#contact"},
        "behavior": "sticky | fade-on-scroll | hide-on-scroll | static (pick based on user request or brand mood)"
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
        "image_query": "string (5-8 SPECIFIC descriptors: subject + adjective + style + setting + brand context, e.g. 'luxury black sports car gold rim polish miami sunset cinematic')",
        "video_category": "string (optional; one of: nature, ocean, wildlife, pets, abstract, city, luxury, tech, food, fitness, fashion, cinematic). Set this when the user mentioned video/cinematic/animated/dynamic or when the brand is luxury/cinematic.",
        "text_reveal": "letter | word | line | none (pick based on style \u2014 luxury/cinematic = letter or word; minimal = none)",
        "badges": ["string"]
      }
    }
  ],
  "seo": { "title": "string", "description": "string", "keywords": ["string"] }
}

ADDITIONAL section types you may include (choose 4-7 that best serve THIS business): features, services, gallery, testimonials, stats, process, pricing, faq, cta, contact, footer.

Every section MUST include an "animation" field with one of: "fade-up" | "fade-down" | "slide-left" | "slide-right" | "scale" | "fade" | "blur" | "none". Pick varied animations across sections. If the user requested a specific direction (e.g. "cards slide in from the left"), set that exact animation on ALL relevant content sections. Default: alternate fade-up / slide-left / slide-right across sections so the page feels alive.

For 'features' content: { heading, sub, items: [{title, description, icon (lucide icon name), image_query (optional, very specific)}] } \u2014 3-6 items.
For 'services' content: { heading, sub, items: [{title, description, price (optional), image_query (very specific)}] } \u2014 3-6 items.
For 'gallery' content: { heading, sub, items: [{caption, image_query (very specific & DIFFERENT for each)}] } \u2014 4-8 items.
For 'testimonials' content: { heading, items: [{quote, name, role, location}] } \u2014 3-5 items. Use realistic example names.
For 'stats' content: { items: [{value, label}] } \u2014 3-4 items.
For 'process' content: { heading, sub, items: [{step, title, description}] } \u2014 3-5 steps.
For 'pricing' content: { heading, sub, items: [{name, price, period, features: [string], cta: {label, href}, highlighted: bool}] } \u2014 2-3 tiers.
For 'faq' content: { heading, items: [{q, a}] } \u2014 5-8 items.
For 'cta' content: { heading, sub, primaryCta, secondaryCta, image_query (optional, very specific) }.
For 'contact' content: { heading, sub, email, phone, address, hours, fields: [{name, label, type}] }.
For 'footer' content: { tagline, columns: [{title, links: [{label, href}]}], social: [{name, href}], copyright }.

CRITICAL: If the user asked for specific colors (e.g. "green and gold"), use those EXACT hex equivalents in the palette \u2014 do not substitute. If the user asked for a specific animation (e.g. "cards slide in from the left"), set those sections' animation field to "slide-left". If the user asked for nav to "fade on scroll", set navbar.content.behavior to "fade-on-scroll". If the user asked for "video background", set hero.variant to "fullscreen-video" and provide video_category.

Make every choice INTENTIONAL and UNIQUE to this exact business.`;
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
