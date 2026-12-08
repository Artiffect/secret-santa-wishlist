import { useId, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext.jsx';
import ItemArt from './ItemArt.jsx';
import { shade, tint } from '../lib/color.js';
import './GiftBox.css';

const EASE_OUT = [0.16, 1, 0.3, 1];

/* ---------- 입체 상자 모양 ---------- */

const K = 0.9; // 뒤쪽 모서리가 원근 때문에 줄어드는 비율
const LID_OVERHANG = 4; // 뚜껑이 몸통보다 튀어나온 폭
const LID_H = 18; // 뚜껑 옆면 높이
const LID_RISE = 7; // 뚜껑 윗면이 몸통 윗면보다 올라온 정도
const RIB = 12; // 리본 폭

const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const pts = (list) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

// 위에서 살짝 내려다본 직육면체 한 덩어리(몸통 또는 뚜껑).
// sx: 뒤쪽 모서리가 옆으로 밀린 정도. 양수면 오른쪽 옆면이, 음수면 왼쪽 옆면이 보인다.
function block(x0, w, top, h, sx, depth) {
  const cx = x0 + w / 2;
  const hw = (w / 2) * K;
  const FL = [x0, top];
  const FR = [x0 + w, top];
  const BL = [cx + sx - hw, top - depth];
  const BR = [cx + sx + hw, top - depth];
  // 윗면 위의 점: u는 왼→오, v는 앞→뒤
  const at = (u, v) => lerpPt(lerpPt(FL, FR, u), lerpPt(BL, BR, u), v);
  const front = [FL, FR, [FR[0], top + h], [FL[0], top + h]];
  let side = null;
  if (BR[0] > FR[0]) side = { ft: FR, bt: BR };
  else if (BL[0] < FL[0]) side = { ft: FL, bt: BL };
  if (side) {
    side.fb = [side.ft[0], top + h];
    side.bb = [side.bt[0], side.bt[1] + h * K];
    // 옆면 위의 점: d는 앞→뒤, k는 위→아래
    side.at = (d, k) => lerpPt(lerpPt(side.ft, side.bt, d), lerpPt(side.fb, side.bb, d), k);
    side.poly = [side.ft, side.bt, side.bb, side.fb];
  }
  return { FL, FR, BL, BR, at, front, side, top: [FL, FR, BR, BL] };
}

function buildGeometry(box, sideDir) {
  const { w: W, h: H } = box;
  const T = Math.min(W * 0.27, 30);
  const sx = sideDir * W * 0.16;
  const body = block(0, W, 0, H, sx, T);
  const lidW = W + LID_OVERHANG * 2;
  const lid = block(-LID_OVERHANG, lidW, -LID_RISE, LID_H, sx * (lidW / W), T + 2);
  const knot = lid.at(0.5, 0.5);
  const bs = Math.min(1.2, Math.max(0.85, W / 112));
  const lipBottom = -LID_RISE + LID_H;

  // 리본 띠: 앞뒤로 가는 띠(u 고정), 좌우로 가는 띠(v 고정)
  const uq = RIB / 2 / lidW;
  const vq = RIB / (1.6 * W);

  const all = [...body.front, ...body.top, ...lid.front, ...lid.top];
  if (body.side) all.push(...body.side.poly);
  if (lid.side) all.push(...lid.side.poly);
  all.push([knot[0] - 40 * bs, knot[1] - 31 * bs], [knot[0] + 40 * bs, knot[1]]);
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1])) - 4;
  const maxY = H + 9;
  const sw = maxX - minX;
  const sh = maxY - minY;
  const fx = (x) => ((x - minX) / sw) * 100;
  const fy = (y) => ((y - minY) / sh) * 100;
  const opening = body.at(0.5, 0.45);

  return {
    W,
    H,
    T,
    sx,
    body,
    lid,
    knot,
    bs,
    lipBottom,
    uq,
    vq,
    viewBox: `${minX.toFixed(2)} ${minY.toFixed(2)} ${sw.toFixed(2)} ${sh.toFixed(2)}`,
    sw,
    sh,
    // 뚜껑 회전 중심(무대 대비 비율)
    origin: [fx(lid.at(0.5, 0)[0]) / 100, fy(-LID_RISE + LID_H / 2) / 100],
    lift: (9 / sh) * 100,
    backX: ((sx * 0.8) / sw) * 100,
    backY: (-18 / sh) * 100,
    backTilt: sideDir === 0 ? 5 : -sideDir * 8,
    // 안의 물건이 올라오는 자리
    peek: { left: fx(opening[0]), bottom: 100 - fy(opening[1] + 12) },
    glowBottom: 100 - fy(opening[1] + 6),
  };
}

