// Master JSON schema VoiceToWebsite generates and renders.
// Each section has a TYPE and a VARIANT. The renderer ensures uniqueness.

export const SECTION_VARIANTS = {
  navbar: ['glass-floating', 'minimal-left', 'center-logo'],
  hero: ['split-image', 'centered-massive', 'asymmetric-magazine', 'fullscreen-gradient', 'fullscreen-video', 'bento-hero'],
  features: ['bento-grid', 'alternating-rows', 'icon-cards', 'minimal-list'],
  services: ['card-grid', 'accordion-rich', 'alternating-image'],
  gallery: ['masonry', 'grid-3'],
  testimonials: ['cards-row', 'single-large', 'marquee'],
  stats: ['inline-strip', 'big-numbers'],
  process: ['steps-vertical', 'steps-horizontal'],
  pricing: ['three-tier', 'side-feature', 'comparison-strip'],
  faq: ['accordion', 'two-column'],
  cta: ['full-gradient', 'split-card', 'banner'],
  contact: ['split-form', 'centered-form'],
  footer: ['multi-column', 'minimal-dark']
};

export const STYLE_KEYWORDS = ['luxury', 'modern', 'cinematic', 'editorial', 'minimal', 'bold', 'glass', 'brutalist', 'futuristic', 'elegant', 'playful'];

export const FONT_POOL = [
  { heading: 'Playfair Display', body: 'Inter' },
  { heading: 'Space Grotesk', body: 'Inter' },
  { heading: 'Syne', body: 'Inter' },
  { heading: 'Sora', body: 'Inter' },
  { heading: 'DM Serif Display', body: 'DM Sans' },
  { heading: 'Bebas Neue', body: 'Inter' },
  { heading: 'Outfit', body: 'Fraunces' },
  { heading: 'Fraunces', body: 'Outfit' },
  { heading: 'Manrope', body: 'JetBrains Mono' },
  { heading: 'Plus Jakarta Sans', body: 'IBM Plex Mono' },
  { heading: 'Cormorant Garamond', body: 'Urbanist' },
  { heading: 'Libre Baskerville', body: 'Raleway' }
];
