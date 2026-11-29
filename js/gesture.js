/**
 * gesture.js · MediaPipe 手势识别（默认关闭，需用户显式开启）
 * -------------------------------------------------------------
 * 资源全部本地化，不依赖 CDN（纯静态站 / GitHub Pages 子路径可用）：
 *   - vision_bundle.mjs  自包含 ESM（导出 FilesetResolver / GestureRecognizer / DrawingUtils）
 *   - wasm/              SIMD 与 non-SIMD 两套 wasm + loader，按 isSimdSupported 自动选择
 *   - gesture_recognizer.task  float16 模型（约 8.4MB，首次开启时按需加载）
 *
 * 手势语义（对齐 Grand Tree）：
 *   Open_Palm（张开手掌） → CHAOS（散开 / 爆发）
 *   Closed_Fist（握拳）   → FORMED（聚合回位）
 *   手部左右移动（腕部 x）→ onMove(dir) 切换焦点礼物
 *
 * 生命周期：start() 加载模型 → 授权摄像头 → 识别循环；stop() 释放摄像头与模型。
 * 优雅降级：无摄像头 / 授权被拒 / 模型或 wasm 加载失败 → onStatus('error', msg)。
 *
 * 本模块由 main.js 动态 import()，确保 881KB 的 vision 包与 8.4MB 模型
 * 不会拖累首屏加载（仅用户主动开启时才拉取）。
 */

import { FilesetResolver, GestureRecognizer, DrawingUtils } from '../assets/models/vision_bundle.mjs';

const WASM_BASE = './assets/models/wasm';
const MODEL_PATH = './assets/models/gesture_recognizer.task';

const GESTURE_MAP = {
  Open_Palm: 'CHAOS',
  Closed_Fist: 'FORMED',
};

export function initGesture({
  onGesture,
  onMove,
  onStatus,
  video,
  canvas,
  debugMode = false,
  scoreThreshold = 0.4,
  cooldown = 900,
  moveThreshold = 0.18,
}) {
  let recognizer = null;
  let stream = null;
  let running = false;
  let raf = 0;
  let debug = !!debugMode;
  let debugCtx = null;
  let drawingUtils = null;
  let lastVideoTime = -1;

  let lastGestureName = null;
  let lastGestureAt = 0;
  let lastX = null;
  let lastMoveAt = 0;

  const status = (key, msg) => onStatus?.(key, msg);
  const panel = () => video?.parentElement || null;

  function syncDebugSize() {
    if (!video || !canvas) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw && vh) { canvas.width = vw; canvas.height = vh; }
  }

  function setDebugVisible(on) {
    debug = on;
    panel()?.classList.toggle('is-debug', on);
    if (on) syncDebugSize();
  }

  function releaseCamera() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    if (video) video.srcObject = null;
  }

  function stop() {
    if (!running) return;
    running = false;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    releaseCamera();
    recognizer = null;
    lastX = null;
    lastGestureName = null;
    lastVideoTime = -1;
    panel()?.classList.remove('is-debug');
    panel()?.setAttribute('hidden', '');
    status('stopped');
  }

  function handleResults(results) {
    if (!running) return;

    // 调试：摄像头画面 + 手部骨架
    if (debug && debugCtx && canvas) {
      debugCtx.clearRect(0, 0, canvas.width, canvas.height);
      for (const lm of results.landmarks || []) {
        drawingUtils.drawConnectors(lm, GestureRecognizer.HAND_CONNECTIONS, {
          color: '#FFD166', lineWidth: 2,
        });
        drawingUtils.drawLandmarks(lm, {
          color: '#EF476F', fillColor: '#FFF3D4', lineWidth: 1, radius: 3,
        });
      }
    }

    // 手势判定（score > 阈值，且同一手势冷却期内不重复触发）
    const gesture = results.gestures?.[0]?.[0];
    if (gesture && gesture.score >= scoreThreshold) {
      const mapped = GESTURE_MAP[gesture.categoryName];
      const now = performance.now();
      if (mapped && mapped !== lastGestureName && now - lastGestureAt >= cooldown) {
        lastGestureName = mapped;
        lastGestureAt = now;
        onGesture?.(mapped, gesture.categoryName, gesture.score);
      }
    }

    // 手部左右移动（腕部 landmark[0].x，归一化 0–1）
    const wristX = results.landmarks?.[0]?.[0]?.x;
    if (typeof wristX === 'number') {
      const now = performance.now();
      if (lastX === null) {
        lastX = wristX;
      } else if (Math.abs(wristX - lastX) >= moveThreshold && now - lastMoveAt >= 400) {
        const dir = wristX > lastX ? 1 : -1;
        lastX = wristX;
        lastMoveAt = now;
        onMove?.(dir);
      }
    }
  }

  function predictLoop() {
    if (!running) return;
    // 仅在新帧到达时识别，避免空转
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      try {
        const results = recognizer.recognizeForVideo(video, performance.now());
        handleResults(results);
      } catch (err) {
        status('error', '识别异常，已停止手势');
        stop();
        return;
      }
    }
    raf = requestAnimationFrame(predictLoop);
  }

  async function start() {
    if (running) return;
    running = true;

    try {
      status('downloading');

      const vision = await FilesetResolver.forVisionTasks(WASM_BASE);
      const base = { modelAssetPath: MODEL_PATH };
      try {
        recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: { ...base, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 1,
        });
      } catch {
        // GPU 不可用回退 CPU（老设备 / 某些浏览器）
        recognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: { ...base, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 1,
        });
      }

      status('camera');
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });

      video.muted = true;
      video.setAttribute('autoplay', '');
      video.setAttribute('playsinline', '');
      video.srcObject = stream;
      panel()?.removeAttribute('hidden'); // 容器保持 2px 隐藏态，视频照常解码
      await video.play();

      debugCtx = canvas?.getContext('2d');
      drawingUtils = debugCtx ? new DrawingUtils(debugCtx) : null;
      syncDebugSize();
      setDebugVisible(debug);

      status('ready');
      raf = requestAnimationFrame(predictLoop);
    } catch (err) {
      running = false;
      releaseCamera();
      recognizer = null;
      panel()?.setAttribute('hidden', '');

      const msg = err?.name === 'NotAllowedError' ? '摄像头授权被拒绝'
        : err?.name === 'NotFoundError' ? '未检测到摄像头'
        : err?.name === 'NotReadableError' ? '摄像头被其他应用占用'
        : err?.message || String(err);
      status('error', msg);
    }
  }

  return {
    start,
    stop,
    isActive: () => running,
    isDebug: () => debug,
    setDebug: setDebugVisible,
  };
}