/* ---------- 그림 조각 ---------- */

function Patterns({ id, item }) {
  const { wrap, ribbon } = item;
  if (item.pattern === 'plaid') {
    // 플란넬 체크: 어두운 굵은 줄 + 리본색 가는 줄
    return (
      <pattern id={`${id}-pat`} width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill={wrap} />
        <rect width="24" height="8" fill={shade(wrap, 0.4)} opacity="0.5" />
        <rect width="8" height="24" fill={shade(wrap, 0.4)} opacity="0.5" />
        <rect y="15" width="24" height="1.2" fill={ribbon} opacity="0.5" />
        <rect x="15" width="1.2" height="24" fill={ribbon} opacity="0.5" />
        <rect y="19.5" width="24" height="0.7" fill="#000" opacity="0.22" />
        <rect x="19.5" width="0.7" height="24" fill="#000" opacity="0.22" />
      </pattern>
    );
  }
  if (item.pattern === 'snowflake') {
    // 눈꽃과 작은 열매 무늬가 찍힌 크림색 종이
    const flake = (x, y) => (
      <g transform={`translate(${x} ${y})`} stroke={ribbon} strokeWidth="0.9" strokeLinecap="round" opacity="0.55">
        {[0, 60, 120].map((a) => (
          <line key={a} x1="-3.6" x2="3.6" transform={`rotate(${a})`} />
        ))}
      </g>
    );
    return (
      <pattern id={`${id}-pat`} width="26" height="26" patternUnits="userSpaceOnUse">
        <rect width="26" height="26" fill={wrap} />
        {flake(6.5, 6.5)}
        {flake(19.5, 19.5)}
        <circle cx="19.5" cy="6.5" r="1.2" fill="#8e1f2c" opacity="0.42" />
        <circle cx="6.5" cy="19.5" r="1.2" fill="#8e1f2c" opacity="0.42" />
      </pattern>
    );
  }
  // 엠보싱 금박: 마름모 결
  return (
    <pattern id={`${id}-pat`} width="10" height="10" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill={wrap} />
      <path d="M5 0 10 5 5 10 0 5Z" fill="none" stroke="#fff6dc" strokeWidth="0.5" opacity="0.32" />
      <path d="M5 0.8 9.2 5" fill="none" stroke="#000" strokeWidth="0.5" opacity="0.08" />
    </pattern>
  );
}

function Bow({ g, ribbon, id }) {
  const [cx, cy] = g.knot;
  // 매듭에서 뚜껑 앞면 아래까지 늘어지는 꼬리 길이
  const d = g.lipBottom - cy - 3;
  const back = shade(ribbon, 0.22);
  const inner = shade(ribbon, 0.48);
  const hi = tint(ribbon, 0.5);
  const loop = (
    <>
      <path d="M-2-2C-6-22-22-30-26-22-28-15-14-6-2-2Z" fill={back} />
      <path d="M-2-1C-12-18-34-24-38-12-41-2-24 3-2 2Z" fill={`url(#${id}-bow)`} />
      <path d="M-5-2C-13-11-26-15-30-10-27-6-16-3-5-2Z" fill={inner} opacity="0.85" />
      <path d="M-9-9C-17-17-28-19-34-14" fill="none" stroke={hi} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
    </>
  );
  return (
    <g className="gift__bow" transform={`translate(${cx} ${cy})`}>
      <path
        d={`M-3 2C-6 ${d * 0.35}-9 ${d * 0.65}-14 ${d}L-9.5 ${d - 4}-6 ${d + 1}C-3 ${d * 0.6}-1 ${d * 0.3} 1 3Z`}
        fill={shade(ribbon, 0.12)}
      />
      <path
        d={`M3 2C7 ${d * 0.3} 11 ${d * 0.6} 15 ${d - 2}L10.5 ${d - 5} 7.5 ${d + 0.5}C5 ${d * 0.55} 3 ${d * 0.3}-1 3Z`}
        fill={shade(ribbon, 0.2)}
      />
      <g transform={`scale(${g.bs})`}>
        {loop}
        <g transform="scale(-1 1)">{loop}</g>
        <rect x="-5.5" y="-5" width="11" height="9.5" rx="3.6" fill={`url(#${id}-bow)`} stroke={shade(ribbon, 0.35)} strokeWidth="0.6" />
        <path d="M-2.5-3.2C-1 0-1 1.5-2.6 3.6M2.4-3.4C1.2-.6 1.4 1.4 2.8 3.4" fill="none" stroke={shade(ribbon, 0.3)} strokeWidth="0.6" opacity="0.7" />
      </g>
    </g>
  );
}

