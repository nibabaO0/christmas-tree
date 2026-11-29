/**
 * main.js · 初始化编排
 * -------------------------------------------------------------
 * 纯静态站，零后端依赖。数据流：config.gallery → 礼物索引 i → gallery[i % N] → 相框。
 * 爆发严格时序：t=0 回弹 → 80ms 粒子/树溶解 → 300ms 遮罩 → 350ms 相框
 *              → 550ms 音效峰值 → 800ms 解锁稳定。
 */

import { config } from './config.js';
import { createEnvironment } from './aurora.js';
import { createTree } from './tree.js';
import { createGifts } from './gifts.js';
import { createDialog } from './dialog.js';
import { playIntro } from './intro.js';

const $ = id => document.getElementById(id);
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduceMotion = motionQuery.matches;

let env = null, tree = null, gifts = null, dialog = null, audio = null;
let gallery = Array.isArray(config.gallery) ? config.gallery.slice() : [];
let burstLocked = false;
let lastGiftIndex = -1;
let toastTimer = 0;

const delay = ms => (reduceMotion ? 0 : ms);
const pad2 = n => String(n).padStart(2, '0');

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* 隐私模式静默 */ }
}

/* ------------------------------------------------------------
   礼物 → 爆发 → 相框（六节点时序）
   ------------------------------------------------------------ */
function handleActivate(index, button, origin) {
  if (burstLocked) return;
  burstLocked = true;
  lastGiftIndex = index;

  const photo = gallery.length ? gallery[index % gallery.length] : null;

  setTimeout(() => {
    tree.setDissolve(true);
    gifts.burst(origin.x, origin.y);
  }, delay(80));

  setTimeout(() => dialog.showScrimOnly(), delay(300));
  setTimeout(() => dialog.show(photo, button), delay(350));

  setTimeout(() => {
    audio.playChime();
    if (!reduceMotion && navigator.vibrate) navigator.vibrate(10);
  }, delay(550));

  setTimeout(() => {
    burstLocked = false;
    gifts.unlock();
  }, delay(800));
}

/* ------------------------------------------------------------
   倒计时：DD:HH:MM:SS，到点切静态文案，读屏不每秒播报
   ------------------------------------------------------------ */
function initCountdown() {
  const d = $('cd-d'), h = $('cd-h'), m = $('cd-m'), s = $('cd-s');
  const digits = $('countdown-digits');
  const sr = $('countdown-sr');
  let lastDays = -1;
  let timer = 0;

  function resolveTarget() {
    if (config.countdown.targetDate) {
      const explicit = new Date(config.countdown.targetDate);
      if (!Number.isNaN(explicit.getTime())) return explicit;
    }
    const now = new Date();
    const thisYear = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
    const nextYear = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
    if (now < thisYear) return thisYear;
    // 12/25–12/31 走 afterText；元旦起自动滚到下一年，避免全 0 卡死
    if (now.getMonth() === 11 && now.getDate() >= 25) return thisYear;
    return nextYear;
  }

  function tick() {
    const target = resolveTarget().getTime();
    let diff = target - Date.now();
    if (config.countdown.mode === 'countup' && diff < 0) diff = -diff;

    if (diff <= 0) {
      const after = config.countdown.afterText || 'Merry Christmas!';
      digits.textContent = after;
      digits.classList.add('is-after');
      sr.textContent = after;
      clearInterval(timer);
      return;
    }

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    d.textContent = pad2(days);
    h.textContent = pad2(hours);
    m.textContent = pad2(mins);
    s.textContent = pad2(secs);

    if (days !== lastDays) {
      sr.textContent = `距离圣诞节还有 ${days} 天`;
      lastDays = days;
    }
  }

  tick();
  timer = setInterval(tick, 1000);
}

/* ------------------------------------------------------------
   音频：本地《Jingle Bells》原曲音频（默认开启，循环播放）
   -------------------------------------------------------------
   音频文件 audio/jingle-bells.wav 是完整的原曲（钟琴+和弦+打击乐），
   通过 <audio> 播放。浏览器 autoplay 策略要求用户手势后才能出声：
   默认状态为"开"，首次任意交互后自动播放；可随时开关并持久化。
   ------------------------------------------------------------ */
