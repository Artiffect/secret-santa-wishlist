import { useEffect, useRef } from 'react';
import './Confetti.css';

// 금박·크림·크랜베리·상록색 박 조각. 뒤집히며 빛을 받는 것처럼 보이게 세로 폭을 cos로 바꾼다.
const COLORS = ['#d4b26a', '#ead7a4', '#f5efe3', '#9b2533', '#2f6b52', '#d4b26a'];

let burstImpl = () => {};

// 화면 좌표 (x, y)에서 박 조각을 터뜨린다. <Confetti />가 화면에 있어야 동작한다.
export function burst(x, y, options) {
  burstImpl(x, y, options);
}

export default function Confetti() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let particles = [];
    let frame = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const loop = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter((p) => p.life > 0);

      for (const p of particles) {
        p.vy = p.vy * 0.98 + 0.12;
        p.vx *= 0.97;
        p.x += p.vx + Math.sin(p.flip * 0.5) * 0.4;
        p.y += p.vy;
        p.rot += p.vr;
        p.flip += p.vf;
        p.life -= 1;

        const face = Math.cos(p.flip);
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / 35);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, face);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        // 정면을 향할 때 살짝 밝게: 금박이 빛을 받는 느낌
        if (face > 0.7) {
          ctx.globalAlpha *= (face - 0.7) * 1.6;
          ctx.fillStyle = '#fffaf0';
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      frame = particles.length ? requestAnimationFrame(loop) : null;
    };

    burstImpl = (x, y, { count = 60, power = 1 } = {}) => {
      const total = reduceMotion ? Math.round(count / 4) : count;
      for (let i = 0; i < total; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
        const speed = (3 + Math.random() * 6.5) * power;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 4 + Math.random() * 5,
          h: 7 + Math.random() * 7,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.12,
          flip: Math.random() * Math.PI,
          vf: 0.08 + Math.random() * 0.14,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          life: 90 + Math.random() * 50,
        });
      }
      if (!frame) frame = requestAnimationFrame(loop);
    };

    resize();
    window.addEventListener('resize', resize);
    return () => {
      burstImpl = () => {};
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="confetti" aria-hidden="true" />;
}
