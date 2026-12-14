import {dormArt} from './dorm-layout.js';
import {classroomArt} from './classroom-layout.js';
import {stadiumArt} from './stadium-layout.js';
import {laundryArt} from './laundry-layout.js';
import {danxinArt} from './danxin-layout.js';
import {hallArt} from './ball-hall-layout.js';

export const TEXT_SOURCES = {
  original: '《最坏的时光》 · 原文摘意',
  added: '校园日常 · 场景补写',
};

export const SCENE_NAMES = new Set(['dorm', 'canteen', 'class', 'library', 'court', 'pond']);
export const sceneAsset = name => {
  if (name === 'dorm') return `assets/${dormArt}`;
  if (name === 'artroom') return 'assets/optimized/artroom-illustration.webp';
  if (name === 'class') return `assets/${classroomArt}`;
  if (name === 'football') return `assets/${stadiumArt}`;
  if (name === 'wash') return laundryArt;
  if (name === 'ball') return hallArt;
  if (name === 'danxin') return `assets/${danxinArt}`;
  return `assets/${SCENE_NAMES.has(name) ? `${name}-v3.svg` : `${name}-mobile.webp`}`;
};

export const PHASE_TONES = ['#6885a52e', '#bfd4b500', '#dfd4a50a', '#d4caa219', '#d29b6255', '#263e78a3'];
export const PHASE_MESSAGES = ['', '上午上课了。', '饭堂的喧闹里，已经是中午了。', '午后的第一节课。', '走出饭堂，天色慢慢暖下来。', '灯亮了，又到了晚修。'];
export const PHASE_CHIME = [523, 659, 784];

export const STORY_RULES = [
  {event: 'room:enter', when: {kind: 'canteen', count: 1}, actions: [{type: 'phase', value: 0}]},
  {event: 'room:enter', when: {kind: 'canteen', count: 2}, actions: [{type: 'phase', value: 2}]},
  {event: 'room:enter', when: {kind: 'class', count: 1}, actions: [{type: 'phase', value: 1}]},
  {event: 'room:enter', when: {kind: 'class', count: 2}, actions: [{type: 'phase', value: 3}]},
  {event: 'room:enter', when: {kind: 'class', count: 3}, actions: [{type: 'phase', value: 5}]},
  {event: 'room:exit', when: {kind: 'canteen', count: 3}, actions: [{type: 'phase', value: 4}]},
];

export const OPEN_AREA_INTERACTIONS = {
  library: [[24, 42, '书架', '抽出一本书，里面夹着上一位读者忘记带走的纸条。'], [73, 58, '靠窗座位', '阳光落在空白页上。这里不催你交卷，也不问你写了多少。'], [51, 30, '借阅台', '借书卡放在桌边，翻页声从书架深处传来。']],
  court: [[25, 48, '篮球架', '篮网被风轻轻吹动。你记得投进第一颗球时，球落地的声音。'], [73, 67, '场边长椅', '把书包放下，拧开水瓶。此刻不必赶去下一节课。'], [51, 32, '球场边线', '沿着边线走一圈。那些一起打球的下午，好像还留在这里。']],
  pond: [[40, 62, '湖边栏杆', '湖面把天空分成很小的碎片。偶尔什么也不做，只站一会儿。'], [83, 70, '树下长椅', '晚风从书页之间穿过去。远处的铃声，在这里听着轻了一些。'], [49, 37, '桥头', '桥的另一端仍然是校园。今天可以慢一点走过去。']],
};

export const LANDMARK_SOURCE_IDS = new Set(['bridge', 'wash', 'platform', 'square', 'snack']);

