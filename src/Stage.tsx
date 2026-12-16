import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { build, GROUPS, V } from './three/model';
import type { View } from './three/Scene';
import { site } from './data/portfolio';

const Scene = lazy(() => import('./three/Scene'));

// One camera and assembly keyframe per section; scrolling blends between them.
const KEYS: [string, View][] = [
  ['top', { build: 0, angle: -0.9, dist: 112, x: 0 }],
  ['about', { build: 0.18, angle: -0.35, dist: 82, x: -0.24 }],
  ['approach', { build: 0.38, angle: 0.25, dist: 74, x: 0.23 }],
  ['expertise', { build: 0.6, angle: -0.55, dist: 68, x: -0.24 }],
  ['motto', { build: 0.8, angle: -0.9, dist: 66, x: 0 }],
  ['work', { build: 0.92, angle: -1.3, dist: 86, x: 0 }],
  ['contact', { build: 1, angle: 0.5, dist: 88, x: 0 }],
];
const CHAPTERS = ['Meet Rahul', 'The foundation', 'The columns', 'The beams', 'My motto', 'The frame stands', 'Your project'];
const STAGES = ['Base plates', 'Columns', 'Primary beams', 'Secondary members', 'Bracing', 'Connections', 'Roof framing'];

const iso = ([x, y, z]: V) => [(x - z) * 0.866, (x + z) * 0.5 - y];

function Fallback() {
  const data = build();
  return (
    <svg viewBox="-45 -30 90 60" aria-hidden>
      <path
        stroke="#aab3ba"
        strokeWidth=".16"
        fill="none"
        d={GROUPS.flatMap((k) => data[k]).map((m) => `M${iso(m.a)}L${iso(m.b)}`).join('')}
      />
    </svg>
  );
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? <Fallback /> : this.props.children;
  }
}

const hasWebGL = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

export default function Stage() {
  const [webgl] = useState(hasWebGL);
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);
  const target = useRef<View>({ ...KEYS[0][1], ...(still && { build: 1 }) });
  const bar = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const rail = useRef<HTMLElement>(null);

  useEffect(() => {
    const lenis = still ? null : new Lenis({ lerp: 0.085, anchors: true });
    let frame = 0;

    const io = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -8% 0px' }
    );

    if (!still) {
      document
        .querySelectorAll<HTMLElement>('.chapter, main h2, .row, .tags li, dl div, .grid article, .feature, .portrait, form')
        .forEach((el, n) => {
          el.classList.add('reveal');
          el.style.setProperty('--d', `${(n % 4) * 90}ms`);
          io.observe(el);
        });
    }

    const tick = (time: number) => {
      if (document.hidden) {
        frame = requestAnimationFrame(tick);
        return;
      }
      lenis?.raf(time);
      const mid = scrollY + innerHeight / 2;
      const at = KEYS.map(([id]) => {
        const el = document.getElementById(id)!;
        return el.offsetTop + Math.min(el.offsetHeight, innerHeight) / 2;
      });
      at[at.length - 1] = Math.min(at[at.length - 1], document.body.scrollHeight - innerHeight / 2);

      let i = 0;
      while (i < KEYS.length - 2 && mid > at[i + 1]) i++;
      const t = Math.min(1, Math.max(0, (mid - at[i]) / (at[i + 1] - at[i] || 1)));
      const a = KEYS[i][1];
      const b = KEYS[i + 1][1];
      if (!still) {
        (Object.keys(a) as (keyof View)[]).forEach((k) => (target.current[k] = a[k] + (b[k] - a[k]) * t));
      }

      bar.current!.style.transform = `scaleX(${scrollY / Math.max(1, document.body.scrollHeight - innerHeight)})`;
      label.current!.textContent = STAGES[Math.min(6, Math.floor(target.current.build * 7))];
      const now = t > 0.5 ? i + 1 : i;
      Array.from(rail.current!.children).forEach((c, n) => c.classList.toggle('on', n === now));

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      io.disconnect();
    };
  }, [still]);

  return (
    <>
      <div className={`backdrop${ready ? ' ready' : ''}`}>
        {webgl ? (
          <Guard>
            <Suspense fallback={<Fallback />}>
              <Scene target={target} still={still} onReady={() => setReady(true)} />
            </Suspense>
          </Guard>
        ) : (
          <Fallback />
        )}
      </div>
      <div className="progress" aria-hidden>
        <span ref={bar} />
      </div>
      <nav className="rail" ref={rail} aria-label="Story chapters">
        {KEYS.map(([id], n) => (
          <a key={id} href={`#${id}`}>
            <span>{CHAPTERS[n]}</span>
          </a>
        ))}
      </nav>
      <div className="hud" aria-hidden>
        <span ref={label} />
        {!site.modelUrl && <small>Illustrative study, not a Tekla export</small>}
      </div>
    </>
  );
}