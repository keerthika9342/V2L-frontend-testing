import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import roadBefore   from '../../assets/gallery/road-before.png'
import roadAfter    from '../../assets/gallery/road-after.png'
import parkBefore   from '../../assets/gallery/park-before.png'
import parkAfter    from '../../assets/gallery/park-after.png'
import streetBefore from '../../assets/gallery/street-before.png'
import streetAfter  from '../../assets/gallery/street-after.png'

const C = {
  primary:  '#2563eb',
  sky:      '#0ea5e9',
  skyLight: '#e0f2fe',
  accent:   '#6366f1',
  success:  '#22c55e',
  warn:     '#f59e0b',
  dark:     '#1e293b',
  text1:    '#334155',
  text2:    '#475569',
  text3:    '#64748b',
  text4:    '#94a3b8',
  border:   '#e2e8f0',
  bg:       '#f8fafc',
  bgCard:   '#ffffff',
  white:    '#ffffff',
};

const Icon = {
  ticket:      (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><path d="M13 5v2m0 4v2m0 4v2"/></svg>),
  radar:       (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12 2.1 8.6a10 10 0 1 0 3.3-3.3z"/><path d="m12 12-3-8.5a7 7 0 0 1 8.5 3z"/><circle cx="12" cy="12" r="2"/></svg>),
  star:        (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>),
  globe:       (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 1 0 20A14.5 14.5 0 0 1 12 2"/><path d="M2 12h20"/></svg>),
  link:        (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>),
  shield:      (<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>),
  eye:         (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>),
  zap:         (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>),
  users:       (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>),
  trendUp:     (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>),
  checkCircle: (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>),
  heart:       (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>),
  megaphone:   (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l19-9-9 19-2-8-8-2z"/></svg>),
  building:    (<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 12h6M9 15h4"/></svg>),
  phone:       (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.6 19.79 19.79 0 0 1 1.62 5.06 2 2 0 0 1 3.59 3h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 10.9a16 16 0 0 0 6 6l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 18.92z"/></svg>),
  mail:        (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>),
  trophy:      (<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3a2 2 0 0 1-2 4h-1M7 5H4a2 2 0 0 0 2 4h1"/></svg>),
};

function useFadeIn(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

function StatCounter({ target, suffix = '', label, color = C.primary }: { target: number; suffix?: string; label: string; color?: string }) {
  const [count, setCount] = useState(0);
  const { ref, visible } = useFadeIn(0.3);
  useEffect(() => {
    if (!visible) return;
    let n = 0; const step = target / 60;
    const id = setInterval(() => { n += step; if (n >= target) { setCount(target); clearInterval(id); } else setCount(Math.floor(n)); }, 16);
    return () => clearInterval(id);
  }, [visible, target]);
  return (
    <div ref={ref} style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 42, fontWeight: 900, color, lineHeight: 1, letterSpacing: '-0.02em' }}>{count.toLocaleString()}{suffix}</div>
      <div style={{ fontSize: 12, color: C.text3, marginTop: 6, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function SectionHeading({ tag, title, subtitle, align = 'center' }: { tag: string; title: string; subtitle?: string; align?: 'center' | 'left' }) {
  const { ref, visible } = useFadeIn(0.1);
  return (
    <div ref={ref} style={{ textAlign: align, marginBottom: 52, transition: 'opacity .6s, transform .6s', opacity: visible ? 1 : 0, transform: visible ? 'none' : 'translateY(16px)' }}>
      <span style={{ display: 'inline-block', background: C.skyLight, color: C.primary, fontSize: 11, fontWeight: 700, padding: '5px 16px', borderRadius: 20, marginBottom: 14, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{tag}</span>
      <h2 style={{ fontSize: 'clamp(24px,3.8vw,40px)', fontWeight: 800, color: C.dark, lineHeight: 1.2, letterSpacing: '-0.02em', margin: 0 }}>{title}</h2>
      {subtitle && <p style={{ fontSize: 16, color: C.text3, marginTop: 14, maxWidth: 560, margin: '14px auto 0', lineHeight: 1.7 }}>{subtitle}</p>}
    </div>
  );
}

function FeatureCard({ icon, title, desc, delay = 0, accent = C.primary }: { icon: React.ReactNode; title: string; desc: string; delay?: number; accent?: string }) {
  const { ref, visible } = useFadeIn(0.1);
  const [h, setH] = useState(false);
  return (
    <div ref={ref} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)} style={{ background: C.bgCard, borderRadius: 18, padding: '30px 26px', border: `1.5px solid ${h ? accent : C.border}`, boxShadow: h ? `0 12px 40px ${accent}18` : '0 2px 12px rgba(0,0,0,0.04)', transition: `opacity .6s ${delay}ms, transform .6s ${delay}ms, border-color .2s, box-shadow .2s`, opacity: visible ? 1 : 0, transform: visible ? (h ? 'translateY(-4px)' : 'none') : 'translateY(20px)' }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: `${accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent, marginBottom: 18 }}>{icon}</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: C.dark, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 14, color: C.text3, lineHeight: 1.7 }}>{desc}</div>
    </div>
  );
}

/* ── GALLERY ── */
const GALLERY_ITEMS = [
  { label: 'Road Repair',     location: 'Anna Nagar, Chennai', before: roadBefore,   after: roadAfter   },
  { label: 'Park Cleanup',    location: 'T Nagar, Chennai',    before: parkBefore,   after: parkAfter   },
  { label: 'Street Lighting', location: 'Velachery, Chennai',  before: streetBefore, after: streetAfter },
];

function BeforeAfterSlider({ before, after }: { before: string; after: string }) {
  const [pos, setPos]         = useState(50);
  const [active, setActive]   = useState(false);   // true = compare mode (blue handle)
  const ref      = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const calcPos = (clientX: number) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };

  /* ── mouse ── */
  const onMouseDownHandle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActive(true);
    dragging.current = true;
  };
  const onMouseMoveContainer = (e: React.MouseEvent) => {
    if (dragging.current) calcPos(e.clientX);
  };
  const stopDrag = () => { dragging.current = false; };

  /* ── touch ── */
  const onTouchStartHandle = (e: React.TouchEvent) => {
    e.stopPropagation();
    setActive(true);
    dragging.current = true;
  };
  const onTouchMoveContainer = (e: React.TouchEvent) => {
    if (dragging.current) calcPos(e.touches[0].clientX);
  };
  const onTouchEnd = () => { dragging.current = false; };

  /* click anywhere on the image (not the handle) toggles active off */
  const onContainerClick = () => { if (!dragging.current) setActive(false); };

  const handleColor  = active ? C.primary : '#ffffff';
  const dividerColor = active ? C.primary : '#ffffff';
  const ringColor    = active ? `0 0 0 3px ${C.primary}, 0 2px 16px rgba(37,99,235,0.45)` : '0 2px 12px rgba(0,0,0,0.25)';

  /* keep drag working even if pointer leaves the container */
  useEffect(() => {
    const up   = () => { dragging.current = false; };
    const move = (e: MouseEvent)  => { if (dragging.current) calcPos(e.clientX); };
    const tmov = (e: TouchEvent)  => { if (dragging.current) calcPos(e.touches[0].clientX); };
    window.addEventListener('mouseup',   up);
    window.addEventListener('mousemove', move);
    window.addEventListener('touchend',  up);
    window.addEventListener('touchmove', tmov, { passive: true });
    return () => {
      window.removeEventListener('mouseup',   up);
      window.removeEventListener('mousemove', move);
      window.removeEventListener('touchend',  up);
      window.removeEventListener('touchmove', tmov);
    };
  }, []);

  return (
    <div
      ref={ref}
      onClick={onContainerClick}
      onMouseMove={onMouseMoveContainer}
      onMouseUp={stopDrag}
      onTouchMove={onTouchMoveContainer}
      onTouchEnd={onTouchEnd}
      style={{ position: 'relative', width: '100%', aspectRatio: '16/9', borderRadius: 12, overflow: 'hidden', userSelect: 'none', cursor: active ? 'col-resize' : 'default' }}
    >
      {/* AFTER image — full background */}
      <img src={after}  alt="after"  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />

      {/* BEFORE image — clipped left portion */}
      <div style={{ position: 'absolute', inset: 0, width: `${pos}%`, overflow: 'hidden' }}>
        <img src={before} alt="before" style={{ position: 'absolute', inset: 0, width: ref.current?.offsetWidth ?? '100%', height: '100%', objectFit: 'cover', maxWidth: 'none' }} />
      </div>

      {/* Divider line */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${pos}%`, transform: 'translateX(-50%)', width: active ? 3 : 2, background: dividerColor, pointerEvents: 'none', transition: 'background .2s, width .15s' }} />

      {/* Handle — the only draggable trigger */}
      <div
        onMouseDown={onMouseDownHandle}
        onTouchStart={onTouchStartHandle}
        style={{
          position: 'absolute', top: '50%', left: `${pos}%`,
          transform: 'translate(-50%, -50%)',
          width: 44, height: 44, borderRadius: '50%',
          background: handleColor,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: ringColor,
          color: active ? '#ffffff' : C.primary,
          fontWeight: 800, fontSize: 15,
          cursor: 'col-resize',
          transition: 'background .2s, color .2s, box-shadow .2s',
          zIndex: 10,
          touchAction: 'none',
        }}
      >
        ⇔
      </div>

      {/* Labels */}
      <div style={{ position: 'absolute', top: 10, left: 12, background: 'rgba(15,23,42,0.72)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 16, pointerEvents: 'none' }}>BEFORE</div>
      <div style={{ position: 'absolute', top: 10, right: 12, background: 'rgba(14,165,233,0.85)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 16, pointerEvents: 'none' }}>AFTER</div>

      {/* Hint — shown only when not yet active */}
      {!active && (
        <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', background: 'rgba(15,23,42,0.65)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '4px 14px', borderRadius: 20, pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          Tap ⇔ to compare
        </div>
      )}
    </div>
  );
}

function GalleryCard({ item, delay, onClick }: { item: typeof GALLERY_ITEMS[0]; delay: number; onClick: () => void }) {
  const { ref, visible } = useFadeIn(0.05);
  const [h, setH] = useState(false);
  return (
    <div ref={ref} onClick={onClick} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)} style={{ borderRadius: 18, overflow: 'hidden', cursor: 'pointer', background: C.bgCard, border: `1.5px solid ${h ? C.sky : C.border}`, boxShadow: h ? '0 16px 48px rgba(14,165,233,0.22)' : '0 2px 14px rgba(0,0,0,0.07)', transform: h ? 'translateY(-6px)' : 'none', transition: `opacity .5s ${delay}ms, transform .3s, box-shadow .3s, border-color .2s`, opacity: visible ? 1 : 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          <img src={item.before} alt="before" style={{ width: '100%', height: 200, objectFit: 'cover', display: 'block', transition: 'transform .4s', transform: h ? 'scale(1.06)' : 'scale(1)', filter: 'grayscale(25%)' }} />
          <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(15,23,42,0.72)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '3px 9px', borderRadius: 12, letterSpacing: '0.06em' }}>BEFORE</div>
        </div>
        <div style={{ position: 'relative', overflow: 'hidden', borderLeft: '2px solid #fff' }}>
          <img src={item.after} alt="after" style={{ width: '100%', height: 200, objectFit: 'cover', display: 'block', transition: 'transform .4s', transform: h ? 'scale(1.06)' : 'scale(1)' }} />
          <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(14,165,233,0.88)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '3px 9px', borderRadius: 12, letterSpacing: '0.06em' }}>AFTER</div>
        </div>
      </div>
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `1px solid ${C.border}` }}>
        <div><div style={{ fontSize: 13, fontWeight: 700, color: C.dark }}>{item.label}</div><div style={{ fontSize: 11, color: C.text4, marginTop: 2 }}>{item.location}</div></div>
        <div style={{ fontSize: 11, fontWeight: 600, color: C.primary, background: C.skyLight, padding: '3px 10px', borderRadius: 14, opacity: h ? 1 : 0.6, transition: 'opacity .2s' }}>Compare ⤢</div>
      </div>
    </div>
  );
}

function BeforeAfterGallery() {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  useEffect(() => { const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') setActiveIdx(null); }; window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn); }, []);
  useEffect(() => { document.body.style.overflow = activeIdx !== null ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [activeIdx]);
  return (
    <>
      <div className="landing-gallery-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 22 }}>
        {GALLERY_ITEMS.map((item, i) => <GalleryCard key={i} item={item} delay={i * 80} onClick={() => setActiveIdx(i)} />)}
      </div>
      {activeIdx !== null && (
        <div onClick={() => setActiveIdx(null)} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.88)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="landing-gallery-modal" onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: 22, width: '100%', maxWidth: 860, overflow: 'hidden', boxShadow: '0 40px 100px rgba(0,0,0,0.45)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: `1px solid ${C.border}` }}>
              <div><div style={{ fontWeight: 800, fontSize: 16, color: C.dark }}>{GALLERY_ITEMS[activeIdx].label}</div><div style={{ fontSize: 12, color: C.text4, marginTop: 2 }}>{GALLERY_ITEMS[activeIdx].location}</div></div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button onClick={() => setActiveIdx((activeIdx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, width: 34, height: 34, cursor: 'pointer', color: C.text2, fontSize: 18 }}>‹</button>
                <span style={{ fontSize: 13, color: C.text4 }}>{activeIdx + 1}/{GALLERY_ITEMS.length}</span>
                <button onClick={() => setActiveIdx((activeIdx + 1) % GALLERY_ITEMS.length)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, width: 34, height: 34, cursor: 'pointer', color: C.text2, fontSize: 18 }}>›</button>
                <button onClick={() => setActiveIdx(null)} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, width: 34, height: 34, cursor: 'pointer', color: C.text2, fontSize: 20, marginLeft: 4 }}>×</button>
              </div>
            </div>
            <div style={{ padding: 24 }}>
              <BeforeAfterSlider key={activeIdx} before={GALLERY_ITEMS[activeIdx].before} after={GALLERY_ITEMS[activeIdx].after} />
              <p style={{ textAlign: 'center', fontSize: 12, color: C.text4, marginTop: 14, marginBottom: 0 }}>Tap ⇔ handle then drag to compare · Esc or click outside to close</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── CONNECTION TREE ── */
function ConnectionTree() {
  const { ref, visible } = useFadeIn(0.08);
  const W = 1000, H = 560;
  const LEVEL_COLOR  = ['#7c3aed','#2563eb','#2563eb','#0ea5e9','#0ea5e9','#0ea5e9'];
  const LEVEL_RADIUS = [36,28,24,20,17,14];
  const ROWS = [50,145,235,330,415,505];
  type N = { id: string; lv: number; x: number; y: number; pid?: string };
  const ns: N[] = [];
  const add = (id: string, lv: number, x: number, pid?: string) => ns.push({ id, lv, x, y: ROWS[lv], pid });
  add('A',0,500); add('B',1,270,'A'); add('C',1,730,'A');
  add('D',2,160,'B'); add('E',2,340,'B'); add('F',2,620,'C'); add('G',2,840,'C');
  add('H',3,100,'D'); add('I',3,210,'D'); add('J',3,290,'E'); add('K',3,390,'E');
  add('L',3,560,'F'); add('M',3,660,'F'); add('N',3,760,'G'); add('O',3,890,'G');
  [['H',90],['I',200],['J',285],['K',395],['L',555],['M',665],['N',755],['O',895]].forEach(([pid,x]) => { add(`p4_${pid}`,4,x as number,pid as string); });
  ns.filter(n => n.lv===4).forEach(p => { add(`p5_${p.id}`,5,p.x,p.id); });
  type E = { x1:number;y1:number;x2:number;y2:number;lv:number };
  const edges: E[] = [];
  ns.forEach(n => { if (!n.pid) return; const p = ns.find(m => m.id===n.pid)!; if (p) edges.push({x1:p.x,y1:p.y,x2:n.x,y2:n.y,lv:n.lv}); });
  const edgeColor = (lv:number) => lv<=1?'#7c3aed55':lv<=3?'#2563eb44':'#0ea5e933';
  const HumanNode = ({n}:{n:N}) => {
    const r=LEVEL_RADIUS[n.lv],col=LEVEL_COLOR[n.lv];
    const hR=r*0.37,hy=n.y-r*0.42,bY0=hy+hR+r*0.06,bY1=n.y+r*0.78,sw=r*0.52;
    return (<g style={{filter:`drop-shadow(0 2px 6px ${col}44)`}}><circle cx={n.x} cy={n.y} r={r+3} fill={`${col}15`}/><circle cx={n.x} cy={n.y} r={r} fill={`${col}20`} stroke={col} strokeWidth="1.5"/><circle cx={n.x} cy={hy} r={hR} fill={col}/><path d={`M ${n.x-sw} ${bY1} C ${n.x-sw} ${bY0} ${n.x} ${bY0} ${n.x} ${bY0} C ${n.x} ${bY0} ${n.x+sw} ${bY0} ${n.x+sw} ${bY1} Z`} fill={col}/>{n.lv===0&&(<g transform={`translate(${n.x+r*0.62},${n.y-r*0.72})`}><circle r={10} fill="#f59e0b" stroke="#fff" strokeWidth="1.5"/><text textAnchor="middle" dominantBaseline="central" fontSize="10" fill="#fff">♛</text></g>)}</g>);
  };
  return (
    <div ref={ref} style={{ transition:'opacity .8s, transform .8s', opacity:visible?1:0, transform:visible?'none':'translateY(28px)', overflowX:'auto', background:'linear-gradient(180deg,#f8faff 0%,#ffffff 100%)', borderRadius:22, border:`1px solid ${C.border}`, padding:'28px 16px 24px', boxShadow:'0 4px 24px rgba(37,99,235,0.06)' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth:W, display:'block', margin:'0 auto' }} preserveAspectRatio="xMidYMid meet">
        {edges.map((e,i) => (<path key={i} d={`M ${e.x1} ${e.y1} Q ${e.x1} ${(e.y1+e.y2)/2+10} ${e.x2} ${e.y2}`} fill="none" stroke={edgeColor(e.lv)} strokeWidth={e.lv<=1?2.2:e.lv<=3?1.8:1.2} strokeLinecap="round"/>))}
        {ns.map(n => <HumanNode key={n.id} n={n}/>)}
      </svg>
      <div style={{ display:'flex', justifyContent:'center', gap:32, marginTop:22, flexWrap:'wrap' }}>
        {([['#7c3aed','Admin / Head'],['#2563eb','Leader'],['#0ea5e9','Member']] as [string,string][]).map(([col,label]) => (
          <div key={label} style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:13, height:13, borderRadius:'50%', background:col, boxShadow:`0 2px 6px ${col}66` }}/>
            <span style={{ fontSize:13, color:C.text2, fontWeight:600 }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── HOW IT WORKS ── */
const HOW_STEPS = [
  { icon: Icon.ticket,      color:'#2563eb', label:'Submit',              desc:'Citizen raises a grievance with photos and description.' },
  { icon: Icon.radar,       color:'#6366f1', label:'Publish to Members',  desc:'Leader reviews and publishes the ticket for volunteers to see.' },
  { icon: Icon.users,       color:'#0ea5e9', label:'Member Chosen',       desc:'An available member claims the ticket and commits to resolving it.' },
  { icon: Icon.zap,         color:'#f59e0b', label:'Solution Submitted',  desc:'Member completes the work and uploads proof of resolution.' },
  { icon: Icon.eye,         color:'#f97316', label:'Approved by Citizen', desc:'The citizen reviews and approves the submitted solution.' },
  { icon: Icon.checkCircle, color:'#22c55e', label:'Resolved',            desc:'Ticket closed. Stars awarded. Community impact recorded.' },
];

function HowItWorksFlow() {
  const { ref, visible } = useFadeIn(0.05);
  return (
    <div ref={ref} style={{ transition:'opacity .7s, transform .7s', opacity:visible?1:0, transform:visible?'none':'translateY(20px)' }}>
      <div style={{ display:'flex', alignItems:'flex-start', overflowX:'auto', paddingBottom:16, gap:0 }}>
        {HOW_STEPS.map((s,i) => (
          <React.Fragment key={i}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flex:'1 1 0', minWidth:140, padding:'0 6px', paddingTop:16, overflow:'visible' }}>
              <div style={{ width:76, height:76, borderRadius:'50%', background:`${s.color}12`, border:`2px solid ${s.color}35`, display:'flex', alignItems:'center', justifyContent:'center', color:s.color, position:'relative', flexShrink:0, boxShadow:`0 4px 20px ${s.color}22`, overflow:'visible' }}>
                {s.icon}
                <div style={{ position:'absolute', top:-10, right:-10, width:28, height:28, borderRadius:'50%', background:s.color, color:'#fff', fontSize:12, fontWeight:900, display:'flex', alignItems:'center', justifyContent:'center', boxShadow:`0 2px 8px ${s.color}66`, zIndex:2, border:'2.5px solid #fff' }}>{i+1}</div>
              </div>
              <div style={{ fontSize:13, fontWeight:800, color:C.dark, textAlign:'center', marginTop:16, marginBottom:6, lineHeight:1.3, minHeight:34, display:'flex', alignItems:'center', justifyContent:'center' }}>{s.label}</div>
              <div style={{ fontSize:12, color:C.text3, textAlign:'center', lineHeight:1.6, maxWidth:110, minHeight:54 }}>{s.desc}</div>
            </div>
            {i < HOW_STEPS.length-1 && (
              <div style={{ flexShrink:0, display:'flex', alignItems:'flex-start', paddingTop:28, width:32 }}>
                <svg width="32" height="14" viewBox="0 0 32 14"><line x1="0" y1="7" x2="24" y2="7" stroke={C.text4} strokeWidth="1.5" strokeDasharray="4 3"/><polyline points="19,2 26,7 19,12" fill="none" stroke={C.text4} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/></svg>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

/* ── MAP ── */
interface AreaMapPin { area_id:number; area_name:string; pin_code:string; lat:number; lng:number; leader_count:number; member_count:number; beneficiary_count:number; }

async function fetchMapPins(): Promise<AreaMapPin[]> {
  const res = await fetch('/api/geo/map-pins/');
  if (!res.ok) throw new Error('Failed');
  return res.json();
}

function AreaSummaryPanel({ area, onClose }: { area:AreaMapPin; onClose:()=>void; }) {
  return (
    <div className="landing-map-summary" style={{ position:'absolute', top:16, right:16, zIndex:1000, width:276, background:'#fff', borderRadius:18, boxShadow:'0 12px 48px rgba(0,0,0,0.18)', border:`1px solid ${C.border}`, overflow:'hidden' }}>
      <div style={{ background:`linear-gradient(135deg,${C.primary},${C.sky})`, padding:'16px 18px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div><p style={{ color:'#fff', fontWeight:800, fontSize:14, margin:0 }}>{area.area_name}</p><p style={{ color:'rgba(255,255,255,0.75)', fontSize:11, margin:0 }}>PIN: {area.pin_code}</p></div>
        <button onClick={onClose} style={{ background:'rgba(255,255,255,0.2)', border:'none', borderRadius:8, width:28, height:28, cursor:'pointer', color:'#fff', fontSize:18, display:'flex', alignItems:'center', justifyContent:'center' }}>×</button>
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', borderBottom:`1px solid ${C.border}` }}>
        {[{label:'Leaders',value:area.leader_count,color:'#7c3aed'},{label:'Members',value:area.member_count,color:C.primary},{label:'Citizens',value:area.beneficiary_count,color:'#22c55e'}].map(s=>(
          <div key={s.label} style={{ padding:'10px 6px', textAlign:'center', borderRight:`1px solid ${C.border}` }}>
            <p style={{ fontSize:20, fontWeight:800, color:s.color, margin:0 }}>{s.value}</p>
            <p style={{ fontSize:10, color:C.text4, margin:0, textTransform:'uppercase', letterSpacing:'0.06em' }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ padding:'14px 14px 16px' }}>
        <p style={{ fontSize:12, color:C.text2, margin:0 }}>
          {area.leader_count ? 'Community leaders are active in this area.' : 'No leader is currently assigned to this area.'}
        </p>
        <p style={{ fontSize:11, color:C.text4, margin:'8px 0 0' }}>
          Personal names, phone numbers, and photos are not displayed on this public map.
        </p>
      </div>
    </div>
  );
}

function MapSection() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const [pins, setPins] = useState<AreaMapPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [summaryArea, setSummaryArea] = useState<AreaMapPin|null>(null);

  useEffect(() => { fetchMapPins().then(d=>{setPins(d);setLoading(false);}).catch(()=>{setError(true);setLoading(false);}); }, []);

  useEffect(() => {
    if (loading || !mapRef.current || mapInstance.current) return;
    if (!document.getElementById('v2l-pulse')) {
      const style = document.createElement('style');
      style.id = 'v2l-pulse';
      style.textContent = '@keyframes areaPulse{0%{transform:scale(1);opacity:.7}70%{transform:scale(2.2);opacity:0}100%{transform:scale(2.2);opacity:0}}';
      document.head.appendChild(style);
    }
    const map = L.map(mapRef.current, { scrollWheelZoom: false, touchZoom: true, zoomControl: true }).setView([13.03, 80.20], 12);
    mapInstance.current = map;
    mapRef.current.addEventListener('mouseenter', () => map.scrollWheelZoom.enable());
    mapRef.current.addEventListener('mouseleave', () => map.scrollWheelZoom.disable());
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    pins.forEach(area => {
      const color = area.leader_count > 0 ? '#7c3aed' : '#f59e0b';
      const icon = L.divIcon({
        className: '',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;"><div style="position:absolute;width:22px;height:22px;border-radius:50%;background:${color}44;animation:areaPulse 2s ease-out infinite;"></div><div style="width:14px;height:14px;border-radius:50%;background:${color};border:2.5px solid #fff;box-shadow:0 2px 8px ${color}88;position:relative;z-index:1;"></div></div>`,
      });
      L.marker([Number(area.lat), Number(area.lng)], { icon })
        .addTo(map)
        .bindTooltip(area.area_name, { permanent: false, direction: 'top', offset: [0, -14] })
        .on('click', () => setSummaryArea(area));
    });
  }, [loading, pins]);

  useEffect(()=>{ return()=>{ if(mapInstance.current){mapInstance.current.remove();mapInstance.current=null;} }; },[]);

  return (
    <div style={{ position:'relative' }}>
      {loading&&(<div style={{ width:'100%',height:480,borderRadius:18,background:'#f1f5f9',border:`1px solid ${C.border}`,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:12 }}><div style={{ width:36,height:36,borderRadius:'50%',border:`3px solid ${C.border}`,borderTop:`3px solid ${C.primary}`,animation:'spin .8s linear infinite' }}/><span style={{ fontSize:13,color:C.text4 }}>Loading area map…</span><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>)}
      {!loading&&error&&(<div style={{ width:'100%',height:480,borderRadius:18,background:'#fef2f2',border:`1px solid #fecaca`,display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8 }}><span style={{ fontSize:28 }}>🗺️</span><span style={{ fontSize:14,fontWeight:600,color:'#dc2626' }}>Unable to load map</span><span style={{ fontSize:12,color:C.text4 }}>Make sure the backend is running</span></div>)}
      <div ref={mapRef} style={{ width:'100%',height:480,borderRadius:18,overflow:'hidden',border:`1px solid ${C.border}`,display:loading||error?'none':'block' }}/>
      {summaryArea&&(<AreaSummaryPanel area={summaryArea} onClose={()=>setSummaryArea(null)}/>)}
      {!loading&&!error&&(
        <div style={{ position:'absolute',bottom:16,left:16,background:'rgba(255,255,255,0.96)',border:`1px solid ${C.border}`,borderRadius:14,padding:'12px 16px',boxShadow:'0 4px 16px rgba(0,0,0,.1)' }}>
          <div style={{ fontSize:10,fontWeight:700,color:C.text4,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:8 }}>Area status</div>
          {[{color:'#7c3aed',label:'Has leader'},{color:'#f59e0b',label:'No leader yet'}].map(l=>(
            <div key={l.label} style={{ display:'flex',alignItems:'center',gap:8,marginBottom:4 }}><div style={{ width:10,height:10,borderRadius:'50%',background:l.color,border:'2px solid #fff' }}/><span style={{ fontSize:12,color:C.text2 }}>{l.label}</span></div>
          ))}
          <div style={{ marginTop:8,paddingTop:8,borderTop:`1px solid ${C.border}`,fontSize:11,color:C.text4 }}>Click a dot to see area counts</div>
        </div>
      )}
      {!loading&&!error&&pins.length>0&&(
        <div style={{ position:'absolute',top:16,left:16,background:'rgba(255,255,255,0.96)',border:`1px solid ${C.border}`,borderRadius:10,padding:'8px 14px' }}>
          <span style={{ fontSize:13,fontWeight:700,color:C.dark }}>{pins.length} Area{pins.length!==1?'s':''}</span>
          <span style={{ fontSize:12,color:C.text4,marginLeft:6 }}>mapped</span>
        </div>
      )}
    </div>
  );
}

function TestimonialCard({ quote, name, role, avatar, lang='en', delay=0 }: { quote:string; name:string; role:string; avatar:string; lang?:string; delay?:number }) {
  const { ref, visible } = useFadeIn(0.1);
  return (
    <div ref={ref} style={{ background:C.bgCard, borderRadius:18, padding:'28px 24px', border:`1px solid ${C.border}`, transition:`opacity .6s ${delay}ms, transform .6s ${delay}ms`, opacity:visible?1:0, transform:visible?'none':'translateY(20px)', boxShadow:'0 2px 16px rgba(0,0,0,0.05)' }}>
      <div style={{ color:C.sky, fontSize:36, lineHeight:1, marginBottom:10, fontFamily:'Georgia,serif', opacity:0.6 }}>"</div>
      <p style={{ fontSize:14, color:C.text2, lineHeight:1.75, marginBottom:20, fontStyle: lang==='ta' ? 'normal' : 'italic' }}>{quote}</p>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <img src={avatar} alt={name} style={{ width:42, height:42, borderRadius:'50%', objectFit:'cover', border:`2px solid ${C.border}` }}/>
        <div><div style={{ fontSize:14, fontWeight:700, color:C.dark }}>{name}</div><div style={{ fontSize:12, color:C.text4, marginTop:2 }}>{role}</div></div>
      </div>
    </div>
  );
}

/* ── NEW: FAQ Section ── */
function FAQSection() {
  const { ref, visible } = useFadeIn(0.05);
  const [open, setOpen] = useState<number|null>(0);
  const faqs = [
    { q: 'Who can raise a ticket?', a: 'Any registered citizen (beneficiary) can raise a grievance. The process is simple — sign up, describe the issue, upload a photo, and submit.' },
    { q: 'How does the leader approval chain work?', a: 'When you submit an issue, it goes to the Street Leader in your area. If unresolved within the SLA period, it automatically escalates up — Village → Taluk → Zone → District → State leader.' },
    { q: 'How are stars earned?', a: 'When a ticket is resolved and the citizen approves the resolution, they can rate it from −5 to +5. Stars are added to the member\'s personal score and cascade up the hierarchy as performance stars.' },
    { q: 'Is V2L available in Tamil?', a: 'Yes — the entire platform is available in both English and Tamil. You can switch languages from your profile settings at any time.' },
    { q: 'How do I join as a member or leader?', a: 'You join through a referral link shared by an existing member or leader. Once registered, your role is assigned by the leader who referred you.' },
    { q: 'Can organisations post jobs on V2L?', a: 'Yes — once your organisation is approved by the leader approval chain, you can post jobs, announcements, events, and product listings visible to people in your target zone.' },
  ];
  return (
    <div ref={ref} style={{ transition:'opacity .7s, transform .7s', opacity:visible?1:0, transform:visible?'none':'translateY(20px)' }}>
      <div style={{ display:'flex', flexDirection:'column', gap:0, borderRadius:18, overflow:'hidden', border:`1px solid ${C.border}`, boxShadow:'0 2px 16px rgba(0,0,0,0.05)' }}>
        {faqs.map((faq, i) => (
          <div key={i} style={{ borderBottom: i < faqs.length-1 ? `1px solid ${C.border}` : 'none' }}>
            <button onClick={() => setOpen(open===i ? null : i)} style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'20px 24px', background: open===i ? C.skyLight : C.bgCard, border:'none', cursor:'pointer', textAlign:'left', transition:'background .2s' }}>
              <span style={{ fontSize:15, fontWeight:700, color: open===i ? C.primary : C.dark }}>{faq.q}</span>
              <span style={{ fontSize:20, color: open===i ? C.primary : C.text4, transition:'transform .2s', transform: open===i ? 'rotate(45deg)' : 'none', flexShrink:0, marginLeft:16 }}>+</span>
            </button>
            {open===i && (
              <div style={{ padding:'0 24px 20px', background:C.skyLight }}>
                <p style={{ fontSize:14, color:C.text2, lineHeight:1.75, margin:0 }}>{faq.a}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── NEW: Focus Areas Section ── */
function FocusAreasSection() {
  const areas = [
    { icon:'🏗️', title:'Infrastructure', tamil:'உள்கட்டமைப்பு', desc:'Roads, street lights, drainage, public facilities — citizens report, leaders act.', color:'#2563eb' },
    { icon:'🌿', title:'Environment',    tamil:'சுற்றுச்சூழல்',   desc:'Park cleanups, tree planting, waste management and green community drives.', color:'#22c55e' },
    { icon:'🎓', title:'Education',      tamil:'கல்வி',          desc:'School issues, tuition support, digital access for students across areas.', color:'#f59e0b' },
    { icon:'🏥', title:'Healthcare',     tamil:'சுகாதாரம்',      desc:'Medical camps, sanitation, health awareness drives for underserved areas.', color:'#ec4899' },
    { icon:'💼', title:'Employment',     tamil:'வேலைவாய்ப்பு',   desc:'Job postings, skill workshops, connecting workers with local organisations.', color:'#8b5cf6' },
    { icon:'🛡️', title:'Safety',        tamil:'பாதுகாப்பு',     desc:'Street safety, women\'s safety reporting, community watch programs.', color:'#ef4444' },
  ];
  const { ref, visible } = useFadeIn(0.08);
  return (
    <div ref={ref} style={{ transition:'opacity .7s, transform .7s', opacity:visible?1:0, transform:visible?'none':'translateY(20px)', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:20 }}>
      {areas.map((a, i) => {
        const [h, setH] = useState(false);
        return (
          <div key={i} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{ background: h ? a.color : C.bgCard, borderRadius:18, padding:'28px 22px', border:`1.5px solid ${h ? a.color : C.border}`, transition:'all .25s', cursor:'default', boxShadow: h ? `0 12px 36px ${a.color}30` : '0 2px 12px rgba(0,0,0,0.04)', transform: h ? 'translateY(-4px)' : 'none' }}>
            <div style={{ fontSize:36, marginBottom:14 }}>{a.icon}</div>
            <div style={{ fontSize:16, fontWeight:800, color: h ? '#fff' : C.dark, marginBottom:2 }}>{a.title}</div>
            <div style={{ fontSize:12, fontWeight:600, color: h ? 'rgba(255,255,255,0.75)' : C.text4, marginBottom:10, fontFamily:'sans-serif' }}>{a.tamil}</div>
            <div style={{ fontSize:13, color: h ? 'rgba(255,255,255,0.9)' : C.text3, lineHeight:1.65 }}>{a.desc}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ── NEW: Tamil Quote Banner ── */
function TamilQuoteBanner() {
  const quotes = [
    { ta:'கற்றது கைமண் அளவு',             en:'What we know is a handful of earth', source:'திருக்குறள்' },
    { ta:'யாதும் ஊரே யாவரும் கேளிர்',    en:'Every place is my hometown, all are my kin', source:'புறநானூறு' },
    { ta:'இல்லறம் இல்லோர்க்கு அல்லல் உண்டோ', en:'Those who live righteously need not fear hardship', source:'திருக்குறள்' },
  ];
  const [idx, setIdx] = useState(0);
  useEffect(() => { const id = setInterval(() => setIdx(i => (i+1) % quotes.length), 4000); return () => clearInterval(id); }, []);
  const q = quotes[idx];
  return (
    <div style={{ background:`linear-gradient(135deg,#1e1b4b,#312e81)`, padding:'48px 5vw', textAlign:'center', position:'relative', overflow:'hidden' }}>
      <div style={{ position:'absolute', inset:0, backgroundImage:'radial-gradient(circle at 20% 50%, rgba(99,102,241,0.3) 0%, transparent 60%), radial-gradient(circle at 80% 50%, rgba(14,165,233,0.2) 0%, transparent 60%)', pointerEvents:'none' }}/>
      <div style={{ maxWidth:700, margin:'0 auto', position:'relative', zIndex:1 }}>
        <div key={idx} style={{ animation:'fadeQ .6s ease' }}>
          <p style={{ fontSize:'clamp(22px,3.5vw,34px)', fontWeight:800, color:'#e0e7ff', lineHeight:1.4, margin:'0 0 12px', fontFamily:'sans-serif' }}>"{q.ta}"</p>
          <p style={{ fontSize:15, color:'rgba(199,210,254,0.85)', fontStyle:'italic', marginBottom:8 }}>{q.en}</p>
          <p style={{ fontSize:12, color:'rgba(165,180,252,0.7)', fontWeight:600 }}>— {q.source}</p>
        </div>
        <div style={{ display:'flex', justifyContent:'center', gap:8, marginTop:24 }}>
          {quotes.map((_,i) => (
            <button key={i} onClick={()=>setIdx(i)} style={{ width: i===idx ? 24 : 8, height:8, borderRadius:4, background: i===idx ? '#818cf8' : 'rgba(255,255,255,0.3)', border:'none', cursor:'pointer', transition:'all .3s', padding:0 }}/>
          ))}
        </div>
      </div>
      <style>{`@keyframes fadeQ{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MAIN LANDING PAGE
══════════════════════════════════════════════════════════════════════════ */
export function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [emailSub, setEmailSub] = useState('');
  const [subDone, setSubDone] = useState(false);
  useEffect(() => { const fn=()=>setScrolled(window.scrollY>20); window.addEventListener('scroll',fn); return ()=>window.removeEventListener('scroll',fn); }, []);
  const scrollTo = (id:string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior:'smooth' });
  };

  return (
    <div style={{ fontFamily:"'Inter','Segoe UI',system-ui,sans-serif", background:C.bg, color:C.dark, overflowX:'hidden' }}>

      {/* ── ANNOUNCEMENT BANNER ── */}
       <div style={{ background:`linear-gradient(90deg,${C.primary},#1d4ed8,${C.sky})`, overflow:'hidden', height:40, display:'flex', alignItems:'center', position:'relative', flexShrink:0 }}>
        {/* fade-out edges */}
        <div style={{ position:'absolute', left:0, top:0, bottom:0, width:100, background:`linear-gradient(to right,${C.primary},transparent)`, zIndex:2, pointerEvents:'none' }}/>
        <div style={{ position:'absolute', right:0, top:0, bottom:0, width:100, background:`linear-gradient(to left,${C.sky},transparent)`, zIndex:2, pointerEvents:'none' }}/>
        {/* duplicate the track twice so it loops seamlessly */}
        <div style={{ display:'flex', animation:'marquee 32s linear infinite', whiteSpace:'nowrap', alignItems:'center' }}>
          {[0,1].map(rep=>(
            <span key={rep} style={{ display:'inline-flex', alignItems:'center', gap:0 }}>
              {[
                { icon:'🎉', text:'V2L is now live across Chennai areas — raise your first grievance today!' },
                { icon:'⚡', text:"Real-time ticket tracking — know exactly what's happening with your complaint." },
                { icon:'🌐', text:'Now available in Tamil & English — உங்கள் மொழியில் பயன்படுத்துங்கள்.' },
                { icon:'🏆', text:'12,400+ grievances resolved — join the movement and make a difference.' },
                { icon:'📍', text:'340+ active areas mapped — find leaders and members near you.' },
                { icon:'⭐', text:'Earn stars for every resolved issue — the community recognises your efforts.' },
              ].map((item,i)=>(
                <React.Fragment key={i}>
                  <span style={{ fontSize:13, fontWeight:600, color:'#fff', padding:'0 6px' }}>
                    <span style={{ marginRight:6 }}>{item.icon}</span>{item.text}
                  </span>
                  <span style={{ color:'rgba(255,255,255,0.35)', fontSize:20, padding:'0 18px', lineHeight:1 }}>·</span>
                </React.Fragment>
              ))}
            </span>
          ))}
        </div>
        <style>{`@keyframes marquee{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}`}</style>
      </div>

      {/* ── NAVBAR ── */}
      <nav className={`landing-nav${mobileMenuOpen ? ' is-open' : ''}`} style={{ position:'sticky', top:0, left:0, right:0, zIndex:100, height:64, padding:'0 5vw', display:'flex', alignItems:'center', justifyContent:'space-between', background: scrolled ? 'rgba(255,255,255,0.98)' : 'rgba(255,255,255,0.95)', backdropFilter:'blur(12px)', boxShadow: scrolled ? '0 1px 0 rgba(0,0,0,0.08)' : 'none', transition:'all .3s' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer' }} onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>
          <div style={{ width:36, height:36, borderRadius:10, background:`linear-gradient(135deg,${C.sky},${C.primary})`, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:17 }}>V</div>
          <div>
            <span style={{ fontWeight:900, fontSize:18, color:C.dark, letterSpacing:'-0.02em' }}>V2L</span>
            <span style={{ fontSize:11, color:C.text4, display:'block', marginTop:-2, letterSpacing:'0.04em' }}>Voice to Leader</span>
          </div>
        </div>
        <button className="landing-menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(open => !open)}>
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div className="landing-nav-links" style={{ display:'flex', alignItems:'center', gap:28 }}>
          {[['features','Features'],['how-it-works','How It Works'],['before-after','Results'],['focus','Focus Areas'],['community','Community'],['about','About'],['events','Events']].map(([id,label])=>(
            <button key={id} onClick={()=>scrollTo(id)} style={{ background:'none', border:'none', cursor:'pointer', fontSize:14, fontWeight:500, color:C.text2, padding:'4px 0', transition:'color .2s' }}
              onMouseEnter={e=>{(e.target as HTMLElement).style.color=C.primary;}} onMouseLeave={e=>{(e.target as HTMLElement).style.color=C.text2;}}>{label}</button>
          ))}
        </div>
        <div className="landing-nav-actions" style={{ display:'flex', gap:10 }}>
          <button onClick={()=>navigate('/login')} style={{ background:'none', color:C.primary, border:`1.5px solid ${C.primary}`, borderRadius:10, padding:'8px 18px', fontSize:14, fontWeight:600, cursor:'pointer', transition:'all .2s' }}
            onMouseEnter={e=>{(e.target as HTMLButtonElement).style.background=C.skyLight;}} onMouseLeave={e=>{(e.target as HTMLButtonElement).style.background='none';}}>Login</button>
          <button onClick={()=>navigate('/register')} style={{ background:`linear-gradient(135deg,${C.primary},${C.sky})`, color:'#fff', border:'none', borderRadius:10, padding:'8px 18px', fontSize:14, fontWeight:700, cursor:'pointer', boxShadow:`0 2px 12px ${C.sky}44` }}>Register</button>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section style={{ minHeight:'92vh', background:`linear-gradient(to bottom,rgba(15,23,42,0.58) 0%,rgba(15,23,42,0.42) 45%,rgba(15,23,42,0.72) 100%),url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1800&q=85')`, backgroundSize:'cover', backgroundPosition:'center 30%', display:'flex', alignItems:'center', justifyContent:'center', padding:'80px 5vw 100px', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', bottom:0, left:0, right:0, height:100, background:`linear-gradient(to top,${C.bg},transparent)`, pointerEvents:'none' }}/>
        <div style={{ textAlign:'center', maxWidth:780, position:'relative', zIndex:1 }}>
          {/* Tamil tagline */}
          <div style={{ fontSize:'clamp(16px,2.5vw,22px)', fontWeight:700, color:'rgba(224,231,255,0.9)', marginBottom:12, fontFamily:'sans-serif' }}>யாதும் ஊரே யாவரும் கேளிர்</div>
          <span style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(255,255,255,0.15)', border:'1px solid rgba(255,255,255,0.3)', backdropFilter:'blur(8px)', color:'#fff', fontSize:12, fontWeight:700, padding:'6px 18px', borderRadius:20, marginBottom:28, letterSpacing:'0.08em', textTransform:'uppercase' }}>
            <span style={{ width:7, height:7, borderRadius:'50%', background:'#22c55e', display:'inline-block', animation:'pulse 2s infinite' }}/>
            Community Grievance Platform · தமிழ்நாடு
          </span>
          <h1 style={{ fontSize:'clamp(38px,6.5vw,72px)', fontWeight:900, color:'#ffffff', lineHeight:1.08, margin:'0 0 22px', letterSpacing:'-0.03em', textShadow:'0 2px 24px rgba(0,0,0,0.3)' }}>
            Your Voice.<br/>
            <span style={{ background:'linear-gradient(90deg,#67e8f9,#93c5fd,#a5b4fc)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text' }}>Our Action.</span>
          </h1>
          <p style={{ fontSize:18, color:'rgba(255,255,255,0.85)', lineHeight:1.75, maxWidth:560, margin:'0 auto 44px', textShadow:'0 1px 8px rgba(0,0,0,0.3)' }}>
            உங்கள் குறைகளை பதிவு செய்யுங்கள் — நாங்கள் செயல்படுவோம்.<br/>
            <span style={{ fontSize:15, opacity:0.85 }}>Raise grievances, track every step, watch your community transform.</span>
          </p>
          <div style={{ display:'flex', gap:14, justifyContent:'center', flexWrap:'wrap', marginBottom:52 }}>
            <button onClick={()=>navigate('/register')} style={{ background:`linear-gradient(135deg,${C.primary},${C.sky})`, color:'#fff', border:'none', borderRadius:14, padding:'15px 34px', fontSize:16, fontWeight:700, cursor:'pointer', boxShadow:`0 6px 28px rgba(37,99,235,0.5)`, transition:'transform .15s, box-shadow .15s' }}
              onMouseEnter={e=>{(e.target as HTMLElement).style.transform='translateY(-2px)';}} onMouseLeave={e=>{(e.target as HTMLElement).style.transform='none';}}>
            JOIN FREE
            </button>
            <button onClick={()=>scrollTo('how-it-works')} style={{ background:'rgba(255,255,255,0.15)', color:'#fff', border:'1.5px solid rgba(255,255,255,0.4)', borderRadius:14, padding:'15px 34px', fontSize:16, fontWeight:600, cursor:'pointer', backdropFilter:'blur(8px)', transition:'background .2s' }}
              onMouseEnter={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.25)';}} onMouseLeave={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.15)';}}>
              HOW IT'S WORKING? →
            </button>
          </div>
          <div style={{ display:'flex', gap:20, justifyContent:'center', flexWrap:'wrap' }}>
            {[{icon:'🔒',text:'Secure & Private'},{icon:'🌐',text:'English & Tamil'},{icon:'⚡',text:'Real-time Updates'},{icon:'🏆',text:'94% Satisfaction'}].map(b=>(
              <div key={b.text} style={{ display:'flex', alignItems:'center', gap:7, background:'rgba(255,255,255,0.12)', border:'1px solid rgba(255,255,255,0.2)', backdropFilter:'blur(6px)', borderRadius:20, padding:'6px 14px' }}>
                <span style={{ fontSize:14 }}>{b.icon}</span>
                <span style={{ fontSize:12, color:'rgba(255,255,255,0.9)', fontWeight:600 }}>{b.text}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ position:'absolute', bottom:36, left:'50%', transform:'translateX(-50%)', display:'flex', flexDirection:'column', alignItems:'center', gap:6, animation:'bounce 2s infinite' }}>
          <span style={{ fontSize:11, color:'rgba(255,255,255,0.6)', letterSpacing:'0.1em', textTransform:'uppercase' }}>Scroll</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
        </div>
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}} @keyframes bounce{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(6px)}}`}</style>
      </section>

      {/* ── STATS ── */}
      <section style={{ background:C.white, padding:'56px 5vw', borderBottom:`1px solid ${C.border}` }}>
        <div style={{ maxWidth:960, margin:'0 auto', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:40 }}>
          <StatCounter target={12400} suffix="+" label="Grievances Resolved" color={C.primary}/>
          <StatCounter target={340}   suffix="+" label="Active Areas"         color={C.sky}/>
          <StatCounter target={2800}  suffix="+" label="Community Members"    color='#6366f1'/>
          <StatCounter target={94}    suffix="%" label="Satisfaction Rate"    color='#22c55e'/>
          <StatCounter target={180}   suffix="+" label="Leaders Active"       color='#f59e0b'/>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" style={{ padding:'90px 5vw', background:C.bg }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Features" title="Everything you need to make change happen" subtitle="A complete civic platform built for Indian communities — transparent, fast, and accountable."/>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:22 }}>
            <FeatureCard delay={0}   icon={Icon.ticket}  title="Raise Tickets Easily"   desc="Submit grievances in seconds with photo proof. Our guided flow ensures nothing gets missed." accent={C.primary}/>
            <FeatureCard delay={80}  icon={Icon.radar}   title="Real-Time Tracking"     desc="Follow every status change — from submission to resolution — with live notifications." accent={C.sky}/>
            <FeatureCard delay={160} icon={Icon.star}    title="Rate & Reward"          desc="Rate resolutions and earn stars. The community recognises its best problem-solvers." accent='#f59e0b'/>
            <FeatureCard delay={240} icon={Icon.globe}   title="Bilingual Platform"     desc="Fully available in English and Tamil. உங்கள் மொழியில் பயன்படுத்துங்கள்." accent='#22c55e'/>
            <FeatureCard delay={320} icon={Icon.link}    title="Referral Network"       desc="Grow the community through personal referrals. Invite neighbours, track their onboarding." accent='#6366f1'/>
            <FeatureCard delay={400} icon={Icon.shield}  title="Role-Based Access"      desc="Beneficiaries, members, leaders, and admins each see exactly what they need." accent='#ec4899'/>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" style={{ padding:'90px 5vw', background:C.white }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="How It Works" title="From grievance to resolution — 6 clear steps" subtitle="A transparent, SLA-driven process that holds every step accountable."/>
          <HowItWorksFlow/>
        </div>
      </section>

      {/* ── FOCUS AREAS (new) ── */}
      <section id="focus" style={{ padding:'90px 5vw', background:C.bg }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Focus Areas · கவனிக்கும் துறைகள்" title="We work across every aspect of community life" subtitle="From roads to healthcare — every issue in your neighbourhood deserves attention."/>
          <FocusAreasSection/>
        </div>
      </section>

      {/* ── TAMIL QUOTE BANNER (new, inspired by reference site) ── */}
      <TamilQuoteBanner/>

      {/* ── BEFORE & AFTER ── */}
      <section id="before-after" style={{ padding:'90px 5vw', background:C.bg }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Real Results · உண்மையான மாற்றம்" title="Before & After — community transformation"/>
          <p style={{ textAlign:'center', fontSize:13, color:C.text4, marginTop:-36, marginBottom:36 }}>Each card shows Before (left) and After (right) — click to compare in detail</p>
          <BeforeAfterGallery/>
        </div>
      </section>

      {/* ── MAP ── */}
      <section id="map" style={{ padding:'90px 5vw', background:C.white }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Live Impact Map" title="Explore areas — click any dot for full details" subtitle="See leaders, members and citizens across all active areas in real time."/>
          <MapSection/>
        </div>
      </section>

      {/* ── COMMUNITY TREE ── */}
      <section id="community" style={{ padding:'90px 5vw', background:C.bg, overflowX:'auto' }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Community Structure" title="How our network is organised" subtitle="From Street Leaders to State Leaders — a clear hierarchy for accountability."/>
          <ConnectionTree/>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" style={{ padding:'90px 5vw', background:C.white }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <SectionHeading tag="Community Voices · சமூக குரல்கள்" title="What our members are saying"/>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:22 }}>
            <TestimonialCard delay={0}   lang="en" quote="The broken street light outside our school was fixed within 4 days. The transparency was incredible." name="Priya S."  role="Beneficiary, Chennai" avatar="https://i.pravatar.cc/80?img=47"/>
            <TestimonialCard delay={120} lang="ta" quote="நட்சத்திர முறை என்னை தினமும் ஊக்கப்படுத்துகிறது — என் உழைப்பின் தாக்கத்தை நேரடியாகப் பார்க்கிறேன்." name="Rajan K."  role="Community Member, Chennai" avatar="https://i.pravatar.cc/80?img=52"/>
            <TestimonialCard delay={240} lang="en" quote="Managing 40 tickets at once used to be chaos. The dashboard now shows exactly what needs attention first." name="Meena T." role="Area Leader, T Nagar" avatar="https://i.pravatar.cc/80?img=44"/>
          </div>
        </div>
      </section>

      {/* ── FAQ (new) ── */}
      <section id="faq" style={{ padding:'90px 5vw', background:C.bg }}>
        <div style={{ maxWidth:800, margin:'0 auto' }}>
          <SectionHeading tag="FAQ · அடிக்கடி கேட்கப்படும் கேள்விகள்" title="Frequently asked questions"/>
          <FAQSection/>
        </div>
      </section>

      {/* ── EVENTS (new) ── */}
      <section id="events" style={{ padding:'90px 5vw', background:C.dark, position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', inset:0, backgroundImage:`radial-gradient(circle at 15% 30%, ${C.sky}33 0%, transparent 55%), radial-gradient(circle at 85% 70%, ${C.primary}33 0%, transparent 55%)`, pointerEvents:'none' }}/>
        <div style={{ maxWidth:1100, margin:'0 auto', position:'relative' }}>
          <SectionHeading tag="Community Sports · சமூக விளையாட்டு நிகழ்வுகள்" title="Join a local sports event, build your team" subtitle="Cricket, football, volleyball and more — form a team with your neighbours and compete street vs street."/>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:22, marginBottom:44 }}>
            <FeatureCard delay={0}   icon={Icon.trophy} title="Create or Join an Event"   desc="Organise a tournament for your area, or register your team for an event already running nearby." accent={C.sky}/>
            <FeatureCard delay={80}  icon={Icon.users}  title="Build Your Squad"          desc="Become team leader, add members up to the event's required squad size, and manage your roster." accent={C.primary}/>
            <FeatureCard delay={160} icon={Icon.zap}    title="Challenge Other Teams"     desc="Once your squad is full, challenge another registered team. Admin approval schedules the match." accent={C.warn}/>
          </div>
          <div style={{ textAlign:'center' }}>
            <button onClick={()=>navigate('/app/games/create')} style={{ background:`linear-gradient(135deg,${C.primary},${C.sky})`, color:'#fff', border:'none', borderRadius:14, padding:'16px 38px', fontSize:16, fontWeight:700, cursor:'pointer', boxShadow:`0 8px 30px ${C.sky}55` }}>+ Create Team</button>
            <p style={{ color:'rgba(255,255,255,0.55)', fontSize:13, marginTop:14 }}>Sign in required — you'll be redirected to log in if you haven't already.</p>
          </div>
        </div>
      </section>

      {/* ── ABOUT ── */}
      <section id="about" style={{ padding:'90px 5vw', background:C.white }}>
        <div className="landing-about-grid" style={{ maxWidth:1000, margin:'0 auto', display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>
          <div>
            <span style={{ display:'inline-block', background:C.skyLight, color:C.primary, fontSize:11, fontWeight:700, padding:'5px 16px', borderRadius:20, marginBottom:20, letterSpacing:'0.1em', textTransform:'uppercase' }}>About Us</span>
            <h2 style={{ fontSize:'clamp(26px,4vw,38px)', fontWeight:800, color:C.dark, lineHeight:1.2, marginBottom:18, letterSpacing:'-0.02em' }}>Built by the community,<br/>for the community.</h2>
            <p style={{ fontSize:14, color:C.text3, lineHeight:1.8, marginBottom:8, fontFamily:'sans-serif' }}>மக்களால் உருவாக்கப்பட்டது, மக்களுக்காக இயங்குகிறது.</p>
            <p style={{ fontSize:15, color:C.text2, lineHeight:1.8, marginBottom:14 }}>V2L (Voice to Leader) was founded on a simple belief: every citizen deserves a direct, transparent line to the people who can make change happen.</p>
            <p style={{ fontSize:15, color:C.text2, lineHeight:1.8, marginBottom:32 }}>Our network of volunteer members, elected leaders, and engaged beneficiaries spans hundreds of areas — and we've already turned over 12,000 complaints into real improvements.</p>
            <button onClick={()=>navigate('/register')} style={{ background:`linear-gradient(135deg,${C.primary},${C.sky})`, color:'#fff', border:'none', borderRadius:12, padding:'13px 28px', fontSize:15, fontWeight:700, cursor:'pointer', boxShadow:`0 4px 20px ${C.primary}44` }}>Join the Movement →</button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
            {[
              { icon:Icon.eye,     color:'#2563eb', title:'Transparency · வெளிப்படைத்தன்மை', desc:'Every ticket, status, and decision is visible to the people it affects.' },
              { icon:Icon.zap,     color:'#f59e0b', title:'Speed · வேகம்',                   desc:'SLA deadlines hold everyone accountable. No issue waits forever.' },
              { icon:Icon.users,   color:'#22c55e', title:'Community First · சமூகம் முதல்',  desc:'We are volunteers, neighbours, and citizens — not a faceless system.' },
              { icon:Icon.trendUp, color:'#6366f1', title:'Data-Driven · தரவு அடிப்படையில்', desc:'Stars, ratings, and resolution metrics drive continuous improvement.' },
            ].map((v,i)=>(
              <div key={i} style={{ display:'flex', gap:14, alignItems:'flex-start', padding:'18px', background:C.bgCard, borderRadius:14, border:`1px solid ${C.border}`, boxShadow:'0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ width:42, height:42, borderRadius:11, background:`${v.color}15`, display:'flex', alignItems:'center', justifyContent:'center', color:v.color, flexShrink:0 }}>{v.icon}</div>
                <div><div style={{ fontWeight:700, fontSize:14, color:C.dark, marginBottom:4 }}>{v.title}</div><div style={{ fontSize:13, color:C.text3, lineHeight:1.6 }}>{v.desc}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding:'90px 5vw', background:`linear-gradient(135deg,rgba(15,23,42,0.93) 0%,rgba(30,58,138,0.93) 100%),url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&q=80')`, backgroundSize:'cover', backgroundPosition:'center', textAlign:'center' }}>
        <div style={{ maxWidth:600, margin:'0 auto' }}>
          <p style={{ fontSize:14, color:'rgba(165,180,252,0.9)', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:16 }}>இணைவோம் — Join the Movement</p>
          <h2 style={{ fontSize:'clamp(26px,4.5vw,46px)', fontWeight:900, color:'#fff', marginBottom:16, letterSpacing:'-0.02em', lineHeight:1.2 }}>Ready to make your voice heard?</h2>
          <p style={{ fontSize:16, color:'rgba(255,255,255,0.7)', marginBottom:36, lineHeight:1.7 }}>உங்கள் சமூகத்தில் மாற்றம் கொண்டு வர இணையுங்கள்.<br/>Join thousands of citizens already making a difference.</p>
          <div style={{ display:'flex', gap:14, justifyContent:'center', flexWrap:'wrap' }}>
            <button onClick={()=>navigate('/register')} style={{ background:'#fff', color:C.primary, border:'none', borderRadius:12, padding:'15px 34px', fontSize:15, fontWeight:700, cursor:'pointer', boxShadow:'0 4px 24px rgba(0,0,0,0.3)', transition:'transform .15s' }}
              onMouseEnter={e=>{(e.target as HTMLElement).style.transform='translateY(-2px)';}} onMouseLeave={e=>{(e.target as HTMLElement).style.transform='none';}}>
              Register Now — It's Free
            </button>
            <button onClick={()=>navigate('/login')} style={{ background:'rgba(255,255,255,0.15)', color:'#fff', border:'1.5px solid rgba(255,255,255,0.4)', borderRadius:12, padding:'15px 28px', fontSize:15, fontWeight:600, cursor:'pointer', backdropFilter:'blur(6px)', transition:'background .2s' }}
              onMouseEnter={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.25)';}} onMouseLeave={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.15)';}}>
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          FOOTER — inspired by wetheleader.org with Tamil quotes
      ══════════════════════════════════════════════════════════════════ */}
      <footer style={{ background:'#0f172a', color:'rgba(255,255,255,0.6)', paddingTop:64 }}>

        {/* Top grid */}
        <div className="landing-footer-grid" style={{ maxWidth:1100, margin:'0 auto', padding:'0 5vw', display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr', gap:48, paddingBottom:52, borderBottom:'1px solid rgba(255,255,255,0.1)' }}>

          {/* Brand + Tamil tagline */}
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
              <div style={{ width:38, height:38, borderRadius:11, background:`linear-gradient(135deg,${C.sky},${C.primary})`, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:900, fontSize:18 }}>V</div>
              <div>
                <div style={{ fontWeight:900, fontSize:18, color:'#fff' }}>V2L</div>
                <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)', letterSpacing:'0.04em' }}>Voice to Leader</div>
              </div>
            </div>
            <p style={{ fontSize:14, lineHeight:1.8, marginBottom:18, color:'rgba(255,255,255,0.55)', maxWidth:280 }}>
              உங்கள் குரல் — நமது இயக்கம்.<br/>
              A grassroots civic platform connecting citizens to leaders across Tamil Nadu.
            </p>
            {/* Tamil quote highlight */}
            <div style={{ background:'rgba(99,102,241,0.15)', border:'1px solid rgba(99,102,241,0.3)', borderRadius:12, padding:'14px 16px', marginBottom:20 }}>
              <p style={{ fontSize:16, fontWeight:800, color:'#a5b4fc', margin:'0 0 4px', fontFamily:'sans-serif' }}>#யாம் பெற்ற இன்பம் பெறுக இவ்வையகம்</p>
              <p style={{ fontSize:12, color:'rgba(165,180,252,0.7)', margin:0, fontStyle:'italic' }}>May the world share the joy we have found — புறம் 192</p>
            </div>
            {/* Contact */}
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, color:'rgba(255,255,255,0.55)' }}>
                {Icon.phone}<span>+91-9941350646</span>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, color:'rgba(255,255,255,0.55)' }}>
                {Icon.mail}<span>hello@v2l.org</span>
              </div>
            </div>
          </div>

          {/* Platform links */}
          <div>
            <p style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.4)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:18 }}>Platform</p>
            {['Features','How It Works','Live Map','Community Tree','Before & After'].map(l=>(
              <button key={l} onClick={()=>scrollTo(l.toLowerCase().replace(/ /g,'-'))} style={{ display:'block', background:'none', border:'none', color:'rgba(255,255,255,0.6)', fontSize:14, cursor:'pointer', padding:'5px 0', textAlign:'left', transition:'color .2s', lineHeight:1.6 }}
                onMouseEnter={e=>{(e.target as HTMLElement).style.color='#fff';}} onMouseLeave={e=>{(e.target as HTMLElement).style.color='rgba(255,255,255,0.6)';}}>
                {l}
              </button>
            ))}
          </div>

          {/* Focus areas */}
          <div>
            <p style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.4)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:18 }}>Focus Areas</p>
            {['🏗️ Infrastructure','🌿 Environment','🎓 Education','🏥 Healthcare','💼 Employment','🛡️ Safety'].map(l=>(
              <div key={l} style={{ fontSize:14, color:'rgba(255,255,255,0.6)', padding:'5px 0', lineHeight:1.6 }}>{l}</div>
            ))}
          </div>

          {/* Newsletter + social */}
          <div>
            <p style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.4)', textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:18 }}>Stay Updated</p>
            <p style={{ fontSize:13, color:'rgba(255,255,255,0.5)', marginBottom:14, lineHeight:1.6 }}>Get updates on resolved issues and new features.</p>
            {!subDone ? (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                <input
                  type="email" placeholder="Your email address"
                  value={emailSub} onChange={e=>setEmailSub(e.target.value)}
                  style={{ padding:'10px 14px', borderRadius:10, border:'1px solid rgba(255,255,255,0.15)', background:'rgba(255,255,255,0.08)', color:'#fff', fontSize:13, outline:'none' }}
                />
                <button onClick={()=>{ if(emailSub) setSubDone(true); }}
                  style={{ padding:'10px 14px', borderRadius:10, background:`linear-gradient(135deg,${C.primary},${C.sky})`, color:'#fff', border:'none', fontSize:13, fontWeight:700, cursor:'pointer' }}>
                  Subscribe →
                </button>
              </div>
            ) : (
              <div style={{ padding:'12px', background:'rgba(34,197,94,0.15)', border:'1px solid rgba(34,197,94,0.3)', borderRadius:10, fontSize:13, color:'#86efac' }}>✅ Subscribed! நன்றி.</div>
            )}

            {/* Social icons */}
            <div style={{ display:'flex', gap:12, marginTop:24 }}>
              {[
                { label:'Instagram', icon:'📷', href:'#' },
                { label:'Facebook',  icon:'📘', href:'#' },
                { label:'Twitter/X', icon:'🐦', href:'#' },
                { label:'YouTube',   icon:'▶️', href:'#' },
              ].map(s=>(
                <a key={s.label} href={s.href} title={s.label} style={{ width:38, height:38, borderRadius:10, background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:17, textDecoration:'none', transition:'background .2s' }}
                  onMouseEnter={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.18)';}} onMouseLeave={e=>{(e.target as HTMLElement).style.background='rgba(255,255,255,0.08)';}}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Tamil quotes row */}
        <div style={{ maxWidth:1100, margin:'0 auto', padding:'36px 5vw', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:24, borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
          {[
            { ta:'யாதும் ஊரே யாவரும் கேளிர்',   en:'All places are my home', src:'புறம் 192' },
            { ta:'கற்றது கைமண் அளவு',              en:'Knowledge is endless', src:'குறள் 373' },
            { ta:'ஒருமைக்கண் தான் கற்ற கல்வி',   en:'Learning shapes who we are', src:'குறள் 398' },
          ].map((q,i)=>(
            <div key={i} style={{ textAlign:'center', padding:'16px 12px', borderRadius:12, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)' }}>
              <p style={{ fontSize:15, fontWeight:700, color:'rgba(199,210,254,0.9)', margin:'0 0 6px', fontFamily:'sans-serif', lineHeight:1.4 }}>{q.ta}</p>
              <p style={{ fontSize:11, color:'rgba(165,180,252,0.6)', margin:'0 0 4px', fontStyle:'italic' }}>{q.en}</p>
              <p style={{ fontSize:10, color:'rgba(255,255,255,0.3)', margin:0, fontWeight:600 }}>— {q.src}</p>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{ maxWidth:1100, margin:'0 auto', padding:'22px 5vw', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}>
          <p style={{ fontSize:13, color:'rgba(255,255,255,0.35)', margin:0 }}>© {new Date().getFullYear()} V2L — Voice to Leader. All rights reserved.</p>
          <p style={{ fontSize:14, fontWeight:700, color:'rgba(165,180,252,0.7)', margin:0, fontFamily:'sans-serif' }}>#யாதும் ஊரே யாவரும் கேளிர்</p>
          <div style={{ display:'flex', gap:20 }}>
            {['Privacy Policy','Terms of Use','Feedback'].map(l=>(
              <button key={l} style={{ background:'none', border:'none', color:'rgba(255,255,255,0.4)', cursor:'pointer', fontSize:12, transition:'color .2s' }}
                onMouseEnter={e=>{(e.target as HTMLElement).style.color='#fff';}} onMouseLeave={e=>{(e.target as HTMLElement).style.color='rgba(255,255,255,0.4)';}}>
                {l}
              </button>
            ))}
          </div>
        </div>

      </footer>

      <style>{`
        .landing-menu-toggle { display: none; align-items: center; justify-content: center; width: 42px; height: 42px; border: 1px solid ${C.border}; border-radius: 10px; background: #fff; color: ${C.dark}; cursor: pointer; }
        @media (max-width: 900px) {
          .landing-nav { padding: 0 20px !important; position: sticky; flex-wrap: wrap; }
          .landing-nav.is-open { height: auto !important; min-height: 64px; padding-bottom: 14px !important; }
          .landing-menu-toggle { display: inline-flex; }
          .landing-nav-links { display: none !important; }
          .landing-nav.is-open .landing-nav-links { order: 3; display: flex !important; flex: 0 0 100%; flex-direction: column; align-items: stretch !important; gap: 0 !important; padding: 8px 0; }
          .landing-nav-links button { min-height: 42px; text-align: left; border-top: 1px solid ${C.border} !important; }
          .landing-nav-actions { display: none !important; }
          .landing-nav.is-open .landing-nav-actions { order: 4; display: flex !important; flex: 0 0 100%; padding-top: 8px; }
          .landing-nav-actions button { flex: 1; min-height: 42px; }
          .landing-about-grid { grid-template-columns: 1fr !important; gap: 32px !important; }
          .landing-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 32px 24px !important; }
          .landing-gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        }
        @media (max-width: 600px) {
          .landing-footer-grid, .landing-gallery-grid { grid-template-columns: 1fr !important; }
          .landing-map-summary { top: 10px !important; right: 10px !important; width: min(276px, calc(100% - 20px)) !important; }
          .landing-gallery-modal { max-height: calc(100dvh - 24px); overflow-y: auto !important; border-radius: 16px !important; }
          .landing-gallery-modal > div:first-child { padding: 14px !important; gap: 8px; }
          .landing-gallery-modal > div:last-child { padding: 14px !important; }
        }
      `}</style>
    </div>
  );
}