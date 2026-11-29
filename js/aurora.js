/**
 * aurora.js · 背景环境层：星点 + 三层视差飘雪（Canvas）
 * 极光光带与雪山由 CSS / SVG 承担（见 styles.css 与 index.html），
 * 这里只画需要逐帧更新的 1–3px 柔光点。
 *
 * 性能要点：
 *  - 光点用「预渲染径向渐变 sprite + drawImage」，避免逐帧 shadowBlur。
 *  - DPR 上限 1.5；移动端数量减半；页面隐藏时暂停 rAF。
 *  - 动画只改 globalAlpha / drawImage 位置，不触发重排。
 */

const TAU = Math.PI * 2;

function makeDotSprite(color) {
  const size = 32;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.22, color);
  grad.addColorStop(0.55, color.replace(')', ', .35)').replace('rgb(', 'rgba('));
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2, 0, TAU);
  g.fill();
  return c;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

const rand = (a, b) => a + Math.random() * (b - a);

export function createEnvironment({ canvas, reduceMotion }) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const sprites = [
    makeDotSprite(hexToRgb('#FFF3D4')), // 暖白
    makeDotSprite(hexToRgb('#FFFFFF')), // 纯白
    makeDotSprite(hexToRgb('#FFD166')), // 暖金
  ];
  const snowSprite = makeDotSprite(hexToRgb('#FFF8E8'));

  let W = 0, H = 0, dpr = 1;
  let stars = [], snow = [];
  let raf = 0, last = 0, elapsed = 0;
  let reduced = !!reduceMotion;
  let paused = false;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw();
  }

  function build() {
    const mobile = W < 768;
    const starCount = mobile ? 110 : 240;   // 规范：桌面 180–300 / 移动 80–150
    const snowCount = mobile ? 62 : 150;    // 规范：桌面 120–180 / 移动 50–80

    stars = Array.from({ length: starCount }, () => {
      const r = rand(0.6, 1.7);
      return {
        x: rand(0, W),
        y: Math.pow(Math.random(), 1.7) * H * 0.82, // 上半屏密集
        r,
        alpha: rand(0.3, 1),
        speed: rand(0.0007, 0.0022),
        phase: rand(0, TAU),
        sprite: sprites[Math.random() < 0.12 ? 2 : Math.random() < 0.5 ? 0 : 1],
      };
    });

    snow = Array.from({ length: snowCount }, () => {
      const layer = Math.random();
      return {
        x: rand(0, W),
        y: rand(0, H + 40),
        r: layer < 0.45 ? rand(0.8, 1.5) : layer < 0.85 ? rand(1.5, 2.4) : rand(2.4, 3.2),
        speed: layer < 0.45 ? rand(0.018, 0.035) : layer < 0.85 ? rand(0.035, 0.06) : rand(0.06, 0.085),
        drift: rand(10, 32),
        phase: rand(0, TAU),
        alpha: rand(0.2, 0.7),
      };
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    for (const s of stars) {
      // reduced-motion 时用静止亮度，否则 2–5s 呼吸闪烁
      const twinkle = reduced ? 0.85 : 0.62 + 0.38 * Math.sin(elapsed * s.speed + s.phase);
      ctx.globalAlpha = Math.max(0.12, s.alpha * twinkle);
      const d = s.r * 3.4;
      ctx.drawImage(s.sprite, s.x - d / 2, s.y - d / 2, d, d);
    }

    for (const f of snow) {
      const y = reduced ? f.y : ((f.y + elapsed * f.speed) % (H + 40)) - 20;
      const x = reduced ? f.x : f.x + Math.sin(elapsed * 0.0004 + f.phase) * f.drift;
      ctx.globalAlpha = f.alpha;
      const d = f.r * 3.2;
      ctx.drawImage(snowSprite, x - d / 2, y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (paused) { raf = 0; return; }
    const dt = Math.min(now - (last || now), 32);
    last = now;
    elapsed += dt;
    draw();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    if (reduced || paused) { draw(); return; }
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function setReduceMotion(value) {
    reduced = !!value;
    start();
  }

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused) stop();
    else start();
  });

  return { resize, start, stop, setReduceMotion };
}
