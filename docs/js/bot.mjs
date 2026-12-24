/** 登る順番の一覧だけを頼りに進む自動操縦。タイトル画面、撮影、クリア確認に使う */
export function createBot(lv, route = lv.route, goal = lv.goal) {
  let i = 0;
  return s => {
    const { p } = s, k = { left: false, right: false, up: false, down: false, jump: false }, c = lv.climbs[route[i]], to = x => { if (Math.abs(x - p.x) > 2.5) k[x > p.x ? 'right' : 'left'] = true; else return true; };
    if (p.st === 'climb') {
      const n = lv.climbs[route[i + 1]];
      if (c.mid && p.c.id === c.id && p.y < n.bottom - 8) { to(n.x); if (p.c.id === n.id) i++; } else if (p.c.mid || p.c.id !== c?.id || !c) { k.up = true; } else { k.up = true; if (Math.abs(p.x - c.x) > 3 && c.w > 30) to(c.x); }
      if (c.mid && p.c.id === n.id) i++;
      return k;
    }
    if (p.st === 'mantle' || p.st === 'slip') { k.up = true; return k; }
    while (route[i] !== undefined && p.st === 'ground' && p.y <= lv.climbs[route[i]].top + 0.5) i++;
    // 嵐に飲まれて下の段へ戻ったときは、順番も戻す
    while (i > 0 && p.st === 'ground' && p.y > (lv.climbs[route[i]] ?? { bottom: goal[1] }).bottom + 30) i--;
    const n = lv.climbs[route[i]]; if (!n) { to(goal[0]); return k; }
    if (to(n.x) && p.st === 'ground') k.up = true;
    const b = p.st === 'ground' && lv.blocks.find(b => b.top === p.y && p.x >= b.x0 && p.x <= b.x1);
    if (p.st === 'air' || (b && ((k.right && b.x1 - p.x < 5) || (k.left && p.x - b.x0 < 5)))) k.jump = true;
    return k;
  };
}
