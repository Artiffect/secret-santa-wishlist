import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useAnimate } from 'motion/react';
import { LIGHT_COLORS } from '../data/lightColors.js';
import { playLight } from '../lib/sound.js';
import { shade, tint } from '../lib/color.js';
import './StringLights.css';

const ANCHOR_Y = 6; // 전선을 건 고리 높이
const MAX_BULBS = 120;

// 화면 폭에 맞춰 전선이 처마 밑처럼 여러 번 늘어지도록 고리 위치와 전구 자리를 계산한다.
function layout(width, scale) {
  const swags = Math.max(2, Math.round(width / 340));
  const span = width / swags;
  const sag = Math.min(span * 0.09, 30 * scale);
  const perSwag = Math.max(3, Math.round(span / (54 * scale)));
  const bulbs = [];
  let wire = `M0 ${ANCHOR_Y}`;
  for (let s = 0; s < swags; s++) {
    const x0 = s * span;
    wire += ` Q${x0 + span / 2} ${ANCHOR_Y + sag * 2} ${x0 + span} ${ANCHOR_Y}`;
    for (let i = 0; i < perSwag; i++) {
      const t = (i + 0.5) / perSwag;
      const x = x0 + span * t;
      const y = ANCHOR_Y + 4 * sag * t * (1 - t);
      // 전선 기울기에 수직으로 매달리고, 하나씩 번갈아 살짝 비틀어 손으로 건 느낌을 낸다
      const slope = (4 * sag * (1 - 2 * t)) / span;
      const tilt = (Math.atan(slope) * 180) / Math.PI + (bulbs.length % 2 ? 7 : -6);
      bulbs.push({ x, y, tilt });
    }
  }
  const anchors = Array.from({ length: swags + 1 }, (_, i) => i * span);
  const height = ANCHOR_Y + sag + 34 * scale + 6;
  return { wire, bulbs: bulbs.slice(0, MAX_BULBS), anchors, height };
}

// C9 전구: 소켓(0,0)에서 아래로 매달린 유리알
const GLASS =
  'M-3.6 7.5C-6.8 11.5-7.4 17.5-4.2 23.5-2.6 26.6-1.2 28.2 0 28.6 1.2 28.2 2.6 26.6 4.2 23.5 7.4 17.5 6.8 11.5 3.6 7.5Z';

// 페이지 맨 위에 늘어진 다색 전구 줄. 마우스를 올리면 흔들리고,
// 누르면 그 전구 색이 바뀌면서 양옆으로 불빛이 번져 나간다.
export default function StringLights() {
  const wrapRef = useRef(null);
  const [scope, animate] = useAnimate();
  const [size, setSize] = useState({ width: 0, scale: 1 });
  const [colors, setColors] = useState(() => Array.from({ length: MAX_BULBS }, (_, i) => i % LIGHT_COLORS.length));

  useLayoutEffect(() => {
    const el = wrapRef.current;
    const measure = () => {
      const width = el.clientWidth;
      const lowLandscape = window.innerHeight <= 520 && window.innerWidth > window.innerHeight;
      const scale = lowLandscape ? 0.66 : width < 640 ? 0.8 : 1;
      setSize((prev) => (prev.width === width && prev.scale === scale ? prev : { width, scale }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { wire, bulbs, anchors, height } = useMemo(() => layout(size.width || 1, size.scale), [size]);

  const onBulb = (origin) => {
    playLight((colors[origin] + 1) % LIGHT_COLORS.length);
    setColors((prev) => prev.map((c, i) => (i === origin ? (c + 1) % LIGHT_COLORS.length : c)));
    bulbs.forEach((_, i) => {
      animate(
        `[data-bulb="${i}"]`,
        { scale: [1, 1.3, 1], filter: ['brightness(1)', 'brightness(1.6)', 'brightness(1)'] },
        { delay: Math.abs(i - origin) * 0.045, duration: 0.5, ease: 'easeOut' },
      );
    });
  };

  return (
    <div ref={wrapRef} className="lights" style={{ height }} aria-hidden="true">
      {size.width > 0 && (
        <svg ref={scope} className="lights__svg" width={size.width} height={height} viewBox={`0 0 ${size.width} ${height}`}>
          <defs>
            {LIGHT_COLORS.map((c, i) => (
              <radialGradient key={`g${i}`} id={`sl-glass-${i}`} cx="0.36" cy="0.3" r="0.85">
                <stop offset="0" stopColor="#fffaf0" />
                <stop offset="0.22" stopColor={tint(c, 0.4)} />
                <stop offset="0.6" stopColor={c} />
                <stop offset="1" stopColor={shade(c, 0.38)} />
              </radialGradient>
            ))}
            {LIGHT_COLORS.map((c, i) => (
              <radialGradient key={`h${i}`} id={`sl-glow-${i}`}>
                <stop offset="0" stopColor={c} stopOpacity="0.55" />
                <stop offset="0.45" stopColor={c} stopOpacity="0.16" />
                <stop offset="1" stopColor={c} stopOpacity="0" />
              </radialGradient>
            ))}
            <linearGradient id="sl-socket" x1="0" x2="1">
              <stop offset="0" stopColor="#0d1a14" />
              <stop offset="0.45" stopColor="#3a4d42" />
              <stop offset="1" stopColor="#0d1a14" />
            </linearGradient>
          </defs>

          {/* 두 가닥을 꼰 전선 */}
          <path d={wire} className="lights__wire" />
          <path d={wire} className="lights__wire-twist" />

          {/* 전선을 건 고리 */}
          {anchors.map((x) => (
            <g key={x} transform={`translate(${x} ${ANCHOR_Y})`}>
              <path d="M0-6V-1.5a2.4 2.4 0 1 0 2.4 2.4" className="lights__hook" />
            </g>
          ))}

          {bulbs.map((b, i) => {
            const c = colors[i];
            return (
              <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.tilt}) scale(${size.scale})`}>
                <motion.g
                  className="bulb"
                  data-bulb={i}
                  style={{ originX: 0.5, originY: 0 }}
                  whileHover={{ rotate: [0, 14, -10, 6, 0], transition: { duration: 0.8 } }}
                  onClick={() => onBulb(i)}
                >
                  <circle className="bulb__glow" cx="0" cy="18" r="24" fill={`url(#sl-glow-${c})`} style={{ '--i': i }} />
                  <path d={GLASS} fill={`url(#sl-glass-${c})`} />
                  <ellipse cx="-2.3" cy="14" rx="1.1" ry="3.6" fill="#fff" opacity="0.6" transform="rotate(14 -2.3 14)" />
                  <rect x="-3.5" y="-1" width="7" height="9.5" rx="1.4" fill="url(#sl-socket)" />
                  <path d="M-3.5 2.6H3.5M-3.5 5.4H3.5" stroke="#fff" strokeOpacity="0.12" strokeWidth="0.7" />
                  <circle cx="0" cy="-0.6" r="2" fill="#0d1a14" />
                  {/* 손가락으로 누르기 쉽게 보이지 않는 넓은 영역 */}
                  <circle cx="0" cy="14" r="13" fill="transparent" />
                </motion.g>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
