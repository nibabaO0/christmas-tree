/**
 * giftShapes.js · 内联 SVG 圣诞造型
 * -------------------------------------------------------------
 * 4 款礼盒：gift / stocking / apple / bell
 * 4 款通用 Q 版毛绒圣诞娃娃：bellDoll / elfDoll / giftDoll / snowDoll
 *
 * 版权边界：娃娃为原创通用造型（圆脸 / 豆豆眼 / 腮红 / 蝴蝶结 / 铃铛 / 挂环），
 * 不使用任何商业 IP 名称、不复制具体角色造型或海报版面。
 *
 * 技术约束：48×48 viewBox、class="gift-svg"、WRAP(inner, uid) 渐变 id 拼 uid
 * 防同页多实例冲突；只用基本形状 + linearGradient/radialGradient，零滤镜零外链。
 */

const WRAP = (inner, uid, extraDefs = '') => `
<svg class="gift-svg" viewBox="0 0 48 48" role="img" aria-hidden="true" focusable="false"
     xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="red-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F0525B"/><stop offset="0.55" stop-color="#D62828"/><stop offset="1" stop-color="#9E1420"/>
    </linearGradient>
    <linearGradient id="gold-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFE9A8"/><stop offset="0.5" stop-color="#F4C95D"/><stop offset="1" stop-color="#C9962E"/>
    </linearGradient>
    <radialGradient id="shine-${uid}" cx="0.35" cy="0.3" r="0.75">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="0.4" stop-color="#FFFFFF" stop-opacity="0.15"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </radialGradient>
    ${extraDefs}
  </defs>
  ${inner}
</svg>`;

/* ------------------------------------------------------------------
   4 款礼盒（保持原有造型不变）
   ------------------------------------------------------------------ */

/** 红金礼盒：盒身 + 十字丝带 + 蝴蝶结 */
function gift(uid) {
  return WRAP(`
    <ellipse cx="24" cy="43" rx="15" ry="2.6" fill="#000" opacity="0.28"/>
    <rect x="8" y="19" width="32" height="23" rx="2.5" fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.8"/>
    <rect x="6" y="15" width="36" height="7" rx="2" fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.8"/>
    <rect x="21" y="19" width="6" height="23" fill="url(#gold-${uid})"/>
    <rect x="6" y="17" width="36" height="3" fill="url(#gold-${uid})"/>
    <path d="M24 15 C24 9 15 6 13 11 C11 15 20 15 24 15 Z" fill="url(#gold-${uid})" stroke="#B8852A" stroke-width="0.6"/>
    <path d="M24 15 C24 9 33 6 35 11 C37 15 28 15 24 15 Z" fill="url(#gold-${uid})" stroke="#B8852A" stroke-width="0.6"/>
    <ellipse cx="24" cy="14.5" rx="3.2" ry="2.6" fill="#FBD97A" stroke="#B8852A" stroke-width="0.6"/>
    <rect x="8" y="19" width="32" height="23" rx="2.5" fill="url(#shine-${uid})"/>
  `, uid);
}

/** 圣诞袜：白色绒毛袜口 + 红袜身 + 金扣 + 雪花点缀 */
function stocking(uid) {
  return WRAP(`
    <ellipse cx="24" cy="43" rx="13" ry="2.4" fill="#000" opacity="0.26"/>
    <path d="M15 13 H31 V25 C31 31 27 34 23 37 C18 41 10 41 8 36 C6 31 12 27 15 24 Z"
          fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.8"/>
    <path d="M9 34 C11 39 18 40 24 36" fill="none" stroke="#F7E6C4" stroke-width="2.4" opacity="0.85"/>
    <rect x="13" y="10" width="20" height="7" rx="3.2" fill="#FBF7EC" stroke="#C9BFA6" stroke-width="0.7"/>
    <circle cx="23" cy="13.5" r="1.9" fill="url(#gold-${uid})" stroke="#B8852A" stroke-width="0.5"/>
    <path d="M20 27 l1 2 2 .4 -1.6 1.5 .4 2.1 -1.8-1 -1.8 1 .4-2.1 -1.6-1.5 2-.4 Z" fill="#FFF3D4" opacity="0.9"/>
    <rect x="15" y="13" width="18" height="1.4" fill="#FFFFFF" opacity="0.5"/>
  `, uid);
}

