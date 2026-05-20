'use client';
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Loader2, Sparkles, Monitor, Tablet, Smartphone, Wand2, RotateCcw, ArrowRight, X, Check, Volume2, Zap, Palette, Type, Layout, Code, Globe, AlertCircle } from 'lucide-react';
import SiteRenderer from '@/components/SiteRenderer';

const EXAMPLES = [
  "I run a luxury mobile car detailing business in Miami. Black and gold cinematic feel with a hero video background, booking, testimonials and before-after galleries. As I scroll, cards should slide in from the left.",
  "We're a boutique sourdough bakery in Brooklyn. Warm earthy magazine style. Show our process, menu, and a location map. Headings should reveal letter by letter. Navigation should fade as I scroll.",
  "Indie game studio launching Meadowbrook, a cozy farming game. Playful, colorful, animated. Cards slide in from the right. Use mint green and cream.",
  "Vintage jewelry shop in Paris. Editorial, romantic, soft serif. Slow zoom gallery. Hero with cinematic video background. Use deep burgundy and gold.",
  "Modern dental clinic in Austin. Clean, trustworthy, navy and white. Team, services, online booking. Nav hides on scroll down.",
];

const GEN_STAGES = [
  'Listening to your story…',
  'Understanding intent & audience…',
  'Designing brand identity…',
  'Composing palette & typography…',
  'Writing original copy…',
  'Choosing layout variants & animations…',
  'Sourcing cinematic visuals…',
  'Building responsive sections…',
  'Wiring scroll & hover effects…',
  'Polishing the experience…',
];

