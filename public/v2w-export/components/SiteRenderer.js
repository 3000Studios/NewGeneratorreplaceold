'use client';
import React, { useEffect, useRef, useState } from 'react';
import { imageUrl, avatarUrl, videoUrl } from '@/lib/imageEngine';
import * as Lucide from 'lucide-react';

const Icon = ({ name, size = 24, color, style }) => {
  const C = Lucide[name] || Lucide.Sparkles;
  return <C size={size} color={color} style={style} strokeWidth={1.6} />;
};

function pickAnim(section, fallback) { return section.animation || fallback; }

function useDesign(site) {
  const p = site.design?.palette || {};
  const f = site.design?.fonts || {};
  const radius = site.design?.radius || '12px';
  return {
    bg: p.bg || '#0a0a0c',
    fg: p.fg || '#fafafa',
    primary: p.primary || '#a78bfa',
    secondary: p.secondary || '#6366f1',
    accent: p.accent || '#f0abfc',
    muted: p.muted || '#9ca3af',
    surface: p.surface || '#111114',
    headingFont: `'${f.heading || 'Inter'}', serif`,
    bodyFont: `'${f.body || 'Inter'}', sans-serif`,
    radius,
  };
}

// ============ Scroll-reveal wrapper ============
function Reveal({ animation = 'fade-up', delay = 0, children, style: extra }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { setVis(true); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const init = {
    'fade-up': { opacity: 0, transform: 'translateY(40px)' },
    'fade-down': { opacity: 0, transform: 'translateY(-40px)' },
    'slide-left': { opacity: 0, transform: 'translateX(-80px)' },
    'slide-right': { opacity: 0, transform: 'translateX(80px)' },
    'scale': { opacity: 0, transform: 'scale(0.9)' },
    'fade': { opacity: 0 },
    'blur': { opacity: 0, filter: 'blur(20px)' },
    'none': {},
  }[animation] || {};
  const live = { opacity: 1, transform: 'translate(0,0) scale(1)', filter: 'blur(0)' };
  const s = { transition: `opacity 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.9s cubic-bezier(0.16,1,0.3,1) ${delay}ms, filter 0.9s ${delay}ms`, ...(vis ? live : init), ...extra };
  return <div ref={ref} style={s}>{children}</div>;
}

// ============ Animated text reveal ============
function TextReveal({ children, mode = 'word', as: As = 'span', style }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (mode === 'none' || !children) return <As style={style}>{children}</As>;
  const text = String(children);
  const parts = mode === 'letter' ? text.split('') : mode === 'line' ? [text] : text.split(' ');
  return (
    <As ref={ref} style={{ display: 'inline-block', ...style }}>
      {parts.map((p, i) => (
        <span key={i} style={{ display: 'inline-block', opacity: vis ? 1 : 0, transform: vis ? 'translateY(0)' : 'translateY(28px)', transition: `opacity 0.7s ${i * (mode === 'letter' ? 25 : 70)}ms cubic-bezier(0.16,1,0.3,1), transform 0.7s ${i * (mode === 'letter' ? 25 : 70)}ms cubic-bezier(0.16,1,0.3,1)`, whiteSpace: 'pre' }}>{p}{mode === 'word' && i < parts.length - 1 ? ' ' : ''}</span>
      ))}
    </As>
  );
}

// ============ Video / mesh underlayment ============
function VideoUnderlay({ category, d, opacity = 0.55, showMesh = true }) {
  const src = videoUrl(category);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0 }}>
      {src && (
        <video autoPlay muted loop playsInline preload="auto" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity }}>
          <source src={src} type="video/mp4" />
        </video>
      )}
      {showMesh && (
        <div style={{
          position: 'absolute', inset: 0,
          background: `radial-gradient(at 18% 28%, ${d.primary}cc, transparent 55%), radial-gradient(at 82% 22%, ${d.accent}aa, transparent 55%), radial-gradient(at 50% 88%, ${d.secondary}aa, transparent 55%), ${d.bg}`,
          backgroundSize: '180% 180%',
          animation: 'vw-mesh 18s ease-in-out infinite alternate',
          mixBlendMode: src ? 'overlay' : 'normal',
          opacity: src ? 0.7 : 1,
        }} />
      )}
      {/* film grain overlay */}
      <div style={{ position: 'absolute', inset: 0, opacity: 0.08, mixBlendMode: 'overlay', backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")", pointerEvents: 'none' }} />
      {/* darken overlay for text contrast */}
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${d.bg}88 0%, ${d.bg}33 50%, ${d.bg}cc 100%)`, pointerEvents: 'none' }} />
    </div>
  );
}

// ============ NAVBAR (with scroll behavior) ============
function Navbar({ section, d }) {
  const c = section.content || {};
  const variant = section.variant;
  const behavior = c.behavior || 'sticky'; // sticky | fade-on-scroll | hide-on-scroll | static
  const links = c.links || [];
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 80);
      if (behavior === 'hide-on-scroll') setHidden(y > lastY.current && y > 200);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [behavior]);
  const dynStyle = {
    transition: 'opacity 0.4s, transform 0.4s, background 0.4s',
    opacity: behavior === 'fade-on-scroll' && scrolled ? 0.5 : 1,
    transform: hidden ? 'translateY(-110%)' : 'translateY(0)',
  };
  const posStyle = behavior === 'static' ? { position: 'relative' } : { position: 'sticky', top: 0, zIndex: 50 };

  if (variant === 'minimal-left') {
    return (
      <header style={{ ...posStyle, ...dynStyle, backdropFilter: 'blur(16px)', background: scrolled ? `${d.bg}ee` : `${d.bg}aa`, borderBottom: scrolled ? `1px solid ${d.muted}33` : '1px solid transparent' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '18px 32px', display: 'flex', alignItems: 'center', gap: 32 }}>
          <span style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em' }}>{c.logo_text}</span>
          <nav style={{ display: 'flex', gap: 28, marginLeft: 'auto' }}>
            {links.map((l, i) => <a key={i} href={l.href} className="vw-nav-link" style={{ color: d.muted, fontSize: 14, textDecoration: 'none' }}>{l.label}</a>)}
          </nav>
          {c.cta && <a href={c.cta.href} className="vw-cta" style={{ padding: '10px 18px', borderRadius: d.radius, background: d.fg, color: d.bg, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>{c.cta.label}</a>}
        </div>
      </header>
    );
  }
  if (variant === 'center-logo') {
    return (
      <header style={{ ...posStyle, ...dynStyle, background: scrolled ? `${d.bg}ee` : `${d.bg}aa`, backdropFilter: 'blur(16px)', borderBottom: scrolled ? `1px solid ${d.muted}33` : '1px solid transparent' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 32px', display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
          <nav style={{ display: 'flex', gap: 28 }}>{links.slice(0, Math.ceil(links.length/2)).map((l, i) => <a key={i} href={l.href} className="vw-nav-link" style={{ color: d.muted, fontSize: 13, textDecoration: 'none', letterSpacing: '0.02em', textTransform: 'uppercase' }}>{l.label}</a>)}</nav>
          <span style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 22, textAlign: 'center', color: d.primary }}>{c.logo_text}</span>
          <nav style={{ display: 'flex', gap: 28, justifyContent: 'flex-end' }}>{links.slice(Math.ceil(links.length/2)).map((l, i) => <a key={i} href={l.href} className="vw-nav-link" style={{ color: d.muted, fontSize: 13, textDecoration: 'none', letterSpacing: '0.02em', textTransform: 'uppercase' }}>{l.label}</a>)}</nav>
        </div>
      </header>
    );
  }
  return (
    <header style={{ ...posStyle, top: 16, ...dynStyle, padding: '0 16px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 24, background: scrolled ? `${d.surface}ee` : `${d.surface}99`, backdropFilter: 'blur(20px)', border: `1px solid ${d.muted}22`, borderRadius: 999, boxShadow: scrolled ? `0 10px 40px -10px ${d.bg}` : 'none' }}>
        <span style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 18 }}>{c.logo_text}</span>
        <nav style={{ display: 'flex', gap: 22, marginLeft: 'auto' }}>
          {links.map((l, i) => <a key={i} href={l.href} className="vw-nav-link" style={{ color: d.muted, fontSize: 14, textDecoration: 'none' }}>{l.label}</a>)}
        </nav>
        {c.cta && <a href={c.cta.href} className="vw-cta" style={{ padding: '8px 16px', borderRadius: 999, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>{c.cta.label}</a>}
      </div>
    </header>
  );
}

// ============ HERO ============
function Hero({ section, d }) {
  const c = section.content || {};
  const v = section.variant;
  const img = c.image_query ? imageUrl(c.image_query, 1600, 1200, section.id) : null;
  const txtMode = c.text_reveal || 'word';

  if (v === 'fullscreen-video' || c.video_category) {
    return (
      <section id={section.id} style={{ position: 'relative', minHeight: '92vh', display: 'flex', alignItems: 'center', padding: '120px 32px 80px', overflow: 'hidden', color: '#fff' }}>
        <VideoUnderlay category={c.video_category || 'cinematic'} d={d} />
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
          {c.eyebrow && <Reveal animation="fade" delay={100}><div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', color: '#fff', fontSize: 12, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 28 }}>{c.eyebrow}</div></Reveal>}
          <h1 style={{ fontFamily: d.headingFont, fontWeight: 800, fontSize: 'clamp(48px, 8vw, 112px)', lineHeight: 0.96, letterSpacing: '-0.045em', margin: 0, color: '#fff', textShadow: '0 6px 40px rgba(0,0,0,0.5)' }}>
            <TextReveal mode={txtMode}>{c.heading}</TextReveal>
          </h1>
          <Reveal animation="fade-up" delay={300}><p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 20, lineHeight: 1.55, marginTop: 28, maxWidth: 700, marginInline: 'auto', textShadow: '0 2px 20px rgba(0,0,0,0.4)' }}>{c.sub}</p></Reveal>
          <Reveal animation="fade-up" delay={500}>
            <div style={{ display: 'flex', gap: 14, marginTop: 44, justifyContent: 'center', flexWrap: 'wrap' }}>
              {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '18px 32px', borderRadius: d.radius, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, fontWeight: 700, textDecoration: 'none', boxShadow: `0 20px 60px -10px ${d.primary}`, fontSize: 16 }}>{c.primaryCta.label}</a>}
              {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '18px 32px', borderRadius: d.radius, background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  if (v === 'split-image') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 60, alignItems: 'center' }}>
          <Reveal animation="slide-left">
            <div>
              {c.eyebrow && <div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, background: `${d.primary}1a`, color: d.primary, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 24 }}>{c.eyebrow}</div>}
              <h1 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(40px, 6vw, 72px)', lineHeight: 1.05, letterSpacing: '-0.03em', margin: 0 }}><TextReveal mode={txtMode}>{c.heading}</TextReveal></h1>
              <p style={{ color: d.muted, fontSize: 18, lineHeight: 1.6, marginTop: 24, maxWidth: 540 }}>{c.sub}</p>
              <div style={{ display: 'flex', gap: 12, marginTop: 36, flexWrap: 'wrap' }}>
                {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '16px 28px', borderRadius: d.radius, background: d.fg, color: d.bg, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>{c.primaryCta.label} <Icon name="ArrowRight" size={18} /></a>}
                {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '16px 28px', borderRadius: d.radius, border: `1px solid ${d.muted}55`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
              </div>
            </div>
          </Reveal>
          {img && <Reveal animation="slide-right"><div style={{ aspectRatio: '4/5', borderRadius: parseInt(d.radius)*2 || 24, overflow: 'hidden', position: 'relative', boxShadow: `0 40px 80px -20px ${d.primary}40` }}>
            <img src={img} alt={c.heading} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="eager" />
            <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(135deg, transparent 60%, ${d.primary}40)` }} />
          </div></Reveal>}
        </div>
      </section>
    );
  }
  if (v === 'centered-massive') {
    return (
      <section id={section.id} style={{ padding: '120px 32px 80px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 0%, ${d.primary}33, transparent 60%)`, pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1000, margin: '0 auto', position: 'relative' }}>
          {c.eyebrow && <Reveal animation="fade"><div style={{ display: 'inline-block', padding: '6px 14px', borderRadius: 999, background: `${d.accent}1a`, color: d.accent, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 28 }}>{c.eyebrow}</div></Reveal>}
          <h1 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(48px, 8vw, 104px)', lineHeight: 0.98, letterSpacing: '-0.04em', margin: 0, background: `linear-gradient(180deg, ${d.fg}, ${d.primary})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}><TextReveal mode={txtMode}>{c.heading}</TextReveal></h1>
          <Reveal animation="fade-up" delay={200}><p style={{ color: d.muted, fontSize: 20, lineHeight: 1.6, marginTop: 28, maxWidth: 640, marginInline: 'auto' }}>{c.sub}</p></Reveal>
          <Reveal animation="fade-up" delay={400}>
            <div style={{ display: 'flex', gap: 12, marginTop: 40, justifyContent: 'center', flexWrap: 'wrap' }}>
              {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '18px 32px', borderRadius: d.radius, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, fontWeight: 700, textDecoration: 'none', boxShadow: `0 20px 50px -10px ${d.primary}80` }}>{c.primaryCta.label}</a>}
              {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '18px 32px', borderRadius: d.radius, border: `1px solid ${d.muted}55`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
            </div>
          </Reveal>
        </div>
        {img && <Reveal animation="scale" delay={600}><div style={{ maxWidth: 1100, margin: '60px auto 0', borderRadius: 24, overflow: 'hidden', boxShadow: `0 60px 120px -20px ${d.primary}50` }}>
          <img src={img} alt="" style={{ width: '100%', display: 'block' }} />
        </div></Reveal>}
      </section>
    );
  }
  if (v === 'fullscreen-gradient') {
    return (
      <section id={section.id} style={{ minHeight: '90vh', display: 'flex', alignItems: 'center', padding: '80px 32px', background: `radial-gradient(800px 600px at 80% 50%, ${d.primary}55, transparent 60%), radial-gradient(600px 400px at 20% 80%, ${d.accent}40, transparent 60%), ${d.bg}`, position: 'relative' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          {c.eyebrow && <Reveal animation="fade"><div style={{ color: d.accent, fontSize: 13, fontWeight: 600, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 20 }}>{c.eyebrow}</div></Reveal>}
          <h1 style={{ fontFamily: d.headingFont, fontWeight: 800, fontSize: 'clamp(44px, 7vw, 88px)', lineHeight: 1.02, letterSpacing: '-0.035em', margin: 0 }}><TextReveal mode={txtMode}>{c.heading}</TextReveal></h1>
          <Reveal animation="fade-up" delay={200}><p style={{ color: d.muted, fontSize: 20, lineHeight: 1.6, marginTop: 28, maxWidth: 620 }}>{c.sub}</p></Reveal>
          <Reveal animation="fade-up" delay={400}><div style={{ display: 'flex', gap: 12, marginTop: 40, flexWrap: 'wrap' }}>
            {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '16px 28px', borderRadius: d.radius, background: d.fg, color: d.bg, fontWeight: 700, textDecoration: 'none' }}>{c.primaryCta.label}</a>}
            {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '16px 28px', borderRadius: d.radius, border: `1px solid ${d.fg}33`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
          </div></Reveal>
        </div>
      </section>
    );
  }
  if (v === 'asymmetric-magazine') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 1fr', gap: 24, alignItems: 'start' }}>
          <Reveal animation="slide-left"><div style={{ paddingTop: 80 }}>
            {c.eyebrow && <div style={{ fontFamily: d.bodyFont, color: d.accent, fontSize: 12, fontWeight: 600, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 16 }}>{c.eyebrow}</div>}
            <p style={{ color: d.muted, fontSize: 15, lineHeight: 1.7 }}>{c.sub}</p>
            <div style={{ marginTop: 24 }}>{c.primaryCta && <a href={c.primaryCta.href} style={{ color: d.primary, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 4 }}>{c.primaryCta.label} →</a>}</div>
          </div></Reveal>
          <Reveal animation="fade-up"><h1 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(42px, 6.5vw, 96px)', lineHeight: 0.95, letterSpacing: '-0.04em', margin: 0 }}><TextReveal mode={txtMode}>{c.heading}</TextReveal></h1></Reveal>
          {img && <Reveal animation="slide-right"><div style={{ aspectRatio: '3/4', borderRadius: 16, overflow: 'hidden', marginTop: 40 }}><img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div></Reveal>}
        </div>
      </section>
    );
  }
  // bento-hero
  return (
    <section id={section.id} style={{ padding: '60px 32px', maxWidth: 1280, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gridAutoRows: 'minmax(140px, auto)', gap: 16 }}>
        <Reveal animation="slide-left" style={{ gridColumn: 'span 4', gridRow: 'span 2' }}>
          <div className="vw-card" style={{ padding: 48, borderRadius: 24, background: `linear-gradient(135deg, ${d.primary}33, ${d.accent}22)`, border: `1px solid ${d.muted}22`, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
            <div>
              {c.eyebrow && <div style={{ color: d.accent, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 16 }}>{c.eyebrow}</div>}
              <h1 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(36px, 5vw, 64px)', lineHeight: 1.04, letterSpacing: '-0.03em', margin: 0 }}><TextReveal mode={txtMode}>{c.heading}</TextReveal></h1>
              <p style={{ color: d.muted, marginTop: 20, fontSize: 17, lineHeight: 1.6 }}>{c.sub}</p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '14px 24px', borderRadius: d.radius, background: d.fg, color: d.bg, fontWeight: 600, textDecoration: 'none' }}>{c.primaryCta.label}</a>}
              {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '14px 24px', borderRadius: d.radius, border: `1px solid ${d.muted}55`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
            </div>
          </div>
        </Reveal>
        {img && <Reveal animation="slide-right" style={{ gridColumn: 'span 2', gridRow: 'span 2' }}><div className="vw-card" style={{ borderRadius: 24, overflow: 'hidden', height: '100%' }}><img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div></Reveal>}
        {(c.badges || []).slice(0, 3).map((b, i) => (
          <Reveal key={i} animation="fade-up" delay={200 + i * 100} style={{ gridColumn: 'span 2' }}>
            <div className="vw-card" style={{ padding: 24, borderRadius: 16, background: d.surface, border: `1px solid ${d.muted}22`, display: 'flex', alignItems: 'center', gap: 12, height: '100%' }}>
              <Icon name={['Sparkles','Star','Zap'][i]} size={20} color={d.accent} />
              <span style={{ fontSize: 14, color: d.muted }}>{b}</span>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ============ FEATURES ============
function Features({ section, d }) {
  const c = section.content || {};
  const v = section.variant;
  const items = c.items || [];

  if (v === 'bento-grid') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1280, margin: '0 auto' }}>
        {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ maxWidth: 720, marginBottom: 48 }}>
          <h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>
          {c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16 }}>{c.sub}</p>}
        </div></Reveal>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 16 }}>
          {items.map((it, i) => {
            const span = [4,2,3,3,2,4][i % 6] || 3;
            const anim = ['slide-left','slide-right','fade-up','slide-right','slide-left','fade-up'][i%6];
            return (
              <Reveal key={i} animation={anim} delay={i * 100} style={{ gridColumn: `span ${span}` }}>
                <div className="vw-card" style={{ padding: 32, borderRadius: 20, background: d.surface, border: `1px solid ${d.muted}22`, minHeight: 200, height: '100%', position: 'relative', overflow: 'hidden' }}>
                  <Icon name={it.icon || 'Sparkles'} size={28} color={d.primary} />
                  <h3 style={{ fontFamily: d.headingFont, fontSize: 22, fontWeight: 600, marginTop: 20, letterSpacing: '-0.01em' }}>{it.title}</h3>
                  <p style={{ color: d.muted, marginTop: 10, lineHeight: 1.6, fontSize: 15 }}>{it.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    );
  }
  if (v === 'alternating-rows') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
        {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 60px' }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16 }}>{c.sub}</p>}</div></Reveal>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 80 }}>
          {items.map((it, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
              <Reveal animation={i%2 ? 'slide-right' : 'slide-left'} style={{ order: i%2 ? 2 : 1 }}>
                <div>
                  <Icon name={it.icon || 'Sparkles'} size={32} color={d.accent} />
                  <h3 style={{ fontFamily: d.headingFont, fontSize: 32, fontWeight: 700, marginTop: 16, letterSpacing: '-0.02em' }}>{it.title}</h3>
                  <p style={{ color: d.muted, marginTop: 12, fontSize: 17, lineHeight: 1.6 }}>{it.description}</p>
                </div>
              </Reveal>
              <Reveal animation={i%2 ? 'slide-left' : 'slide-right'} style={{ order: i%2 ? 1 : 2 }}>
                <div className="vw-card" style={{ aspectRatio: '4/3', borderRadius: 16, overflow: 'hidden', background: `linear-gradient(135deg, ${d.primary}22, ${d.accent}22)` }}>
                  {it.image_query && <img src={imageUrl(it.image_query, 800, 600, section.id+i)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (v === 'minimal-list') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 900, margin: '0 auto' }}>
        {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: '0 0 48px' }}>{c.heading}</h2></Reveal>}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {items.map((it, i) => (
            <Reveal key={i} animation={pickAnim(section, 'slide-left')} delay={i*80}>
              <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: 24, padding: '32px 0', borderTop: `1px solid ${d.muted}22` }}>
                <div style={{ color: d.muted, fontFamily: d.bodyFont, fontSize: 14 }}>{String(i+1).padStart(2,'0')}</div>
                <div>
                  <h3 style={{ fontFamily: d.headingFont, fontSize: 24, fontWeight: 600, margin: 0, letterSpacing: '-0.02em' }}>{it.title}</h3>
                  <p style={{ color: d.muted, marginTop: 10, lineHeight: 1.6 }}>{it.description}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    );
  }
  // icon-cards
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1280, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 56px' }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16 }}>{c.sub}</p>}</div></Reveal>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {items.map((it, i) => (
          <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*100}>
            <div className="vw-card" style={{ padding: 32, borderRadius: 16, background: d.surface, border: `1px solid ${d.muted}22`, height: '100%' }}>
              <div style={{ width: 52, height: 52, borderRadius: 12, background: `${d.primary}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={it.icon || 'Sparkles'} size={26} color={d.primary} /></div>
              <h3 style={{ fontFamily: d.headingFont, fontSize: 20, fontWeight: 600, marginTop: 20 }}>{it.title}</h3>
              <p style={{ color: d.muted, marginTop: 10, lineHeight: 1.6, fontSize: 15 }}>{it.description}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ============ SERVICES, GALLERY, TESTIMONIALS, STATS, PROCESS, PRICING, FAQ, CTA, CONTACT, FOOTER ============
function Services({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  if (section.variant === 'accordion-rich') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1100, margin: '0 auto' }}>
        {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ marginBottom: 40 }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 12 }}>{c.sub}</p>}</div></Reveal>}
        {items.map((it, i) => (
          <Reveal key={i} animation={pickAnim(section, 'slide-left')} delay={i*80}>
            <details open={i===0} style={{ borderTop: `1px solid ${d.muted}33`, padding: '28px 0' }}>
              <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', listStyle: 'none' }}>
                <h3 style={{ fontFamily: d.headingFont, fontSize: 28, fontWeight: 600, margin: 0, letterSpacing: '-0.02em' }}>{it.title}</h3>
                {it.price && <span style={{ color: d.accent, fontWeight: 600 }}>{it.price}</span>}
              </summary>
              <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: it.image_query ? '1.4fr 1fr' : '1fr', gap: 32 }}>
                <p style={{ color: d.muted, lineHeight: 1.7, fontSize: 16 }}>{it.description}</p>
                {it.image_query && <img src={imageUrl(it.image_query, 600, 400, section.id+i)} alt="" style={{ width: '100%', borderRadius: 12, aspectRatio: '4/3', objectFit: 'cover' }} />}
              </div>
            </details>
          </Reveal>
        ))}
      </section>
    );
  }
  if (section.variant === 'alternating-image') return <Features section={{...section, variant: 'alternating-rows'}} d={d} />;
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1280, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 56px' }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16 }}>{c.sub}</p>}</div></Reveal>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
        {items.map((it, i) => (
          <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*120}>
            <div className="vw-card" style={{ borderRadius: 20, overflow: 'hidden', background: d.surface, border: `1px solid ${d.muted}22`, height: '100%' }}>
              {it.image_query && <div style={{ aspectRatio: '16/10', overflow: 'hidden' }}><img src={imageUrl(it.image_query, 600, 400, section.id+i)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} className="vw-zoom" /></div>}
              <div style={{ padding: 28 }}>
                <h3 style={{ fontFamily: d.headingFont, fontSize: 22, fontWeight: 600, margin: 0 }}>{it.title}</h3>
                <p style={{ color: d.muted, marginTop: 10, lineHeight: 1.6, fontSize: 15 }}>{it.description}</p>
                {it.price && <div style={{ marginTop: 16, color: d.accent, fontWeight: 700, fontSize: 18 }}>{it.price}</div>}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Gallery({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1400, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ marginBottom: 40 }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 12 }}>{c.sub}</p>}</div></Reveal>}
      {section.variant === 'masonry' ? (
        <div style={{ columnCount: 3, columnGap: 16 }}>
          {items.map((it, i) => (
            <Reveal key={i} animation={pickAnim(section, 'scale')} delay={i*80}>
              <div className="vw-card" style={{ breakInside: 'avoid', marginBottom: 16, borderRadius: 12, overflow: 'hidden', background: d.surface }}>
                <img src={imageUrl(it.image_query || 'gallery', 600, 400 + (i%3)*150, section.id+i)} alt={it.caption || ''} style={{ width: '100%', display: 'block' }} className="vw-zoom" />
                {it.caption && <div style={{ padding: 12, color: d.muted, fontSize: 13 }}>{it.caption}</div>}
              </div>
            </Reveal>
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          {items.map((it, i) => (
            <Reveal key={i} animation={pickAnim(section, 'scale')} delay={i*80}>
              <div className="vw-card" style={{ aspectRatio: '4/5', borderRadius: 12, overflow: 'hidden', position: 'relative' }}>
                <img src={imageUrl(it.image_query || 'gallery', 600, 750, section.id+i)} alt={it.caption || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} className="vw-zoom" />
                {it.caption && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '20px 16px', background: 'linear-gradient(transparent, rgba(0,0,0,0.7))', color: '#fff', fontSize: 14, fontWeight: 600 }}>{it.caption}</div>}
              </div>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

function Testimonials({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  if (section.variant === 'single-large') {
    const t = items[0] || {};
    return (
      <section id={section.id} style={{ padding: '100px 32px', maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
        <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ fontSize: 80, color: d.accent, lineHeight: 1, fontFamily: d.headingFont }}>“</div>
        <blockquote style={{ fontFamily: d.headingFont, fontSize: 'clamp(24px, 3vw, 36px)', lineHeight: 1.4, fontWeight: 400, letterSpacing: '-0.02em', margin: '16px 0' }}>{t.quote}</blockquote>
        <div style={{ marginTop: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <img src={avatarUrl(t.name)} alt={t.name} style={{ width: 56, height: 56, borderRadius: 999 }} />
          <div style={{ textAlign: 'left' }}><div style={{ fontWeight: 600 }}>{t.name}</div><div style={{ color: d.muted, fontSize: 14 }}>{t.role}{t.location ? ` · ${t.location}` : ''}</div></div>
        </div></Reveal>
      </section>
    );
  }
  if (section.variant === 'marquee') {
    return (
      <section id={section.id} style={{ padding: '80px 0', overflow: 'hidden' }}>
        {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(28px, 4vw, 48px)', textAlign: 'center', margin: '0 0 40px', letterSpacing: '-0.03em' }}>{c.heading}</h2></Reveal>}
        <div style={{ display: 'flex', gap: 20, animation: 'vw-marquee 40s linear infinite' }}>
          {[...items, ...items].map((t, i) => (
            <div key={i} className="vw-card" style={{ minWidth: 360, padding: 28, borderRadius: 16, background: d.surface, border: `1px solid ${d.muted}22` }}>
              <p style={{ fontSize: 15, lineHeight: 1.6, margin: 0 }}>“{t.quote}”</p>
              <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={avatarUrl(t.name)} alt="" style={{ width: 40, height: 40, borderRadius: 999 }} />
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{t.name}</div><div style={{ color: d.muted, fontSize: 12 }}>{t.role}</div></div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1280, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', textAlign: 'center', margin: '0 0 48px', letterSpacing: '-0.03em' }}>{c.heading}</h2></Reveal>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {items.map((t, i) => (
          <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*100}>
            <div className="vw-card" style={{ padding: 28, borderRadius: 16, background: d.surface, border: `1px solid ${d.muted}22`, height: '100%' }}>
              <Icon name="Star" size={18} color={d.accent} style={{ marginBottom: 12 }} />
              <p style={{ fontSize: 15, lineHeight: 1.6, margin: 0 }}>“{t.quote}”</p>
              <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={avatarUrl(t.name)} alt="" style={{ width: 40, height: 40, borderRadius: 999 }} />
                <div><div style={{ fontWeight: 600, fontSize: 14 }}>{t.name}</div><div style={{ color: d.muted, fontSize: 12 }}>{t.role}{t.location ? ` · ${t.location}` : ''}</div></div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Stats({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  if (section.variant === 'big-numbers') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, 1fr)`, gap: 24 }}>
          {items.map((s, i) => (
            <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*100}>
              <div>
                <div style={{ fontFamily: d.headingFont, fontSize: 'clamp(48px, 6vw, 84px)', fontWeight: 700, letterSpacing: '-0.04em', background: `linear-gradient(180deg, ${d.fg}, ${d.primary})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{s.value}</div>
                <div style={{ color: d.muted, marginTop: 8, fontSize: 15 }}>{s.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section id={section.id} style={{ padding: '40px 32px' }}>
      <Reveal animation={pickAnim(section, 'fade-up')}><div className="vw-card" style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 32px', borderRadius: 20, background: d.surface, border: `1px solid ${d.muted}22`, display: 'grid', gridTemplateColumns: `repeat(${items.length || 1}, 1fr)`, gap: 24 }}>
        {items.map((s, i) => (
          <div key={i} style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: d.headingFont, fontSize: 32, fontWeight: 700, color: d.accent }}>{s.value}</div>
            <div style={{ color: d.muted, fontSize: 13, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div></Reveal>
    </section>
  );
}

function Process({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  const isV = section.variant === 'steps-vertical';
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ marginBottom: 48, maxWidth: 720 }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 12 }}>{c.sub}</p>}</div></Reveal>}
      <div style={{ display: 'grid', gridTemplateColumns: isV ? '1fr' : `repeat(${Math.min(items.length, 4)}, 1fr)`, gap: isV ? 24 : 20 }}>
        {items.map((s, i) => (
          <Reveal key={i} animation={isV ? 'slide-left' : 'fade-up'} delay={i*120}>
            <div className="vw-card" style={{ padding: 28, borderRadius: 16, background: d.surface, border: `1px solid ${d.muted}22`, position: 'relative', height: '100%' }}>
              <div style={{ fontFamily: d.headingFont, fontSize: 48, fontWeight: 700, color: d.primary, opacity: 0.4, lineHeight: 1 }}>{s.step || String(i+1).padStart(2,'0')}</div>
              <h3 style={{ fontFamily: d.headingFont, fontSize: 20, fontWeight: 600, marginTop: 12 }}>{s.title}</h3>
              <p style={{ color: d.muted, marginTop: 8, lineHeight: 1.6, fontSize: 14 }}>{s.description}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Pricing({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 56px' }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 56px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16 }}>{c.sub}</p>}</div></Reveal>}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: 20 }}>
        {items.map((p, i) => (
          <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*150}>
            <div className="vw-card" style={{ padding: 36, borderRadius: 20, background: p.highlighted ? `linear-gradient(180deg, ${d.primary}22, ${d.surface})` : d.surface, border: `1px solid ${p.highlighted ? d.primary : d.muted + '22'}`, position: 'relative', height: '100%' }}>
              {p.highlighted && <div style={{ position: 'absolute', top: -12, right: 20, padding: '4px 12px', background: d.accent, color: d.bg, borderRadius: 999, fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Most Popular</div>}
              <div style={{ fontFamily: d.headingFont, fontSize: 22, fontWeight: 600 }}>{p.name}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 16 }}><span style={{ fontFamily: d.headingFont, fontSize: 48, fontWeight: 700, letterSpacing: '-0.03em' }}>{p.price}</span>{p.period && <span style={{ color: d.muted, fontSize: 14 }}>/{p.period}</span>}</div>
              <ul style={{ listStyle: 'none', padding: 0, margin: '28px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {(p.features || []).map((f, j) => <li key={j} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14 }}><Icon name="Check" size={18} color={d.accent} style={{ flexShrink: 0, marginTop: 1 }} /><span>{f}</span></li>)}
              </ul>
              {p.cta && <a href={p.cta.href} className="vw-cta" style={{ display: 'block', padding: '14px 20px', borderRadius: d.radius, background: p.highlighted ? d.fg : 'transparent', color: p.highlighted ? d.bg : d.fg, border: p.highlighted ? 'none' : `1px solid ${d.muted}55`, textAlign: 'center', fontWeight: 600, textDecoration: 'none' }}>{p.cta.label}</a>}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Faq({ section, d }) {
  const c = section.content || {};
  const items = c.items || [];
  if (section.variant === 'two-column') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 60 }}>
          {c.heading && <Reveal animation={pickAnim(section, 'slide-left')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4vw, 48px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2></Reveal>}
          <Reveal animation={pickAnim(section, 'slide-right')}><div>{items.map((it, i) => <details key={i} style={{ borderTop: `1px solid ${d.muted}33`, padding: '20px 0' }}><summary style={{ cursor: 'pointer', listStyle: 'none', fontSize: 17, fontWeight: 500 }}>{it.q}</summary><p style={{ color: d.muted, marginTop: 12, lineHeight: 1.7 }}>{it.a}</p></details>)}</div></Reveal>
        </div>
      </section>
    );
  }
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 800, margin: '0 auto' }}>
      {c.heading && <Reveal animation={pickAnim(section, 'fade-up')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4vw, 48px)', textAlign: 'center', margin: '0 0 40px', letterSpacing: '-0.03em' }}>{c.heading}</h2></Reveal>}
      {items.map((it, i) => (
        <Reveal key={i} animation={pickAnim(section, 'fade-up')} delay={i*60}>
          <details style={{ borderTop: `1px solid ${d.muted}33`, padding: '20px 0' }}>
            <summary style={{ cursor: 'pointer', listStyle: 'none', fontSize: 17, fontWeight: 500, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{it.q} <Icon name="Plus" size={18} color={d.muted} /></summary>
            <p style={{ color: d.muted, marginTop: 12, lineHeight: 1.7 }}>{it.a}</p>
          </details>
        </Reveal>
      ))}
    </section>
  );
}

function Cta({ section, d }) {
  const c = section.content || {};
  const v = section.variant;
  if (v === 'banner') {
    return (
      <section id={section.id} style={{ padding: '40px 32px' }}>
        <Reveal animation={pickAnim(section, 'scale')}><div className="vw-card" style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 40px', borderRadius: 20, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 280 }}><h2 style={{ fontFamily: d.headingFont, fontSize: 28, fontWeight: 700, margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ marginTop: 6, opacity: 0.85 }}>{c.sub}</p>}</div>
          {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '14px 24px', borderRadius: d.radius, background: d.bg, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.primaryCta.label}</a>}
        </div></Reveal>
      </section>
    );
  }
  if (v === 'split-card') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, borderRadius: 24, overflow: 'hidden', border: `1px solid ${d.muted}22` }}>
          <Reveal animation={pickAnim(section, 'slide-left')}><div style={{ padding: 48, background: d.surface, height: '100%' }}>
            <h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(28px, 3.5vw, 42px)', letterSpacing: '-0.02em', margin: 0 }}>{c.heading}</h2>
            <p style={{ color: d.muted, fontSize: 17, marginTop: 16, lineHeight: 1.6 }}>{c.sub}</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
              {c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '14px 22px', borderRadius: d.radius, background: d.fg, color: d.bg, fontWeight: 600, textDecoration: 'none' }}>{c.primaryCta.label}</a>}
              {c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '14px 22px', borderRadius: d.radius, border: `1px solid ${d.muted}55`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}
            </div>
          </div></Reveal>
          <Reveal animation={pickAnim(section, 'slide-right')}><div style={{ background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, minHeight: 280, height: '100%' }}>{c.image_query && <img src={imageUrl(c.image_query, 800, 600, section.id)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', mixBlendMode: 'overlay' }} />}</div></Reveal>
        </div>
      </section>
    );
  }
  return (
    <section id={section.id} style={{ padding: '100px 32px', textAlign: 'center', background: `radial-gradient(800px 400px at 50% 50%, ${d.primary}55, transparent 70%)` }}>
      <Reveal animation={pickAnim(section, 'fade-up')}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(36px, 5vw, 64px)', letterSpacing: '-0.03em', margin: 0, maxWidth: 800, marginInline: 'auto' }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, fontSize: 18, marginTop: 16, maxWidth: 560, marginInline: 'auto' }}>{c.sub}</p>}<div style={{ display: 'flex', gap: 12, marginTop: 32, justifyContent: 'center', flexWrap: 'wrap' }}>{c.primaryCta && <a href={c.primaryCta.href} className="vw-cta" style={{ padding: '16px 28px', borderRadius: d.radius, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, fontWeight: 700, textDecoration: 'none', boxShadow: `0 20px 50px -10px ${d.primary}80` }}>{c.primaryCta.label}</a>}{c.secondaryCta && <a href={c.secondaryCta.href} className="vw-cta-ghost" style={{ padding: '16px 28px', borderRadius: d.radius, border: `1px solid ${d.muted}55`, color: d.fg, fontWeight: 600, textDecoration: 'none' }}>{c.secondaryCta.label}</a>}</div></Reveal>
    </section>
  );
}

function Contact({ section, d }) {
  const c = section.content || {};
  const fields = c.fields || [{name:'name',label:'Name',type:'text'},{name:'email',label:'Email',type:'email'},{name:'message',label:'Message',type:'textarea'}];
  const form = (
    <form onSubmit={(e)=>{e.preventDefault(); alert('Demo form — connect to your backend to capture leads.');}} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {fields.map((f, i) => f.type === 'textarea' ? (
        <textarea key={i} placeholder={f.label} rows={5} className="vw-input" style={{ padding: 14, borderRadius: d.radius, background: d.surface, border: `1px solid ${d.muted}33`, color: d.fg, fontFamily: d.bodyFont, fontSize: 15, resize: 'vertical' }} />
      ) : (
        <input key={i} type={f.type || 'text'} placeholder={f.label} className="vw-input" style={{ padding: 14, borderRadius: d.radius, background: d.surface, border: `1px solid ${d.muted}33`, color: d.fg, fontFamily: d.bodyFont, fontSize: 15 }} />
      ))}
      <button type="submit" className="vw-cta" style={{ padding: '14px 22px', borderRadius: d.radius, background: `linear-gradient(135deg, ${d.primary}, ${d.accent})`, color: d.bg, fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: 15, marginTop: 4 }}>Send Message</button>
    </form>
  );
  if (section.variant === 'centered-form') {
    return (
      <section id={section.id} style={{ padding: '80px 32px', maxWidth: 640, margin: '0 auto' }}>
        <Reveal animation={pickAnim(section, 'fade-up')}><div style={{ textAlign: 'center', marginBottom: 32 }}><h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 48px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>{c.sub && <p style={{ color: d.muted, marginTop: 12 }}>{c.sub}</p>}</div>{form}</Reveal>
      </section>
    );
  }
  return (
    <section id={section.id} style={{ padding: '80px 32px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 60 }}>
        <Reveal animation={pickAnim(section, 'slide-left')}><div>
          <h2 style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 'clamp(32px, 4.5vw, 48px)', letterSpacing: '-0.03em', margin: 0 }}>{c.heading}</h2>
          {c.sub && <p style={{ color: d.muted, marginTop: 16, lineHeight: 1.6 }}>{c.sub}</p>}
          <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {c.email && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name="Mail" size={18} color={d.accent} /><span style={{ color: d.muted }}>{c.email}</span></div>}
            {c.phone && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name="Phone" size={18} color={d.accent} /><span style={{ color: d.muted }}>{c.phone}</span></div>}
            {c.address && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name="MapPin" size={18} color={d.accent} /><span style={{ color: d.muted }}>{c.address}</span></div>}
            {c.hours && <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Icon name="Clock" size={18} color={d.accent} /><span style={{ color: d.muted }}>{c.hours}</span></div>}
          </div>
        </div></Reveal>
        <Reveal animation={pickAnim(section, 'slide-right')}>{form}</Reveal>
      </div>
    </section>
  );
}

function Footer({ section, d }) {
  const c = section.content || {};
  if (section.variant === 'minimal-dark') {
    return (
      <footer id={section.id} style={{ padding: '40px 32px', borderTop: `1px solid ${d.muted}22`, marginTop: 80 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ color: d.muted, fontSize: 14 }}>{c.copyright || `© ${new Date().getFullYear()} ${c.tagline || ''}`}</div>
          <div style={{ display: 'flex', gap: 18 }}>{(c.social || []).map((s, i) => <a key={i} href={s.href} style={{ color: d.muted, fontSize: 13, textDecoration: 'none' }}>{s.name}</a>)}</div>
        </div>
      </footer>
    );
  }
  return (
    <footer id={section.id} style={{ padding: '60px 32px 32px', borderTop: `1px solid ${d.muted}22`, marginTop: 80 }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: `2fr repeat(${(c.columns||[]).length || 1}, 1fr)`, gap: 40 }}>
        <div>
          <div style={{ fontFamily: d.headingFont, fontWeight: 700, fontSize: 20 }}>{c.tagline || ''}</div>
          {(c.social || []).length > 0 && <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>{(c.social || []).map((s, i) => <a key={i} href={s.href} style={{ color: d.muted, fontSize: 13 }}>{s.name}</a>)}</div>}
        </div>
        {(c.columns || []).map((col, i) => (
          <div key={i}>
            <div style={{ fontWeight: 600, fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: d.muted }}>{col.title}</div>
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(col.links || []).map((l, j) => <a key={j} href={l.href} style={{ color: d.fg, fontSize: 14, textDecoration: 'none', opacity: 0.85 }}>{l.label}</a>)}
            </div>
          </div>
        ))}
      </div>
      <div style={{ maxWidth: 1280, margin: '40px auto 0', paddingTop: 24, borderTop: `1px solid ${d.muted}22`, color: d.muted, fontSize: 13 }}>{c.copyright}</div>
    </footer>
  );
}

const RENDERERS = { navbar: Navbar, hero: Hero, features: Features, services: Services, gallery: Gallery, testimonials: Testimonials, stats: Stats, process: Process, pricing: Pricing, faq: Faq, cta: Cta, contact: Contact, footer: Footer };

export default function SiteRenderer({ site, device = 'desktop' }) {
  if (!site || !site.sections) return null;
  const d = useDesign(site);
  const widths = { desktop: '100%', tablet: 820, mobile: 390 };
  const w = widths[device] || '100%';
  return (
    <div className="site-frame vw-site" style={{ width: w, margin: '0 auto', background: d.bg, color: d.fg, fontFamily: d.bodyFont, minHeight: '100%', borderRadius: device !== 'desktop' ? 24 : 0, overflow: 'hidden', boxShadow: device !== 'desktop' ? '0 60px 120px -20px rgba(0,0,0,0.5)' : 'none', border: device !== 'desktop' ? '8px solid #18181b' : 'none' }}>
      {site.sections.map((s) => {
        const R = RENDERERS[s.type];
        if (!R) return null;
        return <R key={s.id} section={s} d={d} />;
      })}
    </div>
  );
}