// 뚜껑 또는 몸통의 겉면(정면·옆면) + 리본
function Faces({ b, top, h, g, id, onTop }) {
  const lidW = b.FR[0] - b.FL[0];
  const cx = (b.FL[0] + b.FR[0]) / 2;
  const half = RIB / 2;
  const sideBand = b.side && [b.side.at(0.5 - g.vq, 0), b.side.at(0.5 + g.vq, 0), b.side.at(0.5 + g.vq, 1), b.side.at(0.5 - g.vq, 1)];
  return (
    <>
      {b.side && (
        <>
          <polygon points={pts(b.side.poly)} fill={`url(#${id}-pat)`} />
          <polygon points={pts(sideBand)} fill={`url(#${id}-ribH)`} />
          <polygon points={pts(b.side.poly)} fill="#000" opacity="0.34" />
        </>
      )}
      <polygon points={pts(b.front)} fill={`url(#${id}-pat)`} />
      <polygon points={pts(b.front)} fill={`url(#${id}-shadeFront)`} />
      <rect x={cx - half} y={top} width={RIB} height={h} fill={`url(#${id}-ribV)`} />
      {onTop && (
        <>
          <polygon points={pts(b.top)} fill={`url(#${id}-pat)`} />
          <polygon points={pts(b.top)} fill="#fff" opacity="0.12" />
          <polygon
            points={pts([b.at(0.5 - g.uq, 0), b.at(0.5 + g.uq, 0), b.at(0.5 + g.uq, 1), b.at(0.5 - g.uq, 1)])}
            fill={`url(#${id}-ribV)`}
          />
          <polygon
            points={pts([b.at(0, 0.5 - g.vq), b.at(1, 0.5 - g.vq), b.at(1, 0.5 + g.vq), b.at(0, 0.5 + g.vq)])}
            fill={`url(#${id}-ribH)`}
          />
          {/* 윗면 앞 모서리에 걸리는 빛 */}
          <line x1={b.FL[0]} y1={b.FL[1]} x2={b.FR[0]} y2={b.FR[1]} stroke="#fff" strokeWidth="0.9" opacity="0.38" />
        </>
      )}
      {lidW > 0 && (
        <line x1={b.FL[0]} y1={top + h} x2={b.FR[0]} y2={top + h} stroke="#000" strokeWidth="0.8" opacity="0.3" />
      )}
    </>
  );
}

/* ---------- 눈 ---------- */

// 상자 밑동 모서리에 쌓인 작은 눈더미 (가운데가 봉긋한 낮은 언덕 두 개가 겹친 모양)
function snowLump(cx, base, w, h) {
  return `M${cx - w / 2} ${base}C${cx - w * 0.38} ${base - h * 0.9} ${cx - w * 0.12} ${base - h} ${cx + w * 0.02} ${base - h * 0.78}C${cx + w * 0.16} ${base - h * 1.05} ${cx + w * 0.4} ${base - h * 0.7} ${cx + w / 2} ${base}Z`;
}

/* ---------- 움직임 ---------- */

// 상자 전체: 열릴 때 한 번 들썩이고, 닫힌 상자에 마우스를 올리면 흔들린다.
const boxVariants = {
  closed: { rotate: 0, y: 0 },
  open: { rotate: [0, -6, 6, -4, 3, 0], y: 0, transition: { duration: 0.45 } },
  hover: { rotate: [0, -4, 4, -2, 2, 0], y: -5, transition: { duration: 0.6 } },
  hoverOpen: { y: -3 },
};

// 뚜껑: 마우스를 올리면 살짝 들리고, 열리면 위로 들렸다가 상자 뒤에 비스듬히 세워진다.
// (상자 뒤로 넘어가는 순간은 GiftBox.css의 z-index 전환이 맡는다)
// 값은 상자 그림 전체 크기 대비 %라서 화면 배율이 바뀌어도 비율이 유지된다.
const lidVariants = {
  closed: { x: '0%', y: '0%', rotate: 0, scale: 1 },
  hover: (g) => ({ y: `${-g.lift}%`, rotate: -3, transition: { duration: 0.35, ease: EASE_OUT } }),
  open: (g) => ({
    x: `${g.backX}%`,
    y: `${g.backY}%`,
    rotate: g.backTilt,
    scale: 0.94,
    transition: { delay: 0.3, type: 'spring', stiffness: 170, damping: 14 },
  }),
};

