/**
 * gifts.js · 悬浮礼物 + 点击粒子爆发
 * -------------------------------------------------------------
 * 礼物是原生 <button>，监听 click —— 它是 Pointer Events 归一化后的事件：
 * 桌面鼠标 click / 手机 tap / 键盘 Enter+Space 三者统一，避免
 * pointerup + click 双绑定导致的重复触发。pointerdown/up 只负责按压视觉。
 *
 * 爆发粒子：Canvas + requestAnimationFrame，60–150 颗（移动端减半），
 * 带重力与阻力衰减；爆发结束后停止 rAF，不占用空闲帧。
 */

import { giftShape } from './giftShapes.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

function makeDotSprite(hex) {
  const size = 28;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const rgb = hexToRgb(hex);
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.2, rgb);
  grad.addColorStop(0.5, `rgba(${rgb.slice(4, -1)}, .45)`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2, 0, TAU);
  g.fill();
  return c;
}

function drawGiftGlyph(ctx, x, y, size, color, rot, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -size / 2); ctx.lineTo(0, size / 2);
  ctx.moveTo(-size / 2, 0); ctx.lineTo(size / 2, 0);
  ctx.stroke();
  ctx.restore();
}

/** 爆发中的娃娃头简笔粒子：圆脸 + 两点豆豆眼 + 帽色，不引入逐帧 blur */
const DOLL_HATS = ['#E8697A', '#2A6B47', '#F5C451', '#A8D8C8', '#C88A3D', '#B8845A', '#FFF6E6', '#F4A6C0'];
function drawDollHeadParticle(ctx, x, y, size, hat, rot, alpha) {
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
  ctx.fillStyle = '#3A241E';
  ctx.beginPath();
  ctx.arc(-r * 0.32, r * 0.14, Math.max(0.8, r * 0.12), 0, TAU);
  ctx.arc(r * 0.32, r * 0.14, Math.max(0.8, r * 0.12), 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function createGifts({ layer, canvas, config: giftConfig, reduceMotion, onActivate }) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const COLORS = ['#FFF3D4', '#FFD166', '#E8C46A', '#FF7A85', '#EF476F', '#34D399', '#FFFFFF'];
  const sprites = COLORS.map(makeDotSprite);
  const GIFT_COLORS = ['#D62828', '#F4C95D', '#FFF3D4', '#E8697A'];

  const buttons = [];
  const states = []; // 'idle' | 'bursting' | 'opened'
  let locked = false;
  let manualFocus = null; // 手势/键盘焦点覆盖，null 表示跟随配置焦点
  let particles = [];
  let raf = 0, last = 0;
  let reduced = !!reduceMotion;
  let W = 0, H = 0;

  function resizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function activeCount() {
    if (W < 480) return Math.min(5, giftConfig.count);
    if (W < 768) return Math.min(8, giftConfig.count);
    return giftConfig.count;
  }

  function positionsFor(n) {
    const source = W < 768 ? giftConfig.mobilePositions : giftConfig.positions;
    const list = [];
    for (let i = 0; i < n; i++) {
      if (source && source[i]) { list.push(source[i]); continue; }
      // 用户把 count 调到超过预置坐标时的兜底分布
      const col = i % 5;
      list.push({ x: 14 + col * 18, y: 38 + (i % 3) * 15, s: 0.82 });
    }
    return list;
  }

  function mount() {
    resizeCanvas();
    const total = Math.max(1, giftConfig.count | 0);
    for (let i = 0; i < total; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'gift';
      b.dataset.index = String(i);
      b.style.setProperty('--in-delay', `${(0.45 + i * 0.07).toFixed(2)}s`);
      b.style.setProperty('--float-dur', `${rand(3, 4).toFixed(2)}s`);
      b.style.setProperty('--float-delay', `${rand(-4, 0).toFixed(2)}s`);
      const iconType = giftConfig.icons?.[i] || 'gift';
      if (iconType.endsWith('Doll')) b.classList.add('gift--doll');
      b.innerHTML = `<span class="gift__floater"><span class="gift__box" aria-hidden="true">${giftShape(iconType, `g${i}`)}</span></span>`;
      b.setAttribute('aria-label', `打开第 ${i + 1} 份盲盒`);

      // 按压视觉（不影响激活逻辑）
      b.addEventListener('pointerdown', () => {
        if (states[i] === 'idle') b.classList.add('is-pressing');
      });
      const release = () => b.classList.remove('is-pressing');
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('pointerleave', release);

      // 统一触发：click 覆盖 mouse / tap / Enter / Space
      b.addEventListener('click', () => activate(i));

      layer.appendChild(b);
      buttons.push(b);
      states.push('idle');
    }
    relayout();
  }

  function relayout() {
    resizeCanvas();
    const n = Math.min(activeCount(), buttons.length);
    const pos = positionsFor(n);
    buttons.forEach((b, i) => {
      b.hidden = i >= n;
      if (i >= n) return;
      b.style.left = `${pos[i].x}%`;
      b.style.top = `${pos[i].y}%`;
      b.style.setProperty('--s', String(pos[i].s ?? 1));
    });
    updateFocusGift();
  }

  function updateFocusGift() {
    buttons.forEach(b => b.classList.remove('is-focus'));
    let idx = -1;
    // 手势/手动焦点优先；无效则回退到配置焦点；再回退到第一个可用
    if (manualFocus !== null && !buttons[manualFocus].hidden && states[manualFocus] === 'idle') {
      idx = manualFocus;
    } else {
      const preferred = giftConfig.focusIndex ?? 0;
      idx = preferred;
      if (!buttons[idx] || buttons[idx].hidden || states[idx] !== 'idle') {
        idx = buttons.findIndex((b, i) => !b.hidden && states[i] === 'idle');
      }
    }
    if (idx >= 0 && !buttons[idx].hidden && states[idx] === 'idle') buttons[idx].classList.add('is-focus');
  }

  /** 循环切换焦点到下一个(dir>0)/上一个(dir<0)可用礼物；返回新索引 */
  function focusNext(dir) {
    const idle = buttons.map((b, i) => (!b.hidden && states[i] === 'idle' ? i : -1)).filter(i => i >= 0);
    if (!idle.length) return -1;
    const anchor = manualFocus !== null && idle.includes(manualFocus) ? manualFocus : idle[0];
    const cur = idle.indexOf(anchor);
    const step = dir > 0 ? 1 : idle.length - 1;
    const next = idle[(cur + step) % idle.length];
    manualFocus = next;
    updateFocusGift();
    buttons[next]?.focus({ preventScroll: true });
    return next;
  }

  function markOpened(i) {
    states[i] = 'opened';
    const b = buttons[i];
    if (!b) return;
    b.classList.add('is-opened');
    b.classList.remove('is-pressing');
    b.setAttribute('aria-disabled', 'true');
    b.setAttribute('aria-label', `第 ${i + 1} 份盲盒已打开`);
    updateFocusGift();
  }

  /** oneTime=false 时用：关闭相框后让礼物重新可拆 */
  function restore(i) {
    if (states[i] !== 'opened') return;
    states[i] = 'idle';
    const b = buttons[i];
    b.classList.remove('is-opened');
    b.removeAttribute('aria-disabled');
    b.setAttribute('aria-label', `打开第 ${i + 1} 份盲盒`);
    updateFocusGift();
  }

  function resetAll() {
    buttons.forEach((b, i) => {
      states[i] = 'idle';
      b.classList.remove('is-opened', 'is-pressing');
      b.removeAttribute('aria-disabled');
      b.setAttribute('aria-label', `打开第 ${i + 1} 份盲盒`);
    });
    updateFocusGift();
  }

  function firstAvailable() {
    return buttons.findIndex((b, i) => !b.hidden && states[i] === 'idle');
  }

  function activate(i) {
    if (locked || !buttons[i] || states[i] !== 'idle') return;
    locked = true;                       // 爆发期间全局锁，杜绝动画叠加
    states[i] = 'bursting';
    const b = buttons[i];
    b.classList.remove('is-pressing');
    const box = b.querySelector('.gift__box');
    const rect = (box || b).getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };

    if (giftConfig.oneTime !== false) markOpened(i);
    onActivate?.(i, b, origin);
  }

  function burst(x, y) {
    if (reduced) return;                  // reduced-motion：不喷粒子
    particles = [];
    const mobile = W < 768;
    const dotCount = mobile ? 60 : 120;   // 规范 60–150，移动端减半
    const iconCount = mobile ? 20 : 34;

    for (let i = 0; i < dotCount; i++) {
      const angle = rand(0, TAU);
      const speed = rand(0.10, 0.46);
      particles.push({
        kind: 'dot', x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(0.04, 0.18),
        life: 0, max: rand(560, 860),
        size: rand(3, 8),
        ci: (Math.random() * sprites.length) | 0,
        rot: 0, spin: 0,
      });
    }
    for (let i = 0; i < iconCount; i++) {
      const angle = rand(0, TAU);
      const speed = rand(0.08, 0.34);
      const isDoll = Math.random() < 0.15; // 约 15% 换成娃娃头，其余仍是礼盒
      particles.push({
        kind: isDoll ? 'doll' : 'icon', x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(0.06, 0.20),
        life: 0, max: rand(660, 980),
        size: rand(8, 16),
        ci: 0,
        color: isDoll ? DOLL_HATS[i % DOLL_HATS.length] : GIFT_COLORS[i % GIFT_COLORS.length],
        rot: rand(0, TAU),
        spin: rand(-0.006, 0.006),
      });
    }

    canvas.classList.add('is-active');
    cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(step);
  }

  function step(now) {
    const dt = Math.min(now - (last || now), 32);
    last = now;
    ctx.clearRect(0, 0, W, H);

    let alive = 0;
    for (const p of particles) {
      p.life += dt;
      if (p.life >= p.max) continue;
      alive++;

      p.vy += 0.00042 * dt;   // 重力
      p.vx *= 0.988;          // 空气阻力
      p.vy *= 0.988;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;

      const alpha = Math.pow(1 - p.life / p.max, 1.35);
      if (p.kind === 'dot') {
        ctx.globalAlpha = alpha;
        const d = p.size * 3.4;
        ctx.drawImage(sprites[p.ci], p.x - d / 2, p.y - d / 2, d, d);
      } else if (p.kind === 'doll') {
        drawDollHeadParticle(ctx, p.x, p.y, p.size, p.color, p.rot, alpha);
      } else {
        drawGiftGlyph(ctx, p.x, p.y, p.size, p.color, p.rot, alpha);
      }
    }
    ctx.globalAlpha = 1;

    if (alive > 0) {
      raf = requestAnimationFrame(step);
    } else {
      particles = [];
      raf = 0;
      ctx.clearRect(0, 0, W, H);
      canvas.classList.remove('is-active');
    }
  }

  function stopBurst() {
    cancelAnimationFrame(raf);
    raf = 0;
    particles = [];
    ctx.clearRect(0, 0, W, H);
    canvas.classList.remove('is-active');
  }

  function unlock() {
    locked = false;
    states.forEach((s, i) => { if (s === 'bursting') states[i] = giftConfig.oneTime === false ? 'idle' : 'opened'; });
  }

  function setReduceMotion(value) {
    reduced = !!value;
    if (reduced) stopBurst();
  }

  return {
    mount, relayout, burst, unlock, markOpened, restore, resetAll,
    firstAvailable, focus: i => buttons[i]?.focus({ preventScroll: true }),
    focusNext,
    focusedIndex: () => buttons.findIndex(b => b.classList.contains('is-focus')),
    isLocked: () => locked,
    setReduceMotion,
  };
}