function initAudio() {
  const stored = storageGet('aurora.music');
  let musicOn = stored === null ? (config.audio.musicOn !== false) : stored === '1';
  let sfxOn = config.audio.sfxOn !== false;
  let ctx = null;
  let master = null;
  let started = false;

  const audioEl = new Audio(config.audio.musicSrc || './audio/jingle-bells.wav');
  audioEl.loop = true;
  audioEl.preload = 'auto';
  audioEl.volume = config.audio.musicVolume ?? 0.32;

  const musicTextBtns = [$('music-toggle'), $('menu-music')];
  const musicIconBtns = [$('rail-music')];
  const sfxBtns = [$('sfx-toggle'), $('menu-sfx')];

  function ensureCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 1;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch { return null; }
  }

  function startMusic() {
    started = true;
    audioEl.play().catch(() => { /* 手势前被拦截，下次交互再试 */ });
  }
  function stopMusic() {
    started = false;
    audioEl.pause();
  }

  function render() {
    musicTextBtns.forEach(b => {
      if (!b) return;
      b.textContent = `背景音乐：${musicOn ? '开' : '关'}`;
      b.setAttribute('aria-pressed', String(musicOn));
    });
    musicIconBtns.forEach(b => {
      if (!b) return;
      b.setAttribute('aria-pressed', String(musicOn));
      b.title = `背景音乐：${musicOn ? '开' : '关'}`;
      b.textContent = musicOn ? '♫' : '♪';
    });
    sfxBtns.forEach(b => {
      if (!b) return;
      b.textContent = `音效：${sfxOn ? '开' : '关'}`;
      b.setAttribute('aria-pressed', String(sfxOn));
    });
  }

  function toggleMusic() {
    musicOn = !musicOn;
    if (musicOn) startMusic(); else stopMusic();
    storageSet('aurora.music', musicOn ? '1' : '0');
    render();
  }

  function toggleSfx() {
    sfxOn = !sfxOn;
    if (sfxOn) ensureCtx();
    storageSet('aurora.sfx', sfxOn ? '1' : '0');
    render();
    toast(sfxOn ? '音效已开' : '音效已关');
  }

  /** 峰值音效：t=550ms 触发，双振荡器合成铃音 */
  function playChime() {
    if (!sfxOn) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.09 : 0.045, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain).connect(master);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  /** 首次用户手势后启动音乐（满足 autoplay 策略） */
  function unlockOnGesture() {
    if (musicOn && !started) startMusic();
    document.removeEventListener('pointerdown', unlockOnGesture);
    document.removeEventListener('keydown', unlockOnGesture);
  }

  render();
  [...musicTextBtns, ...musicIconBtns].forEach(b => b?.addEventListener('click', toggleMusic));
  sfxBtns.forEach(b => b?.addEventListener('click', toggleSfx));
  document.addEventListener('pointerdown', unlockOnGesture);
  document.addEventListener('keydown', unlockOnGesture);

  return { playChime, startMusic };
}

/* ------------------------------------------------------------
   导航 / 面板 / 全屏 / 分享
   ------------------------------------------------------------ */
