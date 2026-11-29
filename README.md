# Aurora Noël · 圣诞氛围互动网站

深蓝极夜 + 流动极光 + 发光圣诞树 + 悬浮礼物。点击礼物 → 粒子爆发 → 弹出可自行替换的图片相框。

**纯静态站，零后端、零构建**：原生 HTML + CSS + ES module JS，没有 npm、没有打包、没有服务器。push 到 GitHub 即可被 Pages 直接托管，手机浏览器可访问。

本次优化：
- **原版背景音乐**：`audio/jingle-bells.mp3` 是真实的《Jingle Bells》原曲（160kbps / 48kHz，约 19 秒循环），默认开启，首次交互后自动播放，可随时开关。已替换掉早期合成的失真音频。
- **Q 版毛绒圣诞娃娃**：融入「铃铛小金 / 绿帽精灵 / 粉发礼物 / 雪绒娃娃」四款原创通用造型（圆脸豆豆眼、腮红、蝴蝶结、铃铛、挂环），作为悬浮盲盒挂件、树上挂饰、礼物堆探头、进场动画与点击粒子——神似圣诞盲盒语言，不复制任何商业 IP。
- **圣诞树重设计**：按参考图改为 7 层实心彩灯锥（620 光点 + 约 93 颗大彩球 + 3.25 圈螺旋灯带 + 8 道星芒 + 44 件树下礼物），更饱满璀璨。
- **六张照片**：`photos/gift-01.jpg` ~ `gift-06.jpg` 已按你给的顺序配置好，相框按每张图的真实比例自适应显示（竖图/横图都完整呈现，不裁切）。
- **爱心惊喜按钮**：画面正中央的「拆一份惊喜」改为红色爱心造型，外围旋转炫光环绕。
- **进场动画**：首次进入播放约 2.6 秒的圣诞雪花 + 爱心 + 娃娃汇聚动画，之后自动淡出（同一会话只播一次）。
- **移除留言墙**：页面更聚焦，零后端、无网络请求。

---

## 1. 本地预览

需要任意静态 HTTP 服务器（ES module 不能用 `file://` 打开）：

```bash
# Python
python3 -m http.server 8080
# 或 Node
npx http-server . -p 8080
```

浏览器打开 <http://localhost:8080/>。

## 2. 发布到 GitHub Pages

两种方式任选：

**A. 仓库设置（最简单）**
1. 把 `aurora-noel/` 里的内容推到仓库（若仓库根目录就是本项目，直接推全部文件）。
2. 仓库 → Settings → Pages → Source 选 `Deploy from a branch` → `main` / `/ (root)` → Save。
3. 打开 `https://<用户名>.github.io/<仓库名>/`。

**B. GitHub Actions（已附配置）**
1. Settings → Pages → Source 选 `GitHub Actions`。
2. 使用 `.github/workflows/deploy.yml`；若项目不在仓库根目录，把 `path: .` 改成 `path: aurora-noel`。
3. 每次 push 自动部署。

> `.nojekyll` 已包含，避免 Jekyll 处理静态文件。所有资源使用 `./` 相对路径，子路径部署不会 404。

---

## 3. ★ 换图（核心需求，3 步）

1. 把图片放进 `photos/`（如 `gift-02.jpg`，建议 4:3 / 3:4、< 500KB）。
2. 打开**唯一配置文件** `js/config.js`，修改 `gallery` 数组：

   ```js
   gallery: [
     { src: './photos/gift-02.jpg', alt: '招财静宝与圣诞树的合影', caption: '平安夜 · 2024' },
   ],
   ```

3. 预览无误后 `git push`，等 GitHub Pages 更新。

- 配 N 张图时，第 i 个礼物弹 `gallery[i % N]`，实现「每份礼物不同惊喜」。
- 只配 1 张时，所有礼物弹同一张。
- `gallery` 为空 / 图片失效 → 自动显示默认祝福卡 / 优雅降级卡，不破图、不白屏。
- 完整说明见 [`photos/README.md`](./photos/README.md)。

---

## 4. 可配置项（都在 `js/config.js`）

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `gallery[]` | 6 张 | 换图唯一入口，`{src, alt, caption?}`；已按你给的顺序配置 |
| `gift.count` | `8` | 桌面礼物数；768px 以下 6 个、480px 以下 4 个 |
| `gift.oneTime` | `true` | 拆过的一次性禁用 |
| `gift.icons` | 混合 | 每份礼物造型：`bellDoll` / `elfDoll` / `giftDoll` / `snowDoll` / `gift` 等 |
| `countdown.targetDate` | `''` | 空 = 当年 12/25 00:00 本地时区 |
| `countdown.afterText` | `'Merry Christmas!'` | 到点静态文案 |
| `audio.musicOn` | `true` | 背景音乐《Jingle Bells》原曲默认开启 |
| `audio.musicSrc` | `'./audio/jingle-bells.mp3'` | 原曲音频文件（相对路径） |
| `audio.sfxOn` | `true` | 拆礼物铃音默认开启 |
| `audio.musicVolume` | `0.32` | 背景音乐音量 0–1 |
| `revealEntry` | `false` | 开发态换图入口开关 |

