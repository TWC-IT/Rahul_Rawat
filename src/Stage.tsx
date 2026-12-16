import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { build, GROUPS, V } from './three/model';
import type { View } from './three/Scene';
import { site } from './data/portfolio';

const Scene = lazy(() => import('./three/Scene'));
// One camera and assembly keyframe per section; scrolling blends between them.
const KEYS: [string, View][] = [
  ['top', { build: 0, angle: -0.9, dist: 98, x: 0.2 }],
  ['about', { build: 0.2, angle: -0.35, dist: 82, x: -0.24 }],
  ['expertise', { build: 0.42, angle: 0.25, dist: 72, x: 0.23 }],
  ['services', { build: 0.64, angle: -0.55, dist: 68, x: -0.24 }],
  ['projects', { build: 0.82, angle: -1.3, dist: 84, x: 0 }],
  ['company', { build: 1, angle: -0.7, dist: 70, x: 0.2 }],
  ['contact', { build: 1, angle: 0.5, dist: 88, x: 0 }],
];
const STAGES = ['Base plates', 'Columns', 'Primary beams', 'Secondary members', 'Bracing', 'Connections', 'Roof framing'];

const iso = ([x, y, z]: V) => [(x - z) * 0.866, (x + z) * 0.5 - y];
function Fallback() {
  const data = build();
  return (
    <svg viewBox="-45 -30 90 60" aria-hidden>
      <path stroke="#aab3ba" strokeWidth=".16" fill="none" d={GROUPS.flatMap((k) => data[k]).map((m) => `M${iso(m.a)}L${iso(m.b)}`).join('')} />
    </svg>
  );
}
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() { return this.state.failed ? <Fallback /> : this.props.children; }
}
const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function Stage() {
  const [webgl] = useState(hasWebGL);
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const target = useRef<View>({ ...KEYS[0][1], ...(still && { build: 1 }) });
  const bar = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const lenis = still ? null : new Lenis({ lerp: 0.085, anchors: true });
    let frame = 0;
    const tick = (time: number) => {
      lenis?.raf(time);
      const mid = scrollY + innerHeight / 2;
      const at = KEYS.map(([id]) => { const el = document.getElementById(id)!; return el.offsetTop + Math.min(el.offsetHeight, innerHeight) / 2; });
      at[at.length - 1] = Math.min(at[at.length - 1], document.body.scrollHeight - innerHeight / 2);
      let i = 0;
      while (i < KEYS.length - 2 && mid > at[i + 1]) i++;
      const t = Math.min(1, Math.max(0, (mid - at[i]) / (at[i + 1] - at[i] || 1)));
      const a = KEYS[i][1], b = KEYS[i + 1][1];
      if (!still) (Object.keys(a) as (keyof View)[]).forEach((k) => (target.current[k] = a[k] + (b[k] - a[k]) * t));
      bar.current!.style.transform = `scaleX(${scrollY / Math.max(1, document.body.scrollHeight - innerHeight)})`;
      label.current!.textContent = STAGES[Math.min(6, Math.floor(target.current.build * 7))];
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); lenis?.destroy(); };
  }, [still]);

  return (
    <>
      <div className="backdrop">
        {webgl ? <Guard><Suspense fallback={<Fallback />}><Scene target={target} /></Suspense></Guard> : <Fallback />}
      </div>
      <div className="progress" aria-hidden><span ref={bar} /></div>
      <div className="hud" aria-hidden>
        <span ref={label} />
        {!site.modelUrl && <small>Illustrative study, not a Tekla export</small>}
      </div>
    </>
  );
}
