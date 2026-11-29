/**
 * dialog.js · 相框模态层
 * -------------------------------------------------------------
 * 四通道关闭：× / 点遮罩 / ESC / 手机下滑 >80px。
 * focus trap + 滚动锁 + 关闭后焦点归位触发礼物。
 * 图片三态：暖色骨架 → 淡入加载 / 优雅降级卡 / 默认祝福卡（gallery 为空）。
 * 预加载用 new Image()，成功才把 src 赋给可见 <img>，杜绝破图图标。
 */

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function createDialog({
  scrim, root, frame, closeBtn, retryBtn, image, skeleton, fallback, blessing, caption,
  scene, reduceMotion, onClose,
}) {
  let isOpen = false;
  let lastTrigger = null;
  let lastPhoto = null;
  let loadToken = 0;
  let closeToken = 0;
  let reduced = !!reduceMotion;
  let prevHtmlOverflow = '';
  let prevBodyOverflow = '';
  /** 预加载成功的图片缓存：src → 已解码 Image，拆礼物时直接复用，秒显 */
  const imageCache = new Map();

  function lockScroll() {
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }

  function unlockScroll() {
    document.documentElement.style.overflow = prevHtmlOverflow;
    document.body.style.overflow = prevBodyOverflow;
  }

  function loadImage(photo) {
    const token = ++loadToken;
    lastPhoto = photo;
    caption.textContent = photo?.caption || '';
    image.classList.remove('is-loaded');
    image.removeAttribute('src');
    image.alt = '';
    skeleton.hidden = false;
    fallback.hidden = true;
    blessing.hidden = true;

    // gallery 为空 / 配错 → 默认祝福卡，保证「点击必有反馈」
    if (!photo || !photo.src) {
      skeleton.hidden = true;
      blessing.hidden = false;
      return;
    }

    // 命中预加载缓存：直接复用已解码图片，秒显
    const cached = imageCache.get(photo.src);
    if (cached && cached.complete && cached.naturalWidth) {
      applyLoaded(cached);
      return;
    }

    const pre = new Image();
    pre.decoding = 'async';
    pre.onload = () => {
      if (token !== loadToken || !isOpen) return;
      applyLoaded(pre);
    };
    pre.onerror = () => {
      if (token !== loadToken || !isOpen) return;
      skeleton.hidden = true;
      fallback.hidden = false;
    };
    pre.src = photo.src;
  }

  function applyLoaded(pre) {
    const media = image.parentElement;
    if (media && pre.naturalWidth && pre.naturalHeight) {
      const ratio = Math.max(0.5, Math.min(1.6, pre.naturalWidth / pre.naturalHeight));
      media.style.aspectRatio = String(ratio);
    }
    image.src = pre.src;
    image.alt = lastPhoto?.alt || '';
    image.classList.add('is-loaded');
    skeleton.hidden = true;
    fallback.hidden = true;
  }

  function show(photo, trigger) {
    closeToken++;
    isOpen = true;
    lastTrigger = trigger || null;
    root.hidden = false;
    scrim.hidden = false;
    frame.style.removeProperty('--drag-y');
    root.classList.remove('is-dragging');

    // 先落 DOM，再触发 transition，确保每次打开都有动画
    void root.offsetWidth;
    scrim.classList.add('is-visible');
    if (reduced) root.classList.add('is-open');
    else requestAnimationFrame(() => { if (isOpen) root.classList.add('is-open'); });

    lockScroll();
    loadImage(photo);
    closeBtn.focus({ preventScroll: true });
    scene.setAttribute('aria-hidden', 'true');
  }

  /** 爆发时序 t=300ms：遮罩先于相框淡入 */
  function showScrimOnly() {
    scrim.hidden = false;
    void scrim.offsetWidth;
    scrim.classList.add('is-visible');
  }

  function hide() {
    if (!isOpen) return;
    isOpen = false;
    closeToken++;
    root.classList.remove('is-open', 'is-dragging');
    scrim.classList.remove('is-visible');
    frame.style.removeProperty('--drag-y');

    const token = closeToken;
    const finish = () => {
      if (token !== closeToken || isOpen) return;
      root.hidden = true;
      scrim.hidden = true;
      scene.removeAttribute('aria-hidden');
      unlockScroll();
      onClose?.();

      // 焦点归位：优先回触发礼物；礼物已禁用则退回场景容器
      const target = lastTrigger;
      if (target && target.isConnected && !target.hasAttribute('aria-disabled')) {
        target.focus({ preventScroll: true });
      } else {
        scene.focus({ preventScroll: true });
      }
    };
    if (reduced) finish();
    else setTimeout(finish, 260);
  }

  function onKeydown(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      hide();
      return;
    }
    if (e.key !== 'Tab') return;

    const nodes = Array.from(root.querySelectorAll(FOCUSABLE))
      .filter(n => !n.disabled && n.getClientRects().length > 0);
    if (!nodes.length) {
      e.preventDefault();
      root.focus({ preventScroll: true });
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;

    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    } else if (!root.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }

  scrim.addEventListener('click', hide);
  closeBtn.addEventListener('click', hide);
  retryBtn.addEventListener('click', () => loadImage(lastPhoto));
  document.addEventListener('keydown', onKeydown);

  // 手机下滑关闭：仅在相框区域起手，阈值 >80px
  let swipeId = null;
  let startY = 0;
  frame.addEventListener('pointerdown', e => {
    if (!isOpen || e.pointerType !== 'touch' || e.target.closest('button')) return;
    swipeId = e.pointerId;
    startY = e.clientY;
  });
  frame.addEventListener('pointermove', e => {
    if (e.pointerId !== swipeId || reduced) return;
    const dy = e.clientY - startY;
    if (dy > 4) {
      root.classList.add('is-dragging');
      frame.style.setProperty('--drag-y', `${Math.min(dy, 200)}px`);
    }
  });
  const endSwipe = e => {
    if (e.pointerId !== swipeId) return;
    const dy = e.clientY - startY;
    swipeId = null;
    root.classList.remove('is-dragging');
    frame.style.removeProperty('--drag-y');
    if (dy > 80) hide();
  };
  frame.addEventListener('pointerup', endSwipe);
  frame.addEventListener('pointercancel', endSwipe);

  function setReduceMotion(value) { reduced = !!value; }

  /**
   * 预加载所有照片：页面初始化即开始后台下载，拆礼物时直接命中浏览器缓存，
   * 相框秒显，消除「点击后才加载」的等待感。
   * 用 Image + decode，失败静默（不影响后续按需加载）。
   */
  function preload(photos) {
    if (!Array.isArray(photos)) return;
    const list = photos.filter(p => p && p.src);
    if (!list.length) return;
    // 空闲时预载，避免抢占首屏关键资源
    const run = () => {
      list.forEach(p => {
        if (imageCache.has(p.src)) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { imageCache.set(p.src, img); };
        img.onerror = () => { /* 失败静默，点击时再按需加载 */ };
        img.src = p.src;
      });
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(run, { timeout: 2000 });
    } else {
      setTimeout(run, 300);
    }
  }

  return {
    show, showScrimOnly, hide, setReduceMotion, preload,
    isOpen: () => isOpen,
  };
}