function initNavigation() {
  const panels = [$('about-panel'), $('menu-panel')];
  const menuToggle = $('menu-toggle');

  function closeAll() {
    panels.forEach(p => { p.hidden = true; });
    menuToggle.setAttribute('aria-expanded', 'false');
  }
  function openPanel(el) {
    closeAll();
    el.hidden = false;
    el.querySelector('.panel__close')?.focus({ preventScroll: true });
  }
  function toggleMenu() {
    if ($('about-panel').hidden && $('menu-panel').hidden) {
      openPanel($('menu-panel'));
      menuToggle.setAttribute('aria-expanded', 'true');
    } else {
      closeAll();
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { toast('当前浏览器不支持全屏'); }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Aurora Noël', text: '在极夜里拆一份圣诞惊喜', url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        toast('链接已复制');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') toast('分享未成功，可手动复制地址栏链接');
    }
  }

  $('about-btn')?.addEventListener('click', () => openPanel($('about-panel')));
  $('rail-about')?.addEventListener('click', () => openPanel($('about-panel')));
  $('menu-about')?.addEventListener('click', () => openPanel($('about-panel')));
  $('menu-toggle')?.addEventListener('click', toggleMenu);
  $('rail-fullscreen')?.addEventListener('click', toggleFullscreen);
  $('menu-fullscreen')?.addEventListener('click', toggleFullscreen);
  $('rail-share')?.addEventListener('click', share);
  $('menu-share')?.addEventListener('click', share);
  panels.forEach(p => p.querySelectorAll('[data-close-panel]').forEach(b => b.addEventListener('click', closeAll)));

  $('surprise-btn')?.addEventListener('click', () => {
    closeAll();
    let idx = gifts.firstAvailable();
    if (idx < 0) { gifts.resetAll(); idx = gifts.firstAvailable(); }
    if (idx >= 0) {
      gifts.focus(idx);
      document.querySelector(`.gift[data-index="${idx}"]`)?.click();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !dialog.isOpen()) closeAll();
  });
}

/* ------------------------------------------------------------
   手势控制（MediaPipe · 默认关闭，用户显式点击开启）
   手势语义：Open_Palm→CHAOS 爆发 / Closed_Fist→FORMED 聚合 / 手部 x→切焦点
   gesture.js 由动态 import 按需加载，避免拖累首屏。
   ------------------------------------------------------------ */
const GESTURE_STATUS_TEXT = {
  downloading: '正在加载手势模型…',
  camera: '正在请求摄像头授权…',
  ready: '手势已就绪：张掌拆惊喜 · 握拳回收 · 挥手切礼物',
};

let gesture = null;
let gesturePromise = null;

function renderGestureUI(active) {
  const rail = $('rail-gesture');
  const menu = $('menu-gesture');
  if (rail) {
    rail.setAttribute('aria-pressed', String(active));
    rail.title = active ? '关闭手势控制' : '启用手势控制';
  }
  if (menu) {
    menu.textContent = active ? '手势控制：开' : '手势控制：关';
    menu.setAttribute('aria-pressed', String(active));
  }
}

function handleGesture(name) {
  if (name === 'CHAOS') {
    // 拆当前焦点礼物（复用 handleActivate 的爆发时序）
    let idx = gifts.focusedIndex();
    if (idx < 0) idx = gifts.firstAvailable();
    if (idx < 0) { gifts.resetAll(); idx = gifts.firstAvailable(); }
    if (idx >= 0) {
      gifts.focus(idx);
      document.querySelector(`.gift[data-index="${idx}"]`)?.click();
    }
  } else if (name === 'FORMED') {
    // 聚合回位：收起相框 + 树复位 + 礼物复位
    tree.setDissolve(false);
    if (dialog.isOpen()) dialog.hide();
    gifts.resetAll();
    toast('礼物已聚合回位');
  }
}

function handleGestureMove(dir) {
  gifts.focusNext(dir);
}

function handleGestureStatus(key, msg) {
  const bar = $('gesture-bar');
  const statusEl = $('gesture-status');
  if (key === 'error') {
    toast(msg ? `手势不可用：${msg}` : '手势不可用，请检查摄像头权限');
    bar.hidden = true;
    renderGestureUI(false);
    return;
  }
  if (key === 'stopped') {
    bar.hidden = true;
    renderGestureUI(false);
    return;
  }
  statusEl.textContent = GESTURE_STATUS_TEXT[key] ?? key;
  bar.hidden = false;
  renderGestureUI(true);
}

async function loadGesture() {
  if (!gesturePromise) gesturePromise = import('./gesture.js');
  return gesturePromise;
}