/** 红苹果：绿叶 + 果梗 + 高光 */
function apple(uid) {
  return WRAP(`
    <ellipse cx="24" cy="42" rx="12" ry="2.3" fill="#000" opacity="0.26"/>
    <path d="M24 14 C18 12 10 16 9 24 C8 33 15 40 22 40 C25 40 26 38 26 38 C26 38 27 40 30 40 C37 40 42 32 40 24 C38 16 30 12 24 14 Z"
          fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.8"/>
    <path d="M24 14 C23 9 24 6 26 4" fill="none" stroke="#6E4A2A" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 8 C31 4 37 5 38 8 C36 13 30 13 26 8 Z" fill="#3E9D5A" stroke="#2C7140" stroke-width="0.6"/>
    <path d="M27 10 C31 8 35 8 37 9" fill="none" stroke="#7BCB8F" stroke-width="0.7"/>
    <ellipse cx="17" cy="24" rx="4.5" ry="6" fill="url(#shine-${uid})" transform="rotate(-22 17 24)"/>
  `, uid);
}

/** 金色铃铛：铃身 + 红丝带蝴蝶结 + 铃舌 */
function bell(uid) {
  return WRAP(`
    <ellipse cx="24" cy="42" rx="12" ry="2.3" fill="#000" opacity="0.26"/>
    <path d="M24 10 C17 10 13 16 13 26 C13 31 10 33 9 35 C13 37 35 37 39 35 C38 33 35 31 35 26 C35 16 31 10 24 10 Z"
          fill="url(#gold-${uid})" stroke="#B8852A" stroke-width="0.8"/>
    <path d="M13 34 C18 36 30 36 35 34" fill="none" stroke="#E8B84B" stroke-width="1.2"/>
    <circle cx="24" cy="38" r="2.6" fill="#C9962E" stroke="#8A641C" stroke-width="0.5"/>
    <path d="M24 10 C23 6 18 5 16 8 C15 10 21 11 24 10 Z" fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.5"/>
    <path d="M24 10 C25 6 30 5 32 8 C33 10 27 11 24 10 Z" fill="url(#red-${uid})" stroke="#7C1019" stroke-width="0.5"/>
    <circle cx="24" cy="9.5" r="1.8" fill="#F4C95D"/>
    <path d="M18 16 C17 22 17 28 18 32" fill="none" stroke="#FFF6DC" stroke-width="1.6" opacity="0.55" stroke-linecap="round"/>
  `, uid);
}

/* ------------------------------------------------------------------
   4 款通用 Q 版毛绒圣诞娃娃（非 IP 复刻）
   Z 序：挂环 → 身体 → 头 → 耳/鬓发 → 帽/蝴蝶结 → 五官 → 腮红 → 绒毛高光 → 配饰
   ------------------------------------------------------------------ */

const DOLL = {
  ink: '#3A241E',        // 豆豆眼暖褐，非纯黑
  cream: '#FFF6E6',
  shade: '#E8C9A0',
  blush: '#F2A6A8',
  gold: '#F5C451',
  goldDeep: '#C9962E',
  red: '#E8697A',        // 珊瑚红，替代大红
  redDeep: '#B23A50',
  green: '#2A6B47',      // 松绿
  greenDeep: '#23614C',
  pink: '#F4A6C0',
  ice: '#A8D8C8',
  ginger: '#C88A3D',     // 姜饼棕
  gingerDeep: '#8B5A1F',
  fawn: '#B8845A',       // 小鹿棕
  fawnDeep: '#8B5A2A',
  waffle: '#D4A056',     // 甜筒华夫色
  waffleDeep: '#A07840',
};

function dollDefs(uid) {
  return `
    <radialGradient id="face-${uid}" cx="0.35" cy="0.3" r="0.78">
      <stop offset="0" stop-color="#FFFDF6"/>
      <stop offset="0.6" stop-color="${DOLL.cream}"/>
      <stop offset="1" stop-color="${DOLL.shade}"/>
    </radialGradient>
    <linearGradient id="goldSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.gold}"/><stop offset="1" stop-color="${DOLL.goldDeep}"/>
    </linearGradient>
    <linearGradient id="greenSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.green}"/><stop offset="1" stop-color="${DOLL.greenDeep}"/>
    </linearGradient>
    <linearGradient id="redSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.red}"/><stop offset="1" stop-color="${DOLL.redDeep}"/>
    </linearGradient>
    <linearGradient id="snowSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#E8E4DA"/>
    </linearGradient>
    <linearGradient id="pinkHair-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.pink}"/><stop offset="1" stop-color="#D97A9E"/>
    </linearGradient>
    <linearGradient id="brownHair-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#A57046"/><stop offset="1" stop-color="#6E4A2A"/>
    </linearGradient>
    <linearGradient id="gingerSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.ginger}"/><stop offset="1" stop-color="${DOLL.gingerDeep}"/>
    </linearGradient>
    <linearGradient id="waffleSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.waffle}"/><stop offset="1" stop-color="${DOLL.waffleDeep}"/>
    </linearGradient>
    <linearGradient id="fawnSuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.fawn}"/><stop offset="1" stop-color="${DOLL.fawnDeep}"/>
    </linearGradient>
    <linearGradient id="puppySuit-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${DOLL.cream}"/><stop offset="1" stop-color="${DOLL.shade}"/>
    </linearGradient>
  `;
}

