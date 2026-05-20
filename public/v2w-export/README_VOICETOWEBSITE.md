# VoiceToWebsite — Voice-Native AI Generator (drop-in replacement)

This bundle replaces a website generator with a voice-native AI pipeline.
End-to-end: **voice → OpenAI gpt-4o-mini → structured JSON → custom React renderer → live preview**.

## ✨ What it does

- Voice (Web Speech API) or text input on a cinematic landing page
- AI generates UNIQUE non-template websites: custom palette, font pair, layout variants
- **Honors literal commands**: "use forest green and cream", "cards slide from the left",
  "headlines reveal letter by letter", "nav fades on scroll", "add hero video background"
- Free AI-generated contextual images via Pollinations.ai (no key needed)
- IntersectionObserver scroll-reveals, hover lift, text reveal modes
- Diagonal scrolling "VoiceToWebsite.com" watermark on previews
- Refine-by-voice modal — keep talking, site updates live

## 📁 What's in this bundle

```
app/
  page.js                              Landing + generator + preview UX
  layout.js                            Google fonts, dark theme
  globals.css                          Mesh gradient, watermark, hover & mic animations
  api/[[...path]]/route.js             /api/generate, /api/refine, /api/projects[/:id]

components/
  SiteRenderer.js                      AI JSON → custom React (13 section types × 2-5 variants)
                                       Includes Reveal, TextReveal, VideoUnderlay, nav scroll FX

lib/
  openaiClient.js                      OpenAI SDK (auto-selects OPENAI_API_KEY or EMERGENT_LLM_KEY)
  storage.js                           Unified data layer (auto-selects Cloudflare D1 or MongoDB)
  cloudflareD1.js                      Cloudflare D1 HTTP API adapter
  mongo.js                             MongoDB adapter (fallback)
  imageEngine.js                       Pollinations.ai + LoremFlickr + Cloudinary demo videos
  schema.js                            Section variants, font pool, style keywords
  generator.js                         Master prompt + JSON pipeline + refine

.env.example                           All env vars documented
schema.sql                             Cloudflare D1 schema (auto-created at runtime too)
package.json                           Includes: openai, framer-motion, mongodb, lucide-react
README_VOICETOWEBSITE.md               This file
```

## 🚀 Install (Next.js 14 App Router)

```bash
yarn install
cp .env.example .env.local
# Fill in OPENAI_API_KEY and Cloudflare D1 details (see below)
yarn dev    # → http://localhost:3000
```

## 🔑 OpenAI setup

1. Go to https://platform.openai.com/api-keys and create a key.
2. **CRITICAL**: Add billing/credits at https://platform.openai.com/settings/organization/billing.
   Without credits you'll get `insufficient_quota` (HTTP 429).
3. Put the key in `.env.local`:
   ```
   OPENAI_API_KEY=sk-...
   ```

If the key starts with `sk-svcacct-` it's a service-account key — these also work but the
underlying project must have credits.

## 🗄️ Cloudflare D1 setup (compatible with 3000Studios existing schema)

1. In the Cloudflare dashboard → Workers & Pages → D1 → Create database.
   Name it `voicetowebsite` (or anything).
2. Note the **Database ID** (UUID, shown in the URL or dashboard).
3. Note your **Account ID** (right sidebar of the Cloudflare dashboard home).
4. Create an **API Token** at https://dash.cloudflare.com/profile/api-tokens with
   permission: `Account → D1 → Edit` scoped to your account.
5. Fill in `.env.local`:
   ```
   CF_ACCOUNT_ID=...
   CF_D1_DATABASE_ID=...
   CF_API_TOKEN=...
   ```
6. Run the schema (or just hit any API endpoint — the app auto-creates the table):
   ```bash
   wrangler d1 execute voicetowebsite --file=schema.sql
   ```

The app uses the **D1 HTTP API**, so this works from any Node host (Vercel, Render,
Railway, your own VPS, or Cloudflare Pages/Workers). No D1 binding required.

If `CF_*` vars are absent, the app silently falls back to MongoDB (`MONGO_URL` + `DB_NAME`).

## 🌍 Deploy

Works on any Node host:
- **Vercel / Render / Railway / Fly**: standard Next.js deploy. Set env vars in dashboard.
- **Cloudflare Pages (Functions)**: use `@cloudflare/next-on-pages` to wrap. The D1 binding
  will work if you bind `DB` in `wrangler.toml`, but the HTTP-API path in `cloudflareD1.js`
  works as-is even without bindings.

## 🩺 Health check

`GET /api/health` → `{ ok: true, service, backend: "cloudflare-d1" | "mongodb", time }`

Use this to confirm which DB the app picked.

## 🛣️ API surface

| Endpoint                | Method | Body                            | Returns                     |
|-------------------------|--------|---------------------------------|-----------------------------|
| `/api/health`           | GET    | —                               | `{ ok, backend, time }`     |
| `/api/generate`         | POST   | `{ prompt }`                    | `{ site }`                  |
| `/api/refine`           | POST   | `{ site, command }`             | `{ site }` (updated)        |
| `/api/projects`         | GET    | —                               | `{ projects: [...] }`       |
| `/api/projects/:id`     | GET    | —                               | `{ project }`               |
| `/api/projects/:id`     | DELETE | —                               | `{ ok: true }`              |
| `/api/projects`         | POST   | `{ site }`                      | `{ ok: true }` (manual save)|

## 🎤 What to say to it

The AI reads your prompt and infers design decisions. Try things like:

- *"I run a luxury mobile car detailing biz in Miami. Black and gold cinematic feel.
   Hero video background. Headings reveal letter by letter. Cards slide in from the left.
   Nav fades on scroll. Include booking, testimonials, before-after gallery."*
- *"Modern dental clinic in Austin. Navy and white. Clean, trustworthy. Nav hides on
   scroll down. Booking, services, team."*
- *"Indie game studio launching Meadowbrook, a cozy farming game. Playful, colorful,
   mint green and peach. Cards slide from the right. Bento grid hero."*

It maps natural language → `palette`, `fonts.heading`, `sections[].variant`,
`sections[].animation`, `navbar.content.behavior`, `hero.content.text_reveal`,
`hero.content.video_category`, `image_query` (very specific per item), etc.

## 🧱 Not yet included (roadmap)

- Dashboard / Projects UI page
- Inline click-to-edit on preview
- Auto-blog system (per-site SEO blog drafts)
- Logo + Brand Kit generator with SVG export
- Stripe billing + plan gates ($9.99/$19.99/$49.99)
- Cloudflare Pages/Workers one-click publish flow
- White-label / agency mode

Drop me a line in your next conversation to ship any of these.
