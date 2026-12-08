import { useEffect, useRef } from 'react';
import './Snowfall.css';

const MAX_TRAIL = 240; // 포인터를 따라 생긴 눈송이 최대 개수
const EMIT_DISTANCE = 9; // 포인터가 이만큼(px) 움직일 때마다 눈을 뿌린다

// 가장자리가 부드러운 눈송이 한 장을 미리 그려 두고 크기만 바꿔 찍는다.
function makeSprite() {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const g = sprite.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return sprite;
}

// 화면 전체의 눈. 깊이(z)가 클수록 크고 빠르고 흐릿하게 그려 원근감을 준다.
// 포인터(마우스·손가락)가 지나간 자리에서도 눈송이가 생겨나 떨어진다.
export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const sprite = makeSprite();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let wind = 0;
    let targetWind = 0;
    let frame = 0;
    let last = null; // 마지막으로 눈을 뿌린 포인터 위치
    const ambient = [];
    let trail = [];

    const ambientFlake = (anywhere) => {
      const z = Math.random() ** 1.7;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -12,
        z,
        vx: 0,
        vy: 0.25 + z * 1.15,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + z * 0.6,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.round(Math.min(200, (width * height) / 7500) * (reduceMotion ? 0.3 : 1));
      while (ambient.length < target) ambient.push(ambientFlake(true));
      ambient.length = target;
    };

    const emit = (x, y, count, spread, push = { x: 0, y: 0 }) => {
      for (let i = 0; i < count; i++) {
        const z = 0.45 + Math.random() * 0.55;
        trail.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.6,
          z,
          vx: push.x * (0.3 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.6,
          vy: push.y * 0.2 + 0.2 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.55 + z * 0.4,
          age: 0,
        });
      }
      if (trail.length > MAX_TRAIL) trail = trail.slice(trail.length - MAX_TRAIL);
    };

    const onMove = (x, y) => {
      if (!last) {
        last = { x, y };
        return;
      }
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      targetWind = Math.max(-1.4, Math.min(1.4, targetWind + dx * 0.01));
      if (dist < EMIT_DISTANCE || reduceMotion) return;
      emit(x, y, Math.min(3, Math.ceil(dist / 14)), 22, { x: dx / dist, y: dy / dist });
      last = { x, y };
    };

    const onPointerMove = (e) => onMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const touch = e.touches[0];
      if (touch) onMove(touch.clientX, touch.clientY);
    };
    const onPointerDown = (e) => {
      last = { x: e.clientX, y: e.clientY };
      if (!reduceMotion) emit(e.clientX, e.clientY, 10, 30, { x: 0, y: -2 });
    };

    const draw = (f, drift) => {
      f.phase += 0.008 + f.z * 0.006;
      f.x += f.vx + Math.sin(f.phase) * (0.2 + f.z * 0.35) + wind * (0.3 + f.z);
      f.y += f.vy * drift;
      const size = (1.6 + f.z * 5.2) * (f.z > 0.82 ? 1.5 : 1);
      ctx.globalAlpha = f.alpha * (f.z > 0.82 ? 0.55 : 1);
      ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
    };

    const tick = () => {
      wind += (targetWind - wind) * 0.03;
      targetWind *= 0.985;
      ctx.clearRect(0, 0, width, height);
      const drift = reduceMotion ? 0.35 : 1;

      for (const f of ambient) {
        draw(f, drift);
        if (f.y > height + 12) Object.assign(f, ambientFlake(false));
        if (f.x > width + 12) f.x = -12;
        if (f.x < -12) f.x = width + 12;
      }

      trail = trail.filter((f) => f.y < height + 12 && f.x > -24 && f.x < width + 24);
      for (const f of trail) {
        f.age += 1;
        f.vx *= 0.97; // 처음엔 포인터 방향으로 밀리다가 점점 곧게 떨어진다
        f.vy = Math.min(f.vy + 0.012, 0.3 + f.z * 1.2);
        const fadeIn = Math.min(1, f.age / 12);
        const base = f.alpha;
        f.alpha = base * fadeIn;
        draw(f, drift);
        f.alpha = base;
      }

      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
}