export default function Home() {
  const [supported, setSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const recogRef = useRef(null);

  const [phase, setPhase] = useState('idle');
  const [stageIdx, setStageIdx] = useState(0);
  const [site, setSite] = useState(null);
  const [error, setError] = useState(null);

  const [device, setDevice] = useState('desktop');
  const [refineOpen, setRefineOpen] = useState(false);
  const [refineCmd, setRefineCmd] = useState('');
  const [refineInterim, setRefineInterim] = useState('');
  const [refining, setRefining] = useState(false);
  const refineRecogRef = useRef(null);
  const [refineRecording, setRefineRecording] = useState(false);

  // Setup speech recognition once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    const r = new SR();
    r.continuous = true; r.interimResults = true; r.lang = 'en-US';
    r.onresult = (e) => {
      let f = '', i = '';
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const t = e.results[k][0].transcript;
        if (e.results[k].isFinal) f += t + ' '; else i += t;
      }
      if (f) setTranscript((p) => (p + ' ' + f).trim());
      setInterim(i);
    };
    r.onerror = (e) => {
      console.warn('Speech error', e.error);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setError('Microphone permission was blocked. Click the 🔒 in your browser address bar → Site Settings → Microphone → Allow, then reload.');
      } else if (e.error === 'no-speech') {
        // ignore silently
      } else {
        setError('Voice error: ' + e.error + '. You can still type below.');
      }
      setRecording(false);
    };
    r.onend = () => { setRecording(false); setInterim(''); };
    recogRef.current = r;

    const r2 = new SR();
    r2.continuous = false; r2.interimResults = true; r2.lang = 'en-US';
    r2.onresult = (e) => {
      let f = '', i = '';
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const t = e.results[k][0].transcript;
        if (e.results[k].isFinal) f += t + ' '; else i += t;
      }
      if (f) setRefineCmd((p) => (p + ' ' + f).trim());
      setRefineInterim(i);
    };
    r2.onerror = (e) => {
      if (e.error === 'not-allowed') setError('Microphone permission blocked. Allow it in your browser settings.');
      setRefineRecording(false);
    };
    r2.onend = () => { setRefineRecording(false); setRefineInterim(''); };
    refineRecogRef.current = r2;
  }, []);

  async function requestMicPermission() {
    try {
      if (!navigator?.mediaDevices?.getUserMedia) return true; // Safari may not need
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      return true;
    } catch (e) {
      console.warn('Mic permission denied', e);
      setError('Microphone access denied. Please allow microphone in your browser and try again. You can still type your description below.');
      return false;
    }
  }

  async function toggleRecord() {
    if (!supported) { setError('Voice not supported in this browser. Use Chrome, Edge or Safari, or type your description below.'); return; }
    if (recording) {
      try { recogRef.current?.stop(); } catch {}
      setRecording(false);
      return;
    }
    const ok = await requestMicPermission(); if (!ok) return;
    setTranscript(''); setInterim(''); setError(null);
    try {
      recogRef.current?.start();
      setRecording(true);
      setPhase('recording');
    } catch (e) {
      console.warn(e);
      setError('Could not start mic. ' + (e.message || ''));
    }
  }

  async function toggleRefineRecord() {
    if (!supported) return;
    if (refineRecording) { try { refineRecogRef.current?.stop(); } catch {} setRefineRecording(false); return; }
    const ok = await requestMicPermission(); if (!ok) return;
    setRefineCmd(''); setRefineInterim(''); setError(null);
    try { refineRecogRef.current?.start(); setRefineRecording(true); } catch (e) { setError('Could not start mic.'); }
  }

  async function handleGenerate(useText) {
    const prompt = (useText || transcript || interim).trim();
    if (!prompt || prompt.length < 10) { setError('Please describe your business in at least a sentence.'); return; }
    setError(null); setPhase('generating'); setStageIdx(0);
    if (recording) { try { recogRef.current?.stop(); } catch {} setRecording(false); }
    const ti = setInterval(() => setStageIdx((i) => Math.min(i + 1, GEN_STAGES.length - 1)), 1100);
    try {
      const res = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      clearInterval(ti);
      if (!res.ok) { const t = await res.text(); throw new Error(t || 'Generation failed'); }
      const data = await res.json();
      setSite(data.site);
      setPhase('preview');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch (e) {
      clearInterval(ti);
      setError(e.message || 'Something went wrong.');
      setPhase('idle');
    }
  }

  async function handleRefine() {
    const cmd = refineCmd.trim();
    if (!cmd || !site) return;
    setRefining(true);
    try {
      const res = await fetch('/api/refine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site, command: cmd }) });
      if (!res.ok) throw new Error('Refine failed');
      const data = await res.json();
      setSite(data.site);
      setRefineCmd('');
      setRefineOpen(false);
    } catch (e) { setError(e.message); } finally { setRefining(false); }
  }

  function resetAll() { setSite(null); setTranscript(''); setInterim(''); setPhase('idle'); setError(null); window.scrollTo({ top: 0, behavior: 'auto' }); }

  // =============== PREVIEW MODE ===============
  if (phase === 'preview' && site) {
    return (
      <div className="min-h-screen text-white" style={{ background: site.design?.palette?.bg || '#050507' }}>
        {/* Diagonal scrolling watermark overlay */}
        <div className="vw-watermark" aria-hidden />

        {/* Top Bar — sticky */}
        <div className="sticky top-0 z-50 glass border-b border-white/10">
          <div className="max-w-[1800px] mx-auto px-4 md:px-6 py-3 flex items-center gap-3 md:gap-4 flex-wrap">
            <button onClick={resetAll} className="flex items-center gap-2 text-sm text-white/80 hover:text-white transition">
              <Sparkles size={16} /> <span className="font-semibold tracking-tight">VoiceToWebsite</span>
            </button>
            <div className="h-5 w-px bg-white/10" />
            <div className="text-sm text-white/70 truncate max-w-[260px] md:max-w-[400px]">
              <span className="text-white/90 font-medium">{site.brand?.name || 'Untitled'}</span> <span className="text-white/40">· {site.brand?.industry}</span>
            </div>
            <div className="ml-auto flex items-center gap-1 bg-white/5 border border-white/10 rounded-full p-1">
              {[{ k: 'desktop', I: Monitor }, { k: 'tablet', I: Tablet }, { k: 'mobile', I: Smartphone }].map(({ k, I }) => (
                <button key={k} onClick={() => setDevice(k)} className={`p-2 rounded-full transition ${device === k ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}>
                  <I size={16} />
                </button>
              ))}
            </div>
            <button onClick={() => setRefineOpen(true)} className="flex items-center gap-2 px-3 md:px-4 py-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white text-xs md:text-sm font-semibold shadow-lg shadow-violet-500/30 hover:scale-[1.02] transition">
              <Wand2 size={15} /> <span className="hidden sm:inline">Refine by voice</span><span className="sm:hidden">Refine</span>
            </button>
            <button onClick={() => handleGenerate(site.prompt)} className="p-2 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition" title="Regenerate"><RotateCcw size={16} /></button>
          </div>
          <div className="max-w-[1800px] mx-auto px-4 md:px-6 pb-2 flex items-center gap-3 flex-wrap text-xs">
            <span className="text-white/40">Style</span>
            <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/80 capitalize">{site.design?.style}</span>
            <span className="text-white/40">Mood</span>
            <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/80">{site.brand?.mood}</span>
            <span className="text-white/40">Palette</span>
            <div className="flex items-center gap-1">
              {Object.entries(site.design?.palette || {}).slice(0, 5).map(([k, v]) => (
                <span key={k} title={`${k} ${v}`} className="w-5 h-5 rounded-full border border-white/20" style={{ background: v }} />
              ))}
            </div>
            <span className="text-white/40 ml-2">Fonts</span>
            <span className="text-white/80" style={{ fontFamily: site.design?.fonts?.heading }}>{site.design?.fonts?.heading}</span>
            <span className="text-white/40">+</span>
            <span className="text-white/80" style={{ fontFamily: site.design?.fonts?.body }}>{site.design?.fonts?.body}</span>
            <span className="ml-auto text-white/40">{site.sections?.length} sections · unique render</span>
          </div>
        </div>

        {/* Full-page scroll canvas — so window scroll drives nav behaviors */}
        <div className="pt-0">
          <SiteRenderer site={site} device={device} />
        </div>

        {/* Refine Modal */}
        <AnimatePresence>
          {refineOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="w-full max-w-xl bg-zinc-950 border border-white/10 rounded-2xl p-6 shadow-2xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2"><Wand2 size={18} className="text-fuchsia-400" /> Refine by voice or text</h3>
                  <button onClick={() => setRefineOpen(false)} className="text-white/50 hover:text-white"><X size={20} /></button>
                </div>
                <p className="text-sm text-white/60 mb-4">Examples: "Make headings slide in from the left", "Use forest green and cream", "Add a pricing section", "Nav should fade away on scroll", "Add a hero video background".</p>
                <div className="flex gap-2 mb-3">
                  <button onClick={toggleRefineRecord} className={`p-3 rounded-full transition flex-shrink-0 ${refineRecording ? 'bg-red-500 text-white mic-recording' : 'bg-white/10 hover:bg-white/20 text-white'}`} title="Hold to speak">
                    {refineRecording ? <MicOff size={18} /> : <Mic size={18} />}
                  </button>
                  <textarea value={refineCmd + (refineInterim ? ' ' + refineInterim : '')} onChange={(e) => setRefineCmd(e.target.value)} placeholder="Tell us what to change…" className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white resize-none focus:outline-none focus:ring-2 focus:ring-violet-500" rows={3} />
                </div>
                {error && <div className="text-rose-400 text-xs mb-2 flex items-start gap-1"><AlertCircle size={14} className="flex-shrink-0 mt-0.5" />{error}</div>}
                <button onClick={handleRefine} disabled={refining || !refineCmd.trim()} className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                  {refining ? <><Loader2 className="animate-spin" size={18} /> Refining…</> : <>Apply changes <ArrowRight size={16} /></>}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // =============== GENERATING MODE ===============
  if (phase === 'generating') {
    return (
      <div className="min-h-screen platform-bg flex items-center justify-center p-8 relative overflow-hidden">
        <div className="aurora" />
        <div className="relative z-10 max-w-2xl text-center">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 mb-8 shadow-2xl shadow-violet-500/50">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}>
              <Sparkles size={36} className="text-white" />
            </motion.div>
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">Composing your website…</h1>
          <p className="text-white/60 mb-12">A team of AI agents is designing your brand, copy, layout, animations, and visuals in real time.</p>
          <div className="space-y-2 text-left max-w-md mx-auto">
            {GEN_STAGES.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: i <= stageIdx ? 1 : 0.3, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 text-sm">
                {i < stageIdx ? <Check size={16} className="text-emerald-400 flex-shrink-0" /> : i === stageIdx ? <Loader2 size={16} className="text-violet-400 animate-spin flex-shrink-0" /> : <div className="w-4 h-4 rounded-full border border-white/20 flex-shrink-0" />}
                <span className={i === stageIdx ? 'shimmer-text font-medium' : 'text-white/60'}>{s}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =============== LANDING ===============
  return (
    <div className="min-h-screen platform-bg text-white relative overflow-hidden">
      <div className="aurora" />
      <div className="grid-bg absolute inset-0 opacity-40" />

      <header className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center"><Sparkles size={18} /></div>
          <span className="font-bold tracking-tight">VoiceToWebsite</span>
          <span className="text-xs text-white/50 ml-1">.com</span>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-sm text-white/70">
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#" className="hover:text-white">Pricing</a>
        </nav>
        <a href="#mic" className="text-sm px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 transition">Start Building</a>
      </header>

      <section className="relative z-10 max-w-5xl mx-auto px-6 pt-12 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/70 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Voice-native · Custom layouts · Free · No signup
        </div>
        <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter leading-[0.95]">
          Speak your business.<br /><span className="text-gradient">Launch your website.</span>
        </h1>
        <p className="mt-7 text-lg md:text-xl text-white/65 max-w-2xl mx-auto leading-relaxed">
          Describe what you do <strong>and how it should look</strong>. Tell the AI which colors, animations, and effects you want. Every site is uniquely composed — never a template.
        </p>

        <div id="mic" className="mt-14 flex flex-col items-center">
          <motion.button whileTap={{ scale: 0.95 }} onClick={toggleRecord}
            className={`relative w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center transition-all ${recording ? 'bg-gradient-to-br from-rose-500 to-red-600 mic-recording' : 'bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 mic-glow hover:scale-105'}`}>
            {recording ? <MicOff size={48} className="text-white" /> : <Mic size={48} className="text-white" />}
          </motion.button>
          <div className="mt-6 text-sm text-white/60 min-h-[20px]">
            {!supported ? '🎤 Voice not supported — use text below' : recording ? <span className="text-rose-300">Listening… tap to stop</span> : 'Tap and describe your business'}
          </div>
        </div>

        <AnimatePresence>
          {(transcript || interim || recording) && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 max-w-2xl mx-auto">
              <div className="glass rounded-2xl p-6 text-left">
                <div className="flex items-center gap-2 text-xs text-white/40 uppercase tracking-wider mb-2"><Volume2 size={12} /> Live transcript</div>
                <p className="text-lg leading-relaxed">
                  {transcript}<span className="text-white/50">{interim && ' ' + interim}</span>
                  {recording && <span className="inline-block w-2 h-5 bg-violet-400 ml-1 animate-pulse align-middle" />}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!recording && (
          <div className="mt-6 max-w-2xl mx-auto">
            <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="…or type it: 'I run a luxury car detailing biz in Miami. Black and gold with a hero video. Cards should slide in from the left as I scroll.'" rows={3} className="w-full glass rounded-2xl p-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
          </div>
        )}

        <div className="mt-6">
          <button onClick={() => handleGenerate()} disabled={(!transcript && !interim) || transcript.trim().length < 10}
            className="group inline-flex items-center gap-2 px-7 py-4 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white font-semibold shadow-2xl shadow-violet-500/40 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.03] transition-transform">
            <Wand2 size={18} /> Generate my website <ArrowRight size={18} className="group-hover:translate-x-1 transition" />
          </button>
        </div>

        {error && <div className="mt-4 max-w-xl mx-auto text-rose-400 text-sm flex items-start gap-2 justify-center"><AlertCircle size={16} className="flex-shrink-0 mt-0.5" /><span>{error}</span></div>}

        <div className="mt-12">
          <div className="text-xs uppercase tracking-widest text-white/40 mb-3">Try a detailed example</div>
          <div className="flex flex-wrap gap-2 justify-center max-w-3xl mx-auto">
            {EXAMPLES.map((ex, i) => (
              <button key={i} onClick={() => setTranscript(ex)} className="text-left text-xs md:text-sm px-3 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition max-w-md truncate">
                {ex.split('.')[0]}.
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="relative z-10 max-w-6xl mx-auto px-6 py-24 border-t border-white/5">
        <div className="text-center mb-16">
          <div className="text-xs uppercase tracking-widest text-violet-400 mb-3">How it works</div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight">From voice to live website in 30 seconds</h2>
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { I: Mic, t: 'Speak', d: 'Describe your business AND the look you want. Colors, animations, scroll effects, video — the AI infers it all.' },
            { I: Zap, t: 'Generate', d: 'Multi-agent AI designs your brand, writes copy, picks unique layouts, sources cinematic visuals.' },
            { I: Layout, t: 'Preview', d: 'See the live site with scroll-reveal, hover effects, animated nav, video underlayments.' },
            { I: Wand2, t: 'Refine', d: 'Keep talking. "Cards slide from the right", "Greener palette", "Add pricing" — it updates instantly.' },
          ].map(({ I, t, d }, i) => (
            <div key={i} className="glass rounded-2xl p-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center mb-4"><I size={20} /></div>
              <div className="text-xs text-white/40 mb-1">Step {i+1}</div>
              <h3 className="font-semibold text-lg">{t}</h3>
              <p className="text-sm text-white/60 mt-2 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="relative z-10 max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-14">
          <div className="text-xs uppercase tracking-widest text-fuchsia-400 mb-3">Magic under the hood</div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Every site is one of one</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { I: Palette, t: 'Custom palette per site', d: 'Tell us "forest green and cream" — that\'s what you get. No preset libraries.' },
            { I: Type, t: 'Unique font pairings', d: 'AI picks typography that matches your industry, tone & audience.' },
            { I: Layout, t: 'Variant-based layouts', d: 'Multiple structural variants per section. Combinations no template would create.' },
            { I: Sparkles, t: 'Voice-controlled animations', d: '"Cards slide from the left", "Headings reveal letter by letter", "Nav fades on scroll" — say it, get it.' },
            { I: Globe, t: 'Cinematic visuals', d: 'AI-generated images via Pollinations (free). Hero video underlayments where it fits.' },
            { I: Code, t: 'JSON-first engine', d: 'Sites are structured JSON rendered by a controlled React component engine — clean, editable, exportable.' },
          ].map(({ I, t, d }, i) => (
            <div key={i} className="glass rounded-2xl p-6">
              <I size={22} className="text-violet-400 mb-4" />
              <h3 className="font-semibold">{t}</h3>
              <p className="text-sm text-white/60 mt-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/5 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-white/50">
          <div>© {new Date().getFullYear()} VoiceToWebsite.com — Speak. Build. Launch.</div>
          <div className="flex gap-5">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Status</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
