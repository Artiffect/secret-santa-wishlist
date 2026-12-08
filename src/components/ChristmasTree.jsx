import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import { burst } from './Confetti.jsx';
import { LIGHT_COLORS } from '../data/lightColors.js';
import { playLight, playStar } from '../lib/sound.js';
import treeArt from '../assets/christmas-tree.webp';
import './ChristmasTree.css';

const CX = 150; // viewBox 300 × 432 (treeArt 694×999 비율과 일치)

// 전나무 일러스트 가지 윤곽에 맞춰 5줄의 전구 선을 자연스럽게 늘어뜨린다.
const STRINGS = [
  { x1: 126, y1: 126, x2: 174, y2: 118, sag: 7, count: 3 },
  { x1: 104, y1: 180, x2: 198, y2: 168, sag: 10, count: 5 },
  { x1: 80, y1: 238, x2: 222, y2: 222, sag: 13, count: 7 },
  { x1: 68, y1: 296, x2: 234, y2: 282, sag: 15, count: 8 },
  { x1: 42, y1: 356, x2: 256, y2: 342, sag: 16, count: 9 },
];

// 2차 베지어(제어점 = 두 끝의 가운데 + 2·sag) 위의 점
const pointOn = (s, k) => {
  const cx = (s.x1 + s.x2) / 2;
  const cy = (s.y1 + s.y2) / 2 + 2 * s.sag;
  const u = 1 - k;
  return {
    x: u * u * s.x1 + 2 * u * k * cx + k * k * s.x2,
    y: u * u * s.y1 + 2 * u * k * cy + k * k * s.y2,
  };
};

const swoopPath = (s) =>
  `M${s.x1} ${s.y1}Q${(s.x1 + s.x2) / 2} ${(s.y1 + s.y2) / 2 + 2 * s.sag} ${s.x2} ${s.y2}`;

const LIGHTS = STRINGS.flatMap((s) =>
  Array.from({ length: s.count }, (_, j) => pointOn(s, (j + 0.5) / s.count)),
);

// 꼭대기 별: 일러스트 정점(150, 42)에 자연스럽게 얹히도록 배치
const STAR = { x: CX, y: 39, outer: 24, inner: 9.5 };
const starPoint = (i, r) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return [STAR.x + r * Math.cos(a), STAR.y + r * Math.sin(a)];
};
const STAR_FACETS = Array.from({ length: 5 }, (_, arm) => {
  const tip = starPoint(arm * 2, STAR.outer);
  const before = starPoint(arm * 2 - 1, STAR.inner);
  const after = starPoint(arm * 2 + 1, STAR.inner);
  const c = [STAR.x, STAR.y];
  const poly = (...p) => p.map((q) => q.map((n) => n.toFixed(1)).join(',')).join(' ');
  return { light: poly(c, before, tip), dark: poly(c, tip, after) };
});

const initialColors = () => LIGHTS.map((_, i) => (i * 7 + (i % 3)) % LIGHT_COLORS.length);

export default function ChristmasTree() {
  const { t } = useI18n();
  const [scope, animate] = useAnimate();
  const [colors, setColors] = useState(initialColors);
  const [spins, setSpins] = useState(0);
  const [bubble, setBubble] = useState(false);
  const bubbleTimer = useRef();

  useEffect(() => () => clearTimeout(bubbleTimer.current), []);

  // origin에서 가까운 전구부터 차례로 밝아지는 물결
  const wave = (origin) => {
    LIGHTS.forEach((light, i) => {
      const distance = Math.hypot(light.x - origin.x, light.y - origin.y);
      animate(
        `[data-light="${i}"]`,
        { scale: [1, 1.9, 1] },
        { delay: distance / 460, duration: 0.6, ease: 'easeOut' },
      );
    });
  };

  const onLight = (index) => {
    playLight((colors[index] + 1) % LIGHT_COLORS.length);
    setColors((prev) => prev.map((c, i) => (i === index ? (c + 1) % LIGHT_COLORS.length : c)));
    wave(LIGHTS[index]);
  };

  const onStar = (e) => {
    playStar();
    setSpins((s) => s + 1);
    setBubble(true);
    clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble(false), 1800);
    wave(STAR);
    const rect = e.currentTarget.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: 36, power: 0.65 });
  };

  return (
    <div className="tree-wrap">
      <div className="tree">
        <img
          className="tree__art"
          src={treeArt}
          alt=""
          width="694"
          height="999"
          decoding="async"
          draggable={false}
        />

        <svg ref={scope} className="tree__overlay" viewBox="0 0 300 432" aria-hidden="true">
          <defs>
            {LIGHT_COLORS.map((c, i) => (
              <radialGradient key={c} id={`glow-${i}`}>
                <stop offset="0" stopColor={c} stopOpacity="0.95" />
                <stop offset="0.35" stopColor={c} stopOpacity="0.42" />
                <stop offset="1" stopColor={c} stopOpacity="0" />
              </radialGradient>
            ))}
            <radialGradient id="star-glow">
              <stop offset="0" stopColor="#fff1c4" stopOpacity="0.88" />
              <stop offset="0.42" stopColor="#ffd98f" stopOpacity="0.28" />
              <stop offset="1" stopColor="#ffd98f" stopOpacity="0" />
            </radialGradient>
          </defs>

          {STRINGS.map((s, i) => (
            <path key={i} className="tree__wire" d={swoopPath(s)} />
          ))}

          {LIGHTS.map((light, i) => (
            <g
              key={i}
              className="tree__light"
              data-light={i}
              style={{ '--d': `${(i * -0.53).toFixed(2)}s` }}
              onClick={() => onLight(i)}
            >
              <circle
                className="tree__light-glow"
                cx={light.x}
                cy={light.y}
                r="13"
                fill={`url(#glow-${colors[i]})`}
              />
              <circle cx={light.x} cy={light.y} r="2.8" fill={LIGHT_COLORS[colors[i]]} />
              <circle cx={light.x - 0.8} cy={light.y - 0.8} r="1.15" fill="#fff" opacity="0.9" />
            </g>
          ))}

          <circle className="tree__star-glow" cx={STAR.x} cy={STAR.y} r="40" fill="url(#star-glow)" />
          <motion.g
            className="tree__star"
            onClick={onStar}
            animate={{ rotate: spins * 360 }}
            transition={{ type: 'spring', stiffness: 90, damping: 14 }}
            whileHover={{ scale: 1.12 }}
          >
            {STAR_FACETS.map((f, i) => (
              <g key={i}>
                <polygon points={f.light} fill="#fff3c9" />
                <polygon points={f.dark} fill="#c99638" />
              </g>
            ))}
          </motion.g>
        </svg>
      </div>

      <AnimatePresence>
        {bubble && (
          <motion.p
            className="tree__bubble"
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {t('tree.star')}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