const DOLL_RING = `<circle cx="24" cy="5" r="3" fill="none" stroke="#D4AF37" stroke-width="1.4"/><circle cx="24" cy="5" r="1.5" fill="none" stroke="#F5C451" stroke-width="0.6"/>`;

function dollBody(fill, collar = '') {
  return `
    <ellipse cx="24" cy="40" rx="10" ry="7" fill="${fill}"/>
    <ellipse cx="24" cy="40" rx="10" ry="7" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.2"/>
    ${collar}
  `;
}

function dollHead(uid, earFill) {
  return `
    <ellipse cx="24" cy="23" rx="16" ry="15" fill="url(#face-${uid})" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.2"/>
    <ellipse cx="9" cy="21" rx="3.2" ry="4.2" fill="${earFill}"/>
    <ellipse cx="39" cy="21" rx="3.2" ry="4.2" fill="${earFill}"/>
  `;
}

/** Q 版豆豆眼 rx1.8 ry2.5、大高光 r0.7、腮红 rx3.2 ry1.8 opacity 0.65 */
function dollFace({ blush = 0.65, sparkle = '' } = {}) {
  return `
    <ellipse cx="19" cy="24" rx="1.8" ry="2.5" fill="${DOLL.ink}"/>
    <ellipse cx="29" cy="24" rx="1.8" ry="2.5" fill="${DOLL.ink}"/>
    <circle cx="18.3" cy="23.2" r="0.7" fill="#FFFDF6"/>
    <circle cx="28.3" cy="23.2" r="0.7" fill="#FFFDF6"/>
    ${sparkle}
    <path d="M23 28.5 Q24 30.2 25 28.5" fill="none" stroke="#8A5A52" stroke-width="0.9"/>
    <ellipse cx="14.5" cy="28" rx="3.2" ry="1.8" fill="${DOLL.blush}" opacity="${blush}"/>
    <ellipse cx="33.5" cy="28" rx="3.2" ry="1.8" fill="${DOLL.blush}" opacity="${blush}"/>
    <path d="M12 19 C15 14 20 12 24.5 11.8" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.2" stroke-linecap="round"/>
  `;
}