async function toggleGesture() {
  if (gesture?.isActive()) {
    gesture.stop(); // onStatus('stopped') 会复位 UI
    return;
  }

  try {
    const { initGesture } = await loadGesture();
    if (!gesture) {
      gesture = initGesture({
        video: $('gesture-video'),
        canvas: $('gesture-canvas'),
        debugMode: !!config.gesture.debug,
        scoreThreshold: config.gesture.scoreThreshold ?? 0.4,
        cooldown: config.gesture.cooldown ?? 900,
        moveThreshold: config.gesture.moveThreshold ?? 0.18,
        onGesture: handleGesture,
        onMove: handleGestureMove,
        onStatus: handleGestureStatus,
      });
    }
    renderGestureUI(true);
    gesture.start();
  } catch (err) {
    console.error('[Aurora Noël] 手势模块加载失败', err);
    toast('手势模块加载失败，请刷新后重试');
    renderGestureUI(false);
  }
}

function initGestureControl() {
  $('rail-gesture')?.addEventListener('click', toggleGesture);
  $('menu-gesture')?.addEventListener('click', () => {
    $('menu-panel').hidden = true;
    $('menu-toggle').setAttribute('aria-expanded', 'false');
    toggleGesture();
  });
  $('gesture-debug-toggle')?.addEventListener('click', () => {
    if (!gesture?.isActive()) return;
    const next = !gesture.isDebug();
    gesture.setDebug(next);
    $('gesture-debug-toggle').setAttribute('aria-pressed', String(next));
    $('gesture-debug-toggle').textContent = next ? '隐藏' : '预览';
  });
  $('gesture-debug-close')?.addEventListener('click', () => {
    gesture?.setDebug(false);
    $('gesture-debug-toggle').setAttribute('aria-pressed', 'false');
    $('gesture-debug-toggle').textContent = '预览';
  });
  renderGestureUI(false);
}

/* ------------------------------------------------------------
   启动
   ------------------------------------------------------------ */
function boot() {
  // 首屏始终用本地配置立即渲染，绝不等待后端；相框永不空白。
  if (!gallery.length) {
    console.info('[Aurora Noël] gallery 为空，礼物将弹出默认祝福卡。');
  }

  env = createEnvironment({ canvas: $('env-canvas'), reduceMotion });
  tree = createTree({ canvas: $('tree-canvas'), reduceMotion });
  dialog = createDialog({
    scrim: $('scrim'),
    root: $('photo-dialog'),
    frame: $('dialog-frame'),
    closeBtn: $('dialog-close'),
    retryBtn: $('dialog-retry'),
    image: $('dialog-image'),
    skeleton: $('dialog-skeleton'),
    fallback: $('dialog-fallback'),
    blessing: $('dialog-blessing'),
    caption: $('dialog-caption'),
    scene: $('scene'),
    reduceMotion,
    onClose: () => {
      tree.setDissolve(false);
      if (config.gift.oneTime === false && lastGiftIndex >= 0) gifts.restore(lastGiftIndex);
    },
  });
  gifts = createGifts({
    layer: $('gift-layer'),
    canvas: $('burst-canvas'),
    config: config.gift,
    reduceMotion,
    onActivate: handleActivate,
  });

  // 预加载所有相框照片：空闲时后台下载，拆礼物时秒显
  dialog.preload(gallery);

  env.resize(); env.start();
  tree.resize(); tree.start();
  gifts.mount();

  initCountdown();
  audio = initAudio();
  initNavigation();
  initGestureControl();

  // 进场动画：同一次会话只播放一次
  const overlay = $('intro-overlay');
  if (overlay) {
    let seen = false;
    try { seen = sessionStorage.getItem('aurora.intro') === '1'; } catch { /* 隐私模式 */ }
    if (seen) {
      overlay.remove();
    } else {
      try { sessionStorage.setItem('aurora.intro', '1'); } catch { /* 静默 */ }
      playIntro({ overlay, canvas: $('intro-canvas'), reduceMotion });
    }
  }
}

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!env) return;
    env.resize();
    tree.resize();
    gifts.relayout();
  }, 120);
});

function onMotionChange(e) {
  reduceMotion = e.matches;
  env?.setReduceMotion(reduceMotion);
  tree?.setReduceMotion(reduceMotion);
  gifts?.setReduceMotion(reduceMotion);
  dialog?.setReduceMotion(reduceMotion);
}
if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionChange);
else motionQuery.addListener?.(onMotionChange);

boot();
