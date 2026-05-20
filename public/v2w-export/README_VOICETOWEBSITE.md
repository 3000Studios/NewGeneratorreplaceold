# VoiceToWebsite — Generator Engine (replacement)

This bundle replaces the website generator with a voice-native, AI-powered, non-template engine.

## What's in here

```
app/
  page.js                              # Cinematic landing + generator + preview UI
  layout.js                            # Google fonts, dark theme metadata
  globals.css                          # Mesh-gradient, watermark, hover animations, mic glow
  api/[[...path]]/route.js             # /api/generate, /api/refine, /api/projects[/:id]
components/
  SiteRenderer.js                      # Reads AI JSON, renders 13 section types × 2-5 variants
                                       # Includes: VideoUnderlay, Reveal (IntersectionObserver),
                                       # TextReveal (letter/word/line), nav scroll behaviors,
                                       # card hover lift, image zoom, CTA hover
lib/
  openaiClient.js                      # OpenAI SDK pointed at Emergent universal LLM endpoint
  mongo.js                             # MongoDB connection (cached)
  imageEngine.js                       # Pollinations.ai (free AI image gen, no key)
                                       # + LoremFlickr fallback + Cloudinary demo videos
  schema.js                            # Section variants + font pool + style keywords
  generator.js                         # Master prompt: structured JSON + literal command honoring
.env.example                           # Required env vars
package.json                           # Adds: openai, framer-motion
```

## Install

```bash
yarn install
# add EMERGENT_LLM_KEY (or rewrite openaiClient.js to use OPENAI_API_KEY directly with default OpenAI base URL)
cp .env.example .env.local
# Edit .env.local with your keys
yarn dev
```

## Key endpoints

- `POST /api/generate` `{ prompt }` → returns `{ site: {...full website schema...} }`
- `POST /api/refine` `{ site, command }` → returns updated site
- `GET /api/projects` → list saved
- `GET /api/projects/:id` → fetch one
- `DELETE /api/projects/:id` → delete

## What it does that your old generator didn't

1. **Voice-native input** via Web Speech API (browser-built-in, no key)
2. **Honors literal user commands**: colors, animations, scroll effects, nav behavior, video category
3. **Unique non-template output** — every site has a different palette, font pair, section order, and layout variant per section
4. **Hero video underlayment** — animated mesh gradient (Stripe/Linear-style) + real videos for ocean/nature/wildlife
5. **Scroll-reveal animations** via IntersectionObserver on every section (slide-left/right/fade-up/scale/blur)
6. **Text reveal** modes (letter/word/line) on hero headings
7. **Nav scroll behavior** (sticky / fade-on-scroll / hide-on-scroll) — AI infers from user prompt
8. **Hover effects** — card lift, image zoom, CTA hover lift, nav link underline
9. **Diagonal scrolling watermark** "VoiceToWebsite.com" overlay on preview
10. **Free AI-generated contextual images** via Pollinations.ai (no API key needed)

## Replacing your existing generator

1. Drop these files in over your existing files (paths match Next.js App Router conventions).
2. `yarn install` to pull `openai` and `framer-motion`.
3. Update `.env.local` with `EMERGENT_LLM_KEY` (or swap to OpenAI directly in `lib/openaiClient.js`).
4. `yarn dev` and visit `/`.

## Notes

- This MVP does NOT yet include: Dashboard/Projects page UI, inline editor, Auto-blog, Logo/Brand Kit generator, Stripe billing, Cloudflare Wrangler deploy. Those are next.
- The `vw-watermark` CSS class can be disabled per-plan by removing the `<div className="vw-watermark" />` from `app/page.js` preview section.
