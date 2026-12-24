import { Route, stopsOn } from './cues.mjs';
// 高さは「地面からの標高」で書く。岩は手前ほど低く、上の段ほど奥にある
// climbs: [中心x, 幅, 下の標高, 上の標高, 手がかり]。手がかりのない壁は、どこにも登れる場所がない
const L = [
  { id: 'dawn', rock: 'slate', W: 1360, top: 480, start: 70, goal: [930, 480],
    blocks: [[-40, 1400, 40], [300, 1100, 124], [620, 1400, 214], [480, 1180, 318], [420, 900, 402], [640, 1010, 480], [1180, 1300, 130], [170, 318, 200], [1050, 1168, 396]],
    climbs: [[400, 26, 40, 124, 'goat hold light look'], [760, 26, 124, 214, 'goat hold light look'], [1000, 26, 214, 318, 'goat hold look'], [560, 26, 318, 402, 'goat hold look'], [730, 26, 402, 480, 'goat hold light look'],
      [1240, 26, 40, 130, 'hold'], [230, 26, 40, 200, 'hold'], [1110, 26, 318, 396, 'hold']],
    route: [0, 1, 2, 3, 4], flowers: [[1280, 130], [290, 200], [1150, 396]], goat: true,
    props: [['pine', 30, 40, 74], ['sign', 118, 40], ['bush', 170, 40, 15], ['pine', 345, 124, 58], ['bush', 520, 40, 17], ['pine', 560, 40, 88], ['pine', 610, 40, 62], ['rock', 700, 40, 16], ['bush', 860, 40, 14], ['pine', 930, 40, 96], ['pine', 985, 40, 70], ['bush', 1120, 40, 18], ['pine', 1330, 40, 90], ['bush', 480, 124, 12], ['pine', 900, 124, 64], ['rock', 850, 124, 12], ['bush', 1010, 124, 16], ['pine', 690, 214, 52], ['bush', 860, 214, 13], ['pine', 1290, 214, 84], ['pine', 1240, 214, 60], ['bush', 1200, 214, 16], ['bush', 900, 318, 14], ['pine', 800, 318, 66], ['pine', 505, 318, 44], ['bush', 690, 318, 12], ['pine', 450, 402, 60], ['bush', 840, 402, 14], ['pine', 675, 480, 56], ['bush', 780, 480, 12], ['pine', 985, 480, 46]], falls: [] },
  { id: 'valley', rock: 'moss', W: 1240, top: 540, start: 60, goal: [820, 540],
    blocks: [[-40, 1280, 40], [240, 760, 140], [794, 1280, 146], [900, 1180, 250], [420, 966, 346], [300, 650, 452], [560, 900, 540], [50, 172, 136], [1126, 1232, 236], [806, 956, 430]],
    climbs: [[330, 58, 40, 140, 'vine light'], [1050, 48, 146, 250, 'vine light'], [928, 38, 250, 346, 'vine light'], [505, 50, 346, 412, 'vine light', 'mid'], [562, 84, 384, 452, 'vine light'], [612, 38, 452, 540, 'vine light'],
      [110, 26, 40, 136, 'vine'], [1190, 26, 146, 236, 'vine'], [856, 26, 346, 430, 'vine']],
    route: [0, 1, 2, 3, 4, 5], flowers: [[148, 136], [1146, 236], [920, 430]],
    deco: [[620, 60, 86, 140], [700, 54, 230, 330], [1000, 50, 190, 244], [470, 60, 250, 330], [860, 60, 262, 336], [430, 44, 400, 446], [760, 70, 470, 534], [900, 40, 90, 140]],
    props: [['tree', 215, 40, 92], ['fern', 150, 40, 14], ['fern', 420, 40, 16], ['tree', 540, 40, 78], ['bush', 660, 40, 20], ['fern', 850, 40, 15], ['tree', 960, 40, 88], ['tree', 1100, 40, 70], ['bush', 1180, 40, 18], ['fern', 420, 140, 13], ['tree', 560, 140, 72], ['bush', 470, 140, 14], ['fern', 850, 146, 14], ['tree', 940, 146, 60], ['bush', 1110, 146, 13], ['fern', 1000, 250, 13], ['tree', 1130, 250, 66], ['fern', 780, 346, 13], ['tree', 640, 346, 64], ['bush', 600, 346, 12], ['fern', 450, 346, 14], ['tree', 345, 452, 70], ['fern', 400, 452, 12], ['fern', 700, 540, 14], ['tree', 870, 540, 60], ['bush', 660, 540, 14]],
    falls: [[728, 26, 140, 346], [777, 22, 40, 146], [1228, 20, 40, 146]] },
  { id: 'storm', rock: 'night', W: 1100, top: 650, start: 160, goal: [380, 650], storm: { wait: 5, speed: 12.5, slack: 128 },
    blocks: [[-40, 1140, 40], [200, 1000, 118], [420, 1140, 206], [240, 1000, 300], [140, 700, 380], [460, 980, 474], [520, 1060, 556], [300, 800, 650], [20, 130, 130], [1010, 1092, 290], [142, 250, 466]],
    climbs: [[270, 26, 40, 118, 'paint hold light look'], [900, 26, 118, 206, 'paint hold light look'], [500, 26, 206, 300, 'paint hold light look'], [310, 26, 300, 380, 'paint hold light look'], [650, 26, 380, 474, 'paint hold light look'], [920, 26, 474, 556, 'paint hold light look'], [580, 26, 556, 650, 'paint hold light look'],
      [75, 26, 40, 130, 'paint hold'], [1050, 26, 206, 290, 'paint hold'], [200, 26, 380, 466, 'paint hold']],
    route: [0, 1, 2, 3, 4, 5, 6], flowers: [[110, 130], [1074, 290], [228, 466]],
    props: [['dead', 20, 40, 60], ['pine', 420, 40, 76], ['pine', 500, 40, 58], ['rock', 640, 40, 16], ['pine', 760, 40, 84], ['pine', 1060, 40, 80], ['pine', 360, 118, 54], ['rock', 560, 118, 12], ['pine', 700, 118, 70], ['dead', 980, 118, 40], ['pine', 1100, 206, 62], ['rock', 700, 206, 14], ['pine', 800, 206, 60], ['pine', 270, 300, 48], ['dead', 780, 300, 50], ['pine', 950, 300, 64], ['pine', 160, 380, 60], ['rock', 440, 380, 12], ['pine', 520, 474, 52], ['dead', 760, 474, 46], ['pine', 1030, 556, 58], ['rock', 760, 556, 13], ['pine', 700, 650, 52], ['dead', 740, 650, 40]], falls: [] },
];
const SKY = 170, BASE = 70;   // 空の余白と、地面の下の厚み
export const LEVELS = L.map((l, n) => {
  const H = l.top + SKY + BASE, y = a => H - BASE - a;
  const climbs = l.climbs.map(([x, w, a0, a1, cues, mid], id) => ({ id, x, w, bottom: y(a0), top: y(a1), cues: Object.fromEntries(cues.split(' ').map(c => [c, true])), mid: !!mid }));
  const lv = { ...l, n, H, climbs, blocks: l.blocks.map(([x0, x1, a]) => ({ x0, x1, top: y(a) })).sort((p, q) => q.top - p.top),
    start: [l.start, y(40)], goal: [l.goal[0], y(l.goal[1])], flowers: l.flowers.map(([x, a], id) => ({ id, x, y: y(a) - 9 })),
    props: l.props.map(([k, x, a, s]) => ({ k, x, y: y(a), s })), deco: (l.deco ?? []).map(([x, w, a0, a1]) => ({ x, w, bottom: y(a0), top: y(a1) })), falls: l.falls.map(([x, w, a0, a1]) => ({ x, w, bottom: y(a0), top: y(a1) })) };
  if (l.goat) {
    // 山羊の道は、登る列のすぐ右をなぞる
    const pts = [[l.start + 74, y(40)]];
    for (const i of l.route) { const c = climbs[i], side = 21; pts.push([c.x + side, c.bottom], [c.x + side, c.top]); }
    pts.push([l.goal[0] + 24, y(l.goal[1])]); lv.path = new Route(pts); lv.stops = stopsOn(lv.path);
  }
  return lv;
});
