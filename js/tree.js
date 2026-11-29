/**
 * tree.js · 发光圣诞树 + 树下礼物堆（Canvas）
 * -------------------------------------------------------------
 * 依《圣诞视觉改造规范》§4 重设计：7 层裙边、按高度加权采样的实心光锥、
 * 80–110 颗大彩球、3 条 3.25 圈主灯带 + 2 条细丝、强化星芒、44 件双排礼物、
 * 6–8 个树上娃娃挂件与 6–8 个树下探头娃娃。
 *
 * 性能铁律（不因加密而破坏）：
 *  - 光点 / 大球 / 礼物辉光 / 娃娃辉光全部走预渲染 sprite + drawImage；
 *    shadowBlur 只用于灯带与树顶星。
 *  - DPR 上限 2，移动端点数与球数减半；页面隐藏暂停 rAF。
 *  - setDissolve / reduceMotion / visibilitychange / 短屏 H<560 兜底全部保留。
 */

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

function makeGlowSprite(hex) {
  const size = 28;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rgb = hexToRgb(hex);
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.18, rgb);
  grad.addColorStop(0.42, `rgba(${rgb.slice(4, -1)}, .55)`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2, 0, TAU);
  g.fill();
  return c;
}

/** 通用迷你娃娃头（树上挂件 / 树下探头共用），无 shadowBlur */
function drawMiniDollHead(ctx, x, y, size, hat, alpha, rot = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  const r = size * 0.5;
  ctx.fillStyle = '#FFF6E6';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  // 帽/发色（珊瑚红 / 青绿 / 金 / 冰蓝，无正红正绿）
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
  // 豆豆眼暖褐
  ctx.fillStyle = '#3A241E';
  ctx.beginPath();
  ctx.arc(-r * 0.32, r * 0.12, Math.max(0.7, r * 0.11), 0, TAU);
  ctx.arc(r * 0.32, r * 0.12, Math.max(0.7, r * 0.11), 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function createTree({ canvas, reduceMotion }) {
  const ctx = canvas.getContext('2d', { alpha: true });

  // §2.1 ornament-* 八色发光点（gold 30 / amber 12 / cream 18 / coral 20 / ruby 8 / emerald 7 / ice 5）
  const LIGHTS = ['#FFD166', '#F5A524', '#FFF3D4', '#FF7A85', '#E85D75', '#34D399'];
  const LIGHT_CDF = [0.32, 0.46, 0.66, 0.82, 0.92, 1.00];
  const sprites = LIGHTS.map(makeGlowSprite);

  // §2.1 礼物配色：red-soft 40 / gold 30 / cream 15 / cyan 10 / rose 5
  const GIFT_COLORS = [
    { color: '#D94F5C', w: 0.42, si: 3 },
    { color: '#F4C95D', w: 0.30, si: 0 },
    { color: '#FFF3D4', w: 0.16, si: 2 },
    { color: '#E8697A', w: 0.07, si: 3 },
    { color: '#EF476F', w: 0.05, si: 4 },
  ];
  const DOLL_HATS = ['#E8697A', '#2A6B47', '#F5C451', '#A8D8C8', '#C88A3D', '#B8845A', '#FFF6E6', '#F4A6C0'];

  let W = 0, H = 0, dpr = 1;
  let geo = null, points = [], ornaments = [], treeDolls = [], pile = [], pileDolls = [];
  let dissolve = 0, targetDissolve = 0;
  let raf = 0, last = 0, elapsed = 0;
  let reduced = !!reduceMotion;
  let paused = false;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    draw();
  }

  function pickLight() {
    const r = Math.random();
    for (let i = 0; i < LIGHT_CDF.length; i++) if (r < LIGHT_CDF[i]) return i;
    return LIGHTS.length - 1;
  }

  function pickGift() {
    const r = Math.random();
    let acc = 0;
    for (const g of GIFT_COLORS) { acc += g.w; if (r < acc) return g; }
    return GIFT_COLORS[0];
  }

  function build() {
    const short = H < 560; // 横屏 / 低高度兜底（几何不变）
    const cx = W * 0.5;
    const topY = short ? H * 0.09 : H * 0.10;
    const baseY = short ? H * 0.64 : H * 0.55;
    const treeH = Math.max(140, baseY - topY);
    const treeW = Math.min(W * (W < 768 ? 0.68 : 0.42), treeH * 0.80);
    geo = { cx, topY, baseY, treeH, treeW };

    const mobile = W < 768;
    const tiers = 7;
    const count = mobile ? 350 : 620;               // 移动 320–380 / 桌面 560–680
    const weights = Array.from({ length: tiers }, (_, k) => Math.pow(k + 1, 1.3));
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    points = [];
    for (let i = 0; i < count; i++) {
      // 步骤 1：按层权重选层，下层更密
      let pick = Math.random() * totalWeight;
      let k = 0;
      while (k < tiers - 1 && pick > weights[k]) { pick -= weights[k]; k++; }

      // 步骤 2：层内偏下缘采样，层间重叠 25%
      const t0 = 0.08 + k * (0.92 / tiers) * 0.80;
      const t1 = t0 + (0.92 / tiers) * 1.25;
      const v = Math.sqrt(Math.random());
      const t = t0 + v * (t1 - t0);
      const y = topY + t * treeH + rand(-2, 2);

      // 步骤 3：线性锥半径 + 随机角度；sin(a) 判前后景
      const rMax = (treeW / 2) * Math.max(0, (y - topY) / treeH);
      const r = rMax * rand(0.86, 1.0);
      const angle = rand(0, TAU);
      const x = cx + Math.cos(angle) * r;
      const depth = Math.sin(angle);
      const front = depth > 0;

      points.push({
        x, y, ci: pickLight(), depth,
        size: rand(2, 3.8) * (front ? 1 : 0.85),
        alpha: rand(0.55, 1) * (front ? 1 : 0.7),
        speed: rand(0.0011, 0.0032),
        phase: rand(0, TAU),
      });
    }

    // 大彩球：从已采样光点里按 15% 提升，不额外采样（桌面约 93 / 移动约 52）
    ornaments = points.filter(() => Math.random() < 0.15).map(p => ({ ...p, ballR: rand(2.5, 3.8) }));

    // 树上娃娃挂件：中下层，6–8 个（移动 4 个），16–22px
    treeDolls = [];
    const dollCount = mobile ? 4 : 7;
    for (let i = 0; i < dollCount; i++) {
      const t = rand(0.45, 0.88);
      const rMax = (treeW / 2) * t;
      const side = Math.random() < 0.5 ? -1 : 1;
      treeDolls.push({
        x: cx + side * rMax * rand(0.62, 0.96),
        y: topY + t * treeH,
        size: rand(16, 22),
        hat: DOLL_HATS[i % DOLL_HATS.length],
        phase: rand(0, TAU),
      });
    }

    // 树下礼物：双排 44 个（移动 24），后排小而暗、先画
    pile = [];
    const pileCount = mobile ? 24 : 44;
    for (let i = 0; i < pileCount; i++) {
      const row = i % 2; // 0 后排 / 1 前排
      const g = pickGift();
      pile.push({
        x: cx + rand(-treeW * 0.62, treeW * 0.62),
        y: baseY + (row === 0 ? rand(-14, 2) : rand(2, 26)),
        w: rand(7, 20) * (row === 0 ? 0.82 : 1),
        h: rand(7, 18) * (row === 0 ? 0.82 : 1),
        color: g.color, si: g.si,
        alpha: row === 0 ? 0.78 : 1,
        rot: rand(-0.3, 0.3),
        row,
        bow: Math.random() < 1 / 3,
      });
    }
    pile.sort((a, b) => a.row - b.row);

    // 娃娃头从前排盒间探头
    pileDolls = [];
    const fronts = pile.filter(p => p.row === 1);
    const peekCount = mobile ? 3 : 7;
    for (let i = 0; i < peekCount && fronts.length; i++) {
      const host = fronts[(Math.random() * fronts.length) | 0];
      pileDolls.push({
        x: host.x + rand(-4, 4),
        y: host.y - rand(3, 9),
        size: rand(8, 12),
        hat: DOLL_HATS[(i + 2) % DOLL_HATS.length],
        phase: rand(0, TAU),
      });
    }
  }

  function drawGroundGlow() {
    const { cx, baseY, treeW } = geo;
    ctx.save();
    ctx.translate(cx, baseY + 14);
    ctx.scale(1, 0.28);
    const r = treeW * 0.82;
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 243, 212, .30)');
    grad.addColorStop(0.45, 'rgba(251, 191, 36, .12)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    // 外缘极淡青环：让树坐在极光雪地上
    ctx.strokeStyle = 'rgba(232, 196, 106, .08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawPile() {
    const fade = 1 - dissolve * 0.55;
    for (const g of pile) {
      // sprite 承担辉光，不用 shadowBlur
      ctx.globalAlpha = fade * g.alpha * 0.7;
      const d = Math.max(g.w, g.h) * 2.4;
      ctx.drawImage(sprites[g.si], g.x - d / 2, g.y - d / 2, d, d);

      ctx.globalAlpha = fade * g.alpha;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.fillStyle = g.color;
      ctx.fillRect(-g.w / 2, -g.h / 2, g.w, g.h);
      // 十字丝带
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -g.h / 2); ctx.lineTo(0, g.h / 2);
      ctx.moveTo(-g.w / 2, 0); ctx.lineTo(g.w / 2, 0);
      ctx.stroke();
      // 1/3 礼盒顶部小金蝴蝶结
      if (g.bow) {
        ctx.strokeStyle = '#F5C451';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-2, -g.h / 2 - 1);
        ctx.quadraticCurveTo(-5, -g.h / 2 - 4, 0, -g.h / 2 - 1);
        ctx.quadraticCurveTo(5, -g.h / 2 - 4, 2, -g.h / 2 - 1);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const d of pileDolls) {
      drawMiniDollHead(ctx, d.x, d.y, d.size, d.hat, fade * 0.95, Math.sin(elapsed * 0.001 + d.phase) * 0.12);
    }
    ctx.globalAlpha = 1;
  }

  function drawTreeDolls() {
    const fade = 1 - dissolve * 0.8;
    for (const d of treeDolls) {
      const bob = reduced ? 0 : Math.sin(elapsed * 0.001 + d.phase) * 3;
      const y = d.y + bob;
      // 0.5px 金吊线
      ctx.globalAlpha = fade * 0.55;
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(d.x, y - d.size * 0.5);
      ctx.lineTo(d.x, y - d.size * 1.35);
      ctx.stroke();
      // sprite 徽光 + 迷你娃娃头
      ctx.globalAlpha = fade * 0.35;
      const glow = d.size * 2.2;
      ctx.drawImage(sprites[0], d.x - glow / 2, y - glow / 2, glow, glow);
      drawMiniDollHead(ctx, d.x, y, d.size, d.hat, fade);
    }
    ctx.globalAlpha = 1;
  }

  function drawLights() {
    const fade = 1 - dissolve * 0.94;
    if (fade <= 0.02) return;
    for (const p of points) {
      const twinkle = reduced ? 0.85 : 0.58 + 0.42 * Math.sin(elapsed * p.speed + p.phase);
      ctx.globalAlpha = Math.max(0.05, p.alpha * twinkle * fade);
      const d = p.size * 4.2;
      ctx.drawImage(sprites[p.ci], p.x - d / 2, p.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  function drawOrnaments() {
    const fade = 1 - dissolve * 0.94;
    if (fade <= 0.02) return;
    for (const p of ornaments) {
      const back = p.depth < 0;
      const twinkle = reduced ? 0.9 : 0.7 + 0.3 * Math.sin(elapsed * p.speed + p.phase);
      const a = Math.max(0.05, p.alpha * twinkle * fade * (back ? 0.55 : 1));
      const scale = back ? 0.8 : 1;
      // 外圈 sprite 是光点直径的 2.6 倍
      const d = p.size * 4.2 * 2.6 * scale;
      ctx.globalAlpha = a * 0.9;
      ctx.drawImage(sprites[p.ci], p.x - d / 2, p.y - d / 2, d, d);
      // 中心实心小彩球 + 左上高光（不使用 shadowBlur）
      ctx.globalAlpha = a;
      ctx.fillStyle = LIGHTS[p.ci];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.ballR * scale, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x - p.ballR * 0.35 * scale, p.y - p.ballR * 0.35 * scale, 0.9 * scale, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSpirals() {
    const { cx, topY, treeH, treeW } = geo;
    const segs = 92;
    const mains = [
      { stroke: '#FFD166', glow: '#FFD166' },
      { stroke: '#FFF3D4', glow: '#FFF3D4' },
      { stroke: '#FF7A85', glow: '#FF7A85' }, // 珊瑚红：暖色缠绕
    ];
    ctx.save();
    ctx.lineCap = 'round';

    // 3 条主灯带，统一左旋上升，turns=3.25
    for (let k = 0; k < 3; k++) {
      const phase = reduced ? k * TAU / 3 : elapsed * 0.00028 + k * TAU / 3;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const v = i / segs;
        const y = topY + v * treeH;
        const amp = (treeW / 2) * v;
        const x = cx + Math.sin(v * TAU * 3.25 + phase) * amp;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = mains[k].stroke;
      ctx.lineWidth = 1.4 + dissolve * 1.1;
      ctx.globalAlpha = Math.min(1, 0.82 + dissolve * 0.15);
      ctx.shadowColor = mains[k].glow;
      ctx.shadowBlur = 14 + dissolve * 8;
      ctx.stroke();
    }

    // 2 条细缠绕丝：4.5 圈 / 0.7px / alpha .35
    for (let k = 0; k < 2; k++) {
      const phase = reduced ? k * TAU / 2 + Math.PI / 2 : elapsed * 0.00022 + k * TAU / 2 + Math.PI / 2;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const v = i / segs;
        const y = topY + v * treeH;
        const amp = (treeW / 2) * v;
        const x = cx + Math.sin(v * TAU * 4.5 + phase) * amp;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = k === 0 ? '#FFF3D4' : '#F5A524';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.lineWidth = 0.7;
      ctx.globalAlpha = 0.35;
      ctx.shadowBlur = 6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar() {
    const { cx, topY } = geo;
    const baseR = W < 768 ? 16 : 19;
    const pulse = reduced ? 1 : 1 + 0.07 * Math.sin(elapsed * 0.0026); // 2.4s，1↔1.07
    const r = baseR;
    const y = topY - 12;

    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(pulse, pulse);

    // 8 道光芒：4 长(2.2r) + 4 短(1.5r)，渐变 #FFF9E8 → 透明
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + i * TAU / 8;
      const len = r * (i % 2 === 0 ? 2.2 : 1.5);
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;
      const g = ctx.createLinearGradient(0, 0, ex, ey);
      g.addColorStop(0, 'rgba(255, 249, 232, .9)');
      g.addColorStop(1, 'rgba(255, 249, 232, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    // 中心 bloom：半径 2.4r
    const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
    bloom.addColorStop(0, 'rgba(255, 249, 232, .85)');
    bloom.addColorStop(0.5, 'rgba(255, 209, 102, .35)');
    bloom.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.4, 0, TAU);
    ctx.fill();

    // 五角星本体（10 顶点交替 r / 0.44r）+ 三层辉光
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const x = Math.cos(a) * rad;
      const yy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#FFF9E8');
    grad.addColorStop(0.5, '#FFD166');
    grad.addColorStop(1, '#FBBF24');
    ctx.fillStyle = grad;
    ctx.shadowColor = '#FFD166';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 32;
    ctx.fill();
    ctx.shadowBlur = 64;
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!geo) return;
    ctx.clearRect(0, 0, W, H);
    // Z 序：地面辉光 → 礼物堆 → 娃娃挂件 → 光点 → 大球 → 灯带 → 星
    drawGroundGlow();
    drawPile();
    drawTreeDolls();
    drawLights();
    drawOrnaments();
    drawSpirals();
    drawStar();
  }

  function loop(now) {
    if (paused) { raf = 0; return; }
    const dt = Math.min(now - (last || now), 32);
    last = now;
    elapsed += dt;

    if (reduced) dissolve = targetDissolve;
    else dissolve += (targetDissolve - dissolve) * Math.min(1, dt * 0.008);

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

  function setDissolve(on) {
    targetDissolve = on ? 1 : 0;
    if (reduced) { dissolve = targetDissolve; draw(); }
  }

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (paused) stop();
    else start();
  });

  return { resize, start, stop, setReduceMotion, setDissolve };
}