/** 铃铛小金：金发绒球髻 + 金铃铛 + 红领结（最暖，用于焦点礼物） */
function bellDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#goldSuit-${uid})`, `<path d="M15 33 Q24 38 33 33 L31 37 Q24 41 17 37 Z" fill="${DOLL.cream}" opacity="0.95"/>`)}
    ${dollHead(uid, `url(#goldSuit-${uid})`)}
    <circle cx="10" cy="17" r="4.5" fill="url(#goldSuit-${uid})" stroke="#FFF3D4" stroke-width="0.7"/>
    <circle cx="38" cy="17" r="4.5" fill="url(#goldSuit-${uid})" stroke="#FFF3D4" stroke-width="0.7"/>
    <path d="M13 13 Q24 7 35 13" fill="none" stroke="${DOLL.gold}" stroke-width="1.6"/>
    ${dollFace()}
    <circle cx="24" cy="34" r="2.6" fill="#FFD166" stroke="${DOLL.goldDeep}" stroke-width="0.6"/>
    <path d="M22 35 Q24 36.6 26 35" fill="none" stroke="${DOLL.redDeep}" stroke-width="0.8"/>
    <path d="M24 32.5 L20.5 31 L20.5 34 Z" fill="${DOLL.red}"/>
    <path d="M24 32.5 L27.5 31 L27.5 34 Z" fill="${DOLL.red}"/>
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 绿帽小精灵：红锥帽 + 白绒球 + 青绿衣金滚边 + 拐杖糖 */
function elfDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#greenSuit-${uid})`, `<path d="M15 33 H33" stroke="${DOLL.gold}" stroke-width="1"/>`)}
    ${dollHead(uid, `url(#brownHair-${uid})`)}
    <path d="M16 16 L28 6 L33 16 Z" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.6"/>
    <circle cx="30" cy="5" r="2.6" fill="#FFFDF6"/>
    <ellipse cx="24.5" cy="16" rx="10" ry="2.4" fill="#FFFFFF"/>
    <path d="M16 21 Q20 17 24 20 Q28 17 32 21 Q28 19 24 21 Q20 19 16 21 Z" fill="url(#brownHair-${uid})"/>
    ${dollFace()}
    <path d="M37 30 L37 39" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M37 30 L37 39" stroke="${DOLL.red}" stroke-width="1" stroke-dasharray="3 3"/>
    <path d="M37 30 q4 -2 4 2 q0 4 -4 4" fill="none" stroke="${DOLL.red}" stroke-width="2"/>
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 粉发礼物娃娃：红金大蝴蝶结 + 珊瑚红斗篷 + 抱金礼盒 + 星形眼高光 */
function giftDoll(uid) {
  const sparkle = `<path d="M18.6 23.0 l0.5 1.1 1.1 0.5 -1.1 0.5 -0.5 1.1 -0.5 -1.1 -1.1 -0.5 1.1 -0.5 Z" fill="#FFFDF6"/>`;
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#redSuit-${uid})`, `<path d="M15 33 Q24 38 33 33" fill="none" stroke="${DOLL.cream}" stroke-width="1.6"/>`)}
    ${dollHead(uid, `url(#pinkHair-${uid})`)}
    <path d="M24 12 C24 6 16 4 14 9 C12 13 20 13 24 12 Z" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.5"/>
    <path d="M24 12 C24 6 32 4 34 9 C36 13 28 13 24 12 Z" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.5"/>
    <ellipse cx="24" cy="11.5" rx="2.2" ry="1.8" fill="${DOLL.gold}" stroke="${DOLL.goldDeep}" stroke-width="0.5"/>
    ${dollFace({ sparkle })}
    <rect x="21" y="33" width="6" height="6" rx="1" fill="${DOLL.gold}" stroke="${DOLL.goldDeep}" stroke-width="0.5"/>
    <path d="M24 33 V39 M21 36 H27" stroke="${DOLL.cream}" stroke-width="1"/>
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 雪绒娃娃：红毛线帽 + 冰蓝围巾 + 橙鼻 + 腮红加强 0.7 */
function snowDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#snowSuit-${uid})`, `<path d="M14 34 Q24 39 34 34" fill="none" stroke="#E8E4DA" stroke-width="1"/>`)}
    ${dollHead(uid, '#FFFDF6')}
    <path d="M12 18 Q24 8 36 18 L34 12 Q24 5 14 12 Z" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.6"/>
    <ellipse cx="24" cy="17" rx="11" ry="2" fill="#FFFFFF"/>
    <circle cx="24" cy="6" r="3" fill="#FFFFFF"/>
    ${dollFace({ blush: 0.7 })}
    <path d="M24 25.5 L27.4 27 L24 28.3 Z" fill="#F5A524"/>
    <path d="M16 31 Q24 34 32 31 L32 34 Q24 37 16 34 Z" fill="${DOLL.ice}"/>
    <path d="M30 34 L33 40" stroke="${DOLL.ice}" stroke-width="2.6" stroke-linecap="round"/>
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/* ------------------------------------------------------------------
   4 款新增原创 Q 版毛绒娃娃（Q 版盲盒挂件语言，角色原创）
   ------------------------------------------------------------------ */

/** 姜饼熊：姜饼棕圆润小熊 + 糖霜点缀 + 红蝴蝶结 */
function gingerDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#gingerSuit-${uid})`, `<path d="M15 34 Q24 38 33 34" fill="none" stroke="#FFF3D4" stroke-width="1.4"/>`)}
    ${dollHead(uid, `url(#gingerSuit-${uid})`)}
    <circle cx="20" cy="41" r="0.9" fill="#FFF3D4" opacity="0.85"/>
    <circle cx="28" cy="43" r="0.9" fill="#FFF3D4" opacity="0.85"/>
    <circle cx="24" cy="39" r="0.9" fill="#FFF3D4" opacity="0.85"/>
    <path d="M18 32 C15 30 13 32 14 34 C15 36 21 35 24 33 C27 35 33 36 34 34 C35 32 33 30 30 32 Z" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.5"/>
    <circle cx="24" cy="33" r="1.5" fill="${DOLL.gold}" stroke="${DOLL.goldDeep}" stroke-width="0.4"/>
    ${dollFace()}
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 甜筒雪人：奶油漩涡帽 + 华夫甜筒身 + 薄荷围巾 */
function coneSnowDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#snowSuit-${uid})`, `<path d="M14 34 Q24 39 34 34" fill="none" stroke="#E8E4DA" stroke-width="1"/>`)}
    ${dollHead(uid, '#FFFDF6')}
    <path d="M16 12 Q20 6 24 10 Q28 6 32 12" fill="none" stroke="${DOLL.cream}" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>
    <circle cx="24" cy="8" r="2.8" fill="${DOLL.cream}" stroke="#D4B896" stroke-width="0.4"/>
    <path d="M14 30 L11 27 L14 25 Z" fill="${DOLL.green}" stroke="${DOLL.greenDeep}" stroke-width="0.4"/>
    <circle cx="11" cy="28.5" r="1.2" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.3"/>
    <path d="M16 31 Q24 34 32 31 L32 34 Q24 37 16 34 Z" fill="${DOLL.ice}"/>
    ${dollFace({ blush: 0.7 })}
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 小鹿：圆润小鹿 + 简洁原创鹿角 + 红鼻 + 奶油嘴 */
function reindeerDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#fawnSuit-${uid})`, `<path d="M15 34 Q24 38 33 34" fill="none" stroke="${DOLL.gold}" stroke-width="1"/>`)}
    ${dollHead(uid, `url(#fawnSuit-${uid})`)}
    <path d="M14 13 Q12 9 11 5" fill="none" stroke="${DOLL.fawnDeep}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M12 9 Q10 8 9 6" fill="none" stroke="${DOLL.fawnDeep}" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M34 13 Q36 9 37 5" fill="none" stroke="${DOLL.fawnDeep}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M36 9 Q38 8 39 6" fill="none" stroke="${DOLL.fawnDeep}" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="24" cy="27.5" rx="5" ry="3.5" fill="${DOLL.cream}" opacity="0.6"/>
    <circle cx="24" cy="26.5" r="1.8" fill="${DOLL.red}" stroke="${DOLL.redDeep}" stroke-width="0.5"/>
    <circle cx="15" cy="22" r="1" fill="#FFF3D4" opacity="0.4"/>
    <circle cx="33" cy="22" r="1" fill="#FFF3D4" opacity="0.4"/>
    ${dollFace()}
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

/** 小狗：奶油绒毛垂耳小狗 + 红领圈金铃铛 */
function puppyDoll(uid) {
  const inner = `
    ${DOLL_RING}
    ${dollBody(`url(#puppySuit-${uid})`, `<path d="M15 34 Q24 38 33 34" fill="none" stroke="${DOLL.red}" stroke-width="1.6"/>`)}
    ${dollHead(uid, `url(#puppySuit-${uid})`)}
    <ellipse cx="8" cy="28" rx="3.5" ry="8" fill="url(#puppySuit-${uid})" stroke="#D4B896" stroke-width="0.5"/>
    <ellipse cx="40" cy="28" rx="3.5" ry="8" fill="url(#puppySuit-${uid})" stroke="#D4B896" stroke-width="0.5"/>
    <ellipse cx="24" cy="27.5" rx="4.5" ry="3" fill="#FFFDF6" opacity="0.5"/>
    <path d="M16 35 Q24 38 32 35" fill="none" stroke="${DOLL.red}" stroke-width="1.8"/>
    <circle cx="24" cy="37.5" r="2" fill="${DOLL.gold}" stroke="${DOLL.goldDeep}" stroke-width="0.4"/>
    <path d="M24 39 L24 40" stroke="${DOLL.goldDeep}" stroke-width="0.5"/>
    ${dollFace()}
  `;
  return WRAP(inner, uid, dollDefs(uid));
}

const SHAPES = { gift, stocking, apple, bell, bellDoll, elfDoll, giftDoll, snowDoll, gingerDoll, coneSnowDoll, reindeerDoll, puppyDoll };

/**
 * 返回指定造型的 SVG 字符串。uid 保证同页多实例渐变 id 不冲突。
 */
export function giftShape(type, uid) {
  const fn = SHAPES[type] || gift;
  return fn(uid);
}

export const GIFT_TYPES = Object.keys(SHAPES);
