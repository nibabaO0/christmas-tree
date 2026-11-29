/**
 * intro.js · 进场动画（圣诞 + 爱心）
 * -------------------------------------------------------------
 * Canvas 绘制：圣诞雪花飘落 + 爱心粒子从四周向中心汇聚，
 * 配合中心爱心绽放与文字淡入。约 2.6s 后自动淡出并移除，
 * 只播放一次（用 sessionStorage 记住，刷新不再播）。
 * 尊重 prefers-reduced-motion：直接跳过。
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

/** 通用 Q 版娃娃头简笔（进场动画专用，圆脸 + 帽色 + 豆豆眼） */
const INTRO_DOLL_HATS = ['#E8697A', '#2A6B47', '#F5C451', '#A8D8C8', '#C88A3D', '#B8845A', '#FFF6E6', '#F4A6C0'];
function introDoll(ctx, x, y, size, hat, rot, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const r = size * 0.5;
  ctx.fillStyle = '#FFF6E6';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.moveTo(-r * 1.05, -r * 0.3);
  ctx.lineTo(0, -r * 1.65);
  ctx.lineTo(r * 1.05, -r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath();
  ctx.arc(0, -r * 1.65, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3A241E';
  ctx.beginPath();
  ctx.arc(-r * 0.32, r * 0.14, Math.max(0.7, r * 0.11), 0, TAU);
  ctx.arc(r * 0.32, r * 0.14, Math.max(0.7, r * 0.11), 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** 画一颗爱心路径 */
function heartPath(ctx, x, y, size, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size / 120, size / 120);
  ctx.beginPath();
  ctx.moveTo(60, 104);
  ctx.bezierCurveTo(60, 104, 6, 68, 6, 36);
  ctx.bezierCurveTo(6, 18, 20, 6, 38, 6);
  ctx.bezierCurveTo(49, 6, 57, 12, 60, 20);
  ctx.bezierCurveTo(63, 12, 71, 6, 82, 6);
  ctx.bezierCurveTo(100, 6, 114, 18, 114, 36);
  ctx.bezierCurveTo(114, 68, 60, 104, 60, 104);
  ctx.closePath();
  ctx.restore();
}

export function playIntro({ overlay, canvas, reduceMotion }) {
  // reduced-motion 或直接移除
  if (reduceMotion) { overlay?.remove(); return Promise.resolve(); }

  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const cx = W / 2, cy = H / 2;
  const COLORS = ['#FFFFFF', '#FFF3D4', '#FF8FA3', '#F4C95D', '#E8C46A', '#EF476F'];

  // 雪花：从顶部飘落
  const flakes = Array.from({ length: 70 }, () => ({
    x: rand(0, W), y: rand(-H, 0),
    r: rand(1.2, 3.6),
    vy: rand(0.04, 0.14),
    drift: rand(-0.03, 0.03),
    phase: rand(0, TAU),
    color: Math.random() < 0.7 ? '#FFFFFF' : '#FFF3D4',
  }));

  // 爱心粒子：从四周向中心汇聚
  const hearts = Array.from({ length: 26 }, () => {
    const angle = rand(0, TAU);
    const dist = rand(Math.min(W, H) * 0.35, Math.max(W, H) * 0.62);
    return {
      x0: cx + Math.cos(angle) * dist,
      y0: cy + Math.sin(angle) * dist,
      size: rand(10, 26),
      rot0: rand(0, TAU),
      spin: rand(-0.004, 0.004),
      delay: rand(0, 0.4),
      color: COLORS[(Math.random() * COLORS.length) | 0],
    };
  });

  // 迷你娃娃：与爱心同轨汇聚（6–8 个，14–22px）
  const dolls = hearts.slice(0, 7).map((h, i) => ({
    ...h,
    size: rand(14, 22),
    hat: INTRO_DOLL_HATS[i % INTRO_DOLL_HATS.length],
  }));

  const DURATION = 2600;
  const start = performance.now();
  let raf = 0;

  return new Promise(resolve => {
    function frame(now) {
      const t = now - start;
      const p = Math.min(1, t / DURATION);
      ctx.clearRect(0, 0, W, H);

      // 雪花
      for (const f of flakes) {
        f.y += f.vy * 16;
        f.x += Math.sin(f.phase + t / 600) * f.drift * 16;
        const a = 0.35 + 0.45 * (1 - p);
        ctx.globalAlpha = a;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.fill();
        // 十字星芒
        if (f.r > 2.4) {
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(f.x - f.r * 2, f.y); ctx.lineTo(f.x + f.r * 2, f.y);
          ctx.moveTo(f.x, f.y - f.r * 2); ctx.lineTo(f.x, f.y + f.r * 2);
          ctx.stroke();
        }
      }

      // 爱心汇聚
      const ease = 1 - Math.pow(1 - p, 3); // easeOutCubic
      for (const h of hearts) {
        const local = Math.max(0, Math.min(1, (ease - h.delay) / (1 - h.delay)));
        const e = 1 - Math.pow(1 - local, 2);
        const x = h.x0 + (cx - h.x0) * e;
        const y = h.y0 + (cy - h.y0) * e;
        const scale = 0.6 + 0.4 * Math.sin(Math.min(1, e) * Math.PI);
        ctx.globalAlpha = 0.25 + 0.6 * (1 - Math.abs(e - 0.7));
        ctx.fillStyle = h.color;
        heartPath(ctx, x, y, h.size * scale, h.rot0 + h.spin * t);
        ctx.fill();
      }

      // 迷你娃娃随爱心同轨汇聚（轨道/时间完全一致，仅造型不同）
      for (const d of dolls) {
        const local = Math.max(0, Math.min(1, (ease - d.delay) / (1 - d.delay)));
        const e = 1 - Math.pow(1 - local, 2);
        const x = d.x0 + (cx - d.x0) * e;
        const y = d.y0 + (cy - d.y0) * e;
        const scale = 0.6 + 0.4 * Math.sin(Math.min(1, e) * Math.PI);
        const alpha = 0.25 + 0.6 * (1 - Math.abs(e - 0.7));
        introDoll(ctx, x, y, d.size * scale, d.hat, d.rot0 + d.spin * t, alpha);
      }
      ctx.globalAlpha = 1;

      if (t < DURATION) {
        raf = requestAnimationFrame(frame);
      } else {
        cancelAnimationFrame(raf);
        overlay.classList.add('is-leaving');
        setTimeout(() => {
          overlay.remove();
          resolve();
        }, reduceMotion ? 0 : 520);
      }
    }
    raf = requestAnimationFrame(frame);
  });
}