**背景音乐**：播放本地原曲文件 `audio/jingle-bells.mp3`（真实《Jingle Bells》录音，160kbps / 48kHz，约 19 秒循环）。默认开启，受浏览器 autoplay 策略限制，会在**首次点击/触摸/按键后自动开始播放**；右上角或菜单里的「背景音乐」按钮可随时开关，偏好存 localStorage。想换别的歌，替换该 mp3 文件（或改 `audio.musicSrc` 指向你的文件）即可。音效（拆礼物铃音）独立开关。

**相框自适应**：相框会按每张图片的真实宽高比自动调整（`dialog.js`），竖图/横图都完整显示不裁切。`photos/` 里的照片已压缩到长边 1400px、单张 95–210KB。

**纯静态保证**：全站零网络请求、零后端依赖。

**进场动画**：首次打开播放约 2.6 秒的雪花 + 爱心汇聚动画（`js/intro.js`），同一浏览器会话（sessionStorage）只播一次；刷新当前标签页不会再播，关掉标签重新打开会再播。在 `js/main.js` 的 boot() 里可调整。

---

## 5. 礼物造型（含 Q 版毛绒娃娃）

所有造型均为 `js/giftShapes.js` 里的内联 SVG（渐变 + 高光，缩放无损）。四款原创通用 Q 版圣诞娃娃采用「圆脸豆豆眼 + 腮红 + 蝴蝶结/铃铛/挂环」的盲盒挂件语言，**不复制任何商业 IP**：

| 类型 | 造型 |
| --- | --- |
| `bellDoll` | 铃铛小金：金色绒球发髻 + 胸前金铃铛 + 红领结 |
| `elfDoll` | 绿帽精灵：红色圆锥帽 + 白绒球 + 绿衣金滚边 + 拐杖糖 |
| `giftDoll` | 粉发礼物：红金大蝴蝶结 + 珊瑚红斗篷 + 抱金礼盒 + 星形眼高光 |
| `snowDoll` | 雪绒娃娃：红毛线帽 + 冰蓝围巾 + 橙鼻 |
| `gift` / `stocking` / `apple` / `bell` | 经典礼盒 / 圣诞袜 / 红苹果 / 金铃铛 |

当前悬浮礼物序列：`['bellDoll','elfDoll','giftDoll','snowDoll','bellDoll','elfDoll','gift','snowDoll']`。娃娃还出现在树上挂饰、树下礼物堆探头、进场动画和点击粒子中。想调整分布，改 `js/config.js` 的 `gift.icons`；想改外观，编辑 `giftShapes.js`。详细视觉规范见 `design/03-popmart-visual.md`。

---

## 6. 交互与无障碍

- 礼物是原生 `<button>`，鼠标 click / 手机 tap / 键盘 Enter+Space 统一触发；热区 ≥ 64×64px。
- 爆发时序：t=0 回弹 → 80ms 粒子 → 300ms 遮罩 → 350ms 相框 → 550ms 音效峰值 → 800ms 稳定。
- 相框四通道关闭：× / 点遮罩 / ESC / 手机下滑 > 80px；带 focus trap、滚动锁、关闭后焦点归位。
- 倒计时 `aria-live="off"`，另有静态可读文本；到点切换文案，不会卡在全 0。
- `prefers-reduced-motion` 下关闭环境动效与粒子，相框瞬时出现。
- 所有文字使用系统字体回退栈，无外部 CDN 强依赖。

## 7. 性能设计

- 粒子与树灯用预渲染径向渐变 sprite + `drawImage`，避免逐帧 `shadowBlur`；动画只用 `transform` / `opacity`。
- 背景音乐为本地音频文件（1.27MB，22.05kHz 单声道），循环播放，无网络请求。
- 移动端粒子减半（120 → 60）、星点减半、树灯约 230 颗；DPR 上限 1.5 / 2。
- 爆发粒子与进场动画结束后均停止 `requestAnimationFrame`；页面隐藏时暂停画布循环。
- 首屏入场 ≤ 1.2s，代码资源约 40KB（不含图片与音频）。

## 8. 目录结构

```
aurora-noel/
├── index.html                   # 语义结构 / 层级 / a11y 属性
├── styles.css                   # 色板 / 字体 / 响应式 / 动效
├── js/
│   ├── config.js                # ★ 单一配置源（换图、造型、音乐都改这里）
│   ├── aurora.js                # 星点 + 视差飘雪 Canvas
│   ├── tree.js                  # 发光树 + 礼物堆 + 螺旋灯带 Canvas
│   ├── giftShapes.js            # 8 款 SVG 造型（4 款 Q 版娃娃 + 4 款经典礼物）
│   ├── gifts.js                 # 悬浮礼物 + 粒子爆发 Canvas
│   ├── dialog.js                # 相框模态 / 图片三态 / 焦点管理 / 比例自适应
│   ├── intro.js                 # 进场动画：雪花 + 爱心汇聚
│   └── main.js                  # 时序编排 / 倒计时 / 音乐 / 导航
├── photos/                      # ★ 六张照片（gift-01 ~ gift-06）
├── audio/                       # ★ Jingle Bells 原版音乐（jingle-bells.mp3）
├── .nojekyll
├── .github/workflows/deploy.yml # 可选 GitHub Actions
└── README.md
```