// 안에 든 아이템: 열리면 위로 떠오른다. (% = 일러스트 높이 기준)
const peekVariants = {
  closed: { y: '25%', scale: 0.4, opacity: 0 },
  open: { y: '-150%', scale: 1, opacity: 1, transition: { delay: 0.45, type: 'spring', stiffness: 200, damping: 14 } },
  hoverOpen: { y: '-162%', transition: { duration: 0.4, ease: EASE_OUT } },
};

// 세 상자를 가운데에서 내려다보는 원근: 왼쪽 상자는 오른쪽 옆면, 오른쪽 상자는 왼쪽 옆면이 보인다.
const SIDE_BY_INDEX = [1, 0, -1];

export default function GiftBox({ item, index, isOpen, spotlit, onOpen, buttonRef }) {
  const { t } = useI18n();
  const id = `gift${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const g = useMemo(() => buildGeometry(item.box, SIDE_BY_INDEX[index] ?? 0), [item.box, index]);
  const { wrap, ribbon } = item;
  const classes = ['gift', isOpen && 'is-open', spotlit && 'is-spotlit'].filter(Boolean).join(' ');
  const tag = isOpen ? t(`items.${item.id}.short`) : t('box.label', { n: index + 1 });
  const { body, lid } = g;
  // 눈에 닿는 밑동 그림자 범위: 정면과 보이는 옆면
  const baseXs = [...body.front.map((p) => p[0]), ...(body.side ? body.side.poly.map((p) => p[0]) : [])];
  const bankX = [Math.min(...baseXs) - 12, Math.max(...baseXs) + 12];

  // 열린 상자 안 습자지: 뾰족뾰족 접힌 종이 두 겹
  const tissue = (lift, seed) => {
    const peaks = [];
    for (let i = 0; i <= 8; i++) {
      const u = 0.06 + (0.88 * i) / 8;
      const [x, y] = body.at(u, 0.42);
      peaks.push([x, y - (i % 2 ? 3 : lift + ((i * seed) % 5))]);
    }
    return [body.at(0.06, 0), ...peaks, body.at(0.94, 0)];
  };

  return (
    <div className="gift-slot">
      <motion.button
        ref={buttonRef}
        type="button"
        className={classes}
        style={{ '--sw': g.sw, '--sh': g.sh }}
        aria-label={t('box.ariaOpen', { n: index + 1 })}
        aria-haspopup="dialog"
        onClick={() => onOpen(index)}
        variants={boxVariants}
        initial={false}
        animate={isOpen ? 'open' : 'closed'}
        whileHover={isOpen ? 'hoverOpen' : 'hover'}
        whileTap={{ scale: 0.96 }}
      >
        <span className="gift__glow" style={{ bottom: `${g.glowBottom}%` }} />

        {/* 바닥 그림자와 상자 안쪽 */}
        <svg className="gift__art gift__art--back" viewBox={g.viewBox} aria-hidden="true">
          <defs>
            <filter id={`${id}-blur`} x="-30%" y="-100%" width="160%" height="300%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
            <radialGradient id={`${id}-shadow`}>
              <stop offset="0" stopColor="#1a2442" stopOpacity="0.7" />
              <stop offset="1" stopColor="#1a2442" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-inside`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={shade(wrap, 0.45)} />
              <stop offset="1" stopColor={shade(wrap, 0.82)} />
            </linearGradient>
          </defs>
          {/* 눈 바닥에 드리운 그림자: 오른쪽 뒤로 옅게 눕고, 밑동에는 진하게 붙는다 */}
          <polygon
            points={pts([
              [bankX[0] + 16, g.H],
              [bankX[1] - 8, g.H],
              [bankX[1] + 10, g.H - 12],
              [bankX[0] + 34, g.H - 12],
            ])}
            fill="#2a3660"
            opacity="0.28"
            filter={`url(#${id}-blur)`}
          />
          <ellipse cx={(bankX[0] + bankX[1]) / 2} cy={g.H} rx={(bankX[1] - bankX[0]) / 2 - 6} ry="4.5" fill={`url(#${id}-shadow)`} />
          <polygon points={pts(body.top)} fill={`url(#${id}-inside)`} stroke={tint(wrap, 0.2)} strokeWidth="1.2" />
          <polygon points={pts(tissue(9, 3))} fill="#e3d7bf" />
          <polygon points={pts(tissue(12, 7).map(([x, y]) => [x + 3, y + 1]))} fill="#f6f0e2" />
        </svg>

        <motion.span className="gift__peek" variants={peekVariants} style={{ left: `${g.peek.left}%`, bottom: `${g.peek.bottom}%` }}>
          <ItemArt id={item.id} />
        </motion.span>

        {/* 몸통 겉면 */}
        <svg className="gift__art gift__art--body" viewBox={g.viewBox} aria-hidden="true">
          <defs>
            <Patterns id={id} item={item} />
            <linearGradient id={`${id}-shadeFront`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.07" />
              <stop offset="0.55" stopColor="#000" stopOpacity="0.06" />
              <stop offset="1" stopColor="#000" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`${id}-ribV`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor={shade(ribbon, 0.3)} />
              <stop offset="0.28" stopColor={ribbon} />
              <stop offset="0.5" stopColor={tint(ribbon, 0.38)} />
              <stop offset="0.72" stopColor={ribbon} />
              <stop offset="1" stopColor={shade(ribbon, 0.3)} />
            </linearGradient>
            <linearGradient id={`${id}-ribH`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={shade(ribbon, 0.3)} />
              <stop offset="0.28" stopColor={ribbon} />
              <stop offset="0.5" stopColor={tint(ribbon, 0.38)} />
              <stop offset="0.72" stopColor={ribbon} />
              <stop offset="1" stopColor={shade(ribbon, 0.3)} />
            </linearGradient>
            <linearGradient id={`${id}-lump`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#e3e8f1" />
            </linearGradient>
            <linearGradient id={`${id}-contact`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#121a33" stopOpacity="0" />
              <stop offset="1" stopColor="#121a33" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id={`${id}-lidShadow`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#000" stopOpacity="0.38" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </linearGradient>
            {item.pattern === 'foil' && (
              <linearGradient id={`${id}-sheen`} x1="0" x2="1" y1="0" y2="1">
                <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.48" stopColor="#fff8e4" stopOpacity="0.38" />
                <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            )}
          </defs>
          <Faces b={body} top={0} h={g.H} g={g} id={id} />
          {item.pattern === 'foil' && <polygon points={pts(body.front)} fill={`url(#${id}-sheen)`} />}
          {/* 뚜껑이 몸통에 드리운 그림자 (열리면 사라짐) */}
          <rect className="gift__lid-shadow" x="0" y={g.lipBottom} width={g.W} height="7" fill={`url(#${id}-lidShadow)`} />
          {/* 상자 밑동을 덮은 눈 둔덕 */}
          {/* 눈에 닿는 밑동이 살짝 어두워진다 */}
          <rect x={bankX[0] + 12} y={g.H - 12} width={bankX[1] - bankX[0] - 24} height="12" fill={`url(#${id}-contact)`} />
          {/* 모서리에 쌓인 눈: 바닥 눈과 같은 색으로 이어진다 */}
          <path d={snowLump(bankX[0] + 16, g.H + 1.5, 40, 6)} fill={`url(#${id}-lump)`} />
          <path d={snowLump(bankX[1] - 18, g.H + 1.5, 30, 4.5)} fill={`url(#${id}-lump)`} />
        </svg>

        {/* 뚜껑과 리본 매듭 */}
        <motion.svg
          className="gift__art gift__art--lid"
          viewBox={g.viewBox}
          aria-hidden="true"
          custom={g}
          variants={lidVariants}
          style={{ originX: g.origin[0], originY: g.origin[1] }}
        >
          <defs>
            <radialGradient id={`${id}-bow`} cx="0.45" cy="0.35" r="0.75">
              <stop offset="0" stopColor={tint(ribbon, 0.3)} />
              <stop offset="0.55" stopColor={ribbon} />
              <stop offset="1" stopColor={shade(ribbon, 0.28)} />
            </radialGradient>
          </defs>
          <Faces b={lid} top={-LID_RISE} h={LID_H} g={g} id={id} onTop />
          {item.pattern === 'foil' && <polygon points={pts(lid.front)} fill={`url(#${id}-sheen)`} />}
          <Bow g={g} ribbon={ribbon} id={id} />
        </motion.svg>
      </motion.button>

      <span className="gift-tag">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={tag}
            className="gift-tag__text"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {tag}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  );
}
