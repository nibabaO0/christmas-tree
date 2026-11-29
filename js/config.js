/**
 * Aurora Noël · 单一配置源
 * -------------------------------------------------------------
 * 换图、调礼物数量、改倒计时/音频/后端地址，只改这个文件。
 * 组件代码（其余 js 文件）永远不需要改动。
 *
 * 【换图三步】
 *  1. 把图片放进 photos/（如 gift-02.jpg，建议 4:3 或 3:4，< 500KB）
 *  2. 修改下方 gallery 数组对应项的 src / alt / caption
 *  3. 本地预览后 git push（GitHub Pages 自动更新）
 *
 * src 一律使用以 ./ 开头的相对路径，保证 GitHub Pages 子路径部署不坏。
 */

export const config = {
  /** ★ 换图唯一入口：所有相框图片都来自这个数组（按礼物索引循环分配） */
  gallery: [
    { src: './photos/gift-01.webp', alt: '花冠少女与绿意', caption: '第 1 份惊喜' },
    { src: './photos/gift-02.webp', alt: '红联前的花冠少女', caption: '第 2 份惊喜' },
    { src: './photos/gift-03.webp', alt: '砖墙木栏边的花冠少女', caption: '第 3 份惊喜' },
    { src: './photos/gift-04.webp', alt: '灯笼下的花冠少女', caption: '第 4 份惊喜' },
    { src: './photos/gift-05.webp', alt: '爱心许愿墙前的花冠少女', caption: '第 5 份惊喜' },
    { src: './photos/gift-06.webp', alt: '粉色绒帽的自拍', caption: '第 6 份惊喜' },
    { src: './photos/gift-07.webp', alt: '手牵手坐在台阶上的合影', caption: '第 7 份惊喜' },
  ],

  gift: {
    /** 桌面礼物数量 12；768px 以下 8 个，480px 以下 5 个 */
    count: 12,
    /** 拆过的礼物是否一次性禁用 */
    oneTime: true,
    /** 焦点礼物索引（同时只有一个暖光礼物，暗示可点击） */
    focusIndex: 0,
    /** 8 款原创 Q 版娃娃为主 + 2 个经典礼盒作呼吸点（角色原创，无 IP 复刻） */
    icons: ['bellDoll', 'elfDoll', 'giftDoll', 'snowDoll', 'gingerDoll', 'coneSnowDoll', 'reindeerDoll', 'puppyDoll', 'bellDoll', 'gift', 'elfDoll', 'gift'],
    /** 桌面坐标（视口百分比，避开 v3 背景图树主体/挂件群/展台/帷幕/水印） */
    positions: [
      { x: 8, y: 15, s: 1.00 },
      { x: 92, y: 15, s: 0.92 },
      { x: 5, y: 28, s: 0.85 },
      { x: 95, y: 28, s: 0.85 },
      { x: 6, y: 42, s: 0.82 },
      { x: 94, y: 42, s: 0.82 },
      { x: 5, y: 55, s: 0.80 },
      { x: 95, y: 55, s: 0.80 },
      { x: 14, y: 68, s: 0.78 },
      { x: 86, y: 68, s: 0.78 },
      { x: 28, y: 80, s: 0.82 },
      { x: 72, y: 80, s: 0.82 },
    ],
    /** 手机坐标（768px 以下，8 个） */
    mobilePositions: [
      { x: 8, y: 14, s: 1.00 },
      { x: 92, y: 14, s: 0.96 },
      { x: 6, y: 28, s: 0.90 },
      { x: 94, y: 28, s: 0.90 },
      { x: 5, y: 42, s: 0.85 },
      { x: 95, y: 42, s: 0.85 },
      { x: 25, y: 78, s: 0.82 },
      { x: 75, y: 78, s: 0.82 },
    ],
  },

  countdown: {
    /** 留空 = 访问者本地时区的当年 12/25 00:00；也可填 '2026-12-25T00:00:00' */
    targetDate: '',
    mode: 'countdown', // 'countdown' | 'countup'
    afterText: 'Merry Christmas!',
  },

  audio: {
    /** 音乐默认开启：播放本地原曲文件 audio/jingle-bells.mp3 */
    musicOn: true,
    /** 背景音乐文件路径（相对路径，GitHub Pages 子路径可用） */
    musicSrc: './audio/jingle-bells.mp3',
    /** 打开礼物时的铃音音效（与背景音乐独立） */
    sfxOn: true,
    /** 背景音乐音量 0–1 */
    musicVolume: 0.32,
  },

  /** 图片替换入口（V5，开发态，默认隐藏） */
  revealEntry: false,

  /**
   * 手势控制（MediaPipe）——默认关闭，需用户显式点击开启并授权摄像头。
   * 手势语义对齐 Grand Tree：
   *   Open_Palm（张开手掌）→ 散开/爆发（拆当前焦点礼物）
   *   Closed_Fist（握拳）  → 聚合回位（收起相框 + 礼物复位）
   *   手部左右移动（x 坐标）→ 循环切换焦点礼物
   */
  gesture: {
    enabled: false,
    debug: false,
    /** 手势判定置信度阈值 */
    scoreThreshold: 0.4,
    /** 同一手势两次触发的最小间隔 ms（防一帧内连发） */
    cooldown: 900,
    /** 手部 x 越过该归一化阈值才触发一次焦点切换 */
    moveThreshold: 0.18,
  },
};
