// 手がかりの計算。描画から切り離してあり、ゲーム・ラボ・テストが同じ関数を使う

/** 手が着く高さの一覧。最初の手が first、以後は体が pull 上がるごとに1つ。上端から clear 以内には置かない */
export function holdHeights(wall, first = 35, pull = 7.4, clear = 8) {
  const out = [];
  for (let k = 0; first + pull * k <= wall - clear + 1e-9; k++) out.push(+(first + pull * k).toFixed(3));
  return out;
}

/** ペイントを塗るホールドの番号。最初と、以後は every 個おき。上端の縁は別に必ず塗る */
export const paintPicks = (n, every = 3) => Array.from({ length: n }, (_, i) => i).filter(i => i % every === 0);

/** 体が b だけ登ったときの両手の高さ。k 番の手は 35+7.4k に着き、体が2回ぶん上がるまでに次の位置へ移る */
export function handsAt(b, first = 35, pull = 7.4) {
  const t = Math.max(0, b) / pull, hand = side => {
    // この手が最後に着いた番号 k（左手は偶数、右手は奇数）
    const k = 2 * Math.floor((t - side) / 2) + side, u = t - k, m = u <= 1.25 ? 0 : (u - 1.25) / 0.75;
    return { h: first + pull * (k + 2 * m * m * (3 - 2 * m)), k, moving: m > 0 };
  };
  return [hand(0), hand(1)];
}

/** 折れ線の道。距離から位置を、位置からいちばん近い道のりを求める */
export class Route {
  constructor(pts) {
    this.pts = pts; this.at = [0];
    for (let i = 1; i < pts.length; i++) this.at.push(this.at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.length = this.at.at(-1);
  }
  point(d) {
    d = Math.min(this.length, Math.max(0, d));
    let i = 1; while (i < this.pts.length - 1 && this.at[i] < d) i++;
    const u = (d - this.at[i - 1]) / (this.at[i] - this.at[i - 1] || 1), a = this.pts[i - 1], b = this.pts[i];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  /** Godot の Curve2D.get_closest_offset に当たる。戻り値は { d: 道のり, dist: 道からの距離 } */
  closest(x, y) {
    let best = { d: 0, dist: Infinity };
    for (let i = 1; i < this.pts.length; i++) {
      const [ax, ay] = this.pts[i - 1], [bx, by] = this.pts[i], ux = bx - ax, uy = by - ay, l2 = ux * ux + uy * uy || 1;
      const u = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / l2)), dist = Math.hypot(x - ax - ux * u, y - ay - uy * u);
      if (dist < best.dist) best = { d: this.at[i - 1] + Math.sqrt(l2) * u, dist };
    }
    return best;
  }
}

/** 曲がり角を必ず含め、間隔が max を超えないように止まる位置を決める */
export function stopsOn(route, max = 30) {
  const out = [0];
  for (let i = 1; i < route.at.length; i++) {
    const a = route.at[i - 1], len = route.at[i] - a, n = Math.max(1, Math.ceil(len / max));
    for (let k = 1; k <= n; k++) out.push(a + len * k / n);
  }
  return out;
}

export const LEAD = { lead: 40, comeBack: 72, hop: 0.34, height: 6, rest: 0.25, ignore: 64 };

/** 先導する動物。プレイヤーとの道のりの差（gap）だけで、先へ跳ぶ・待つ・戻るを決める */
export class LeadAnimal {
  constructor(route, stops, opt = {}) {
    Object.assign(this, LEAD, opt); this.route = route; this.stops = stops;
    const widest = Math.max(...stops.slice(1).map((s, i) => s - stops[i]));
    // これより小さいと、前へ跳んだ直後に戻る条件も満たし、跳び続けてしまう
    if (!opt.unsafe) this.comeBack = Math.max(this.comeBack, this.lead + widest);
    this.stop = 0; this.from = 0; this.left = 0; this.pause = 0; this.gap = 0; this.state = 'wait'; this.dir = 1; this.hops = 0;
    [this.x, this.y] = route.point(stops[0]);
  }
  jump(to) { this.from = this.stop; this.stop = to; this.left = this.hop; this.state = to > this.from ? 'lead' : 'back'; this.hops++; }
  update(dt, px, py) {
    const near = this.route.closest(px, py);
    this.gap = this.stops[this.stop] - near.d; this.far = near.dist;
    if (this.straight) this.gap = Math.hypot(this.x - px, this.y - py);   // ラボ用: 直線距離で測る悪い例
    if (this.left > 0) {
      this.left = Math.max(0, this.left - dt);
      const u = 1 - this.left / this.hop, a = this.stops[this.from], [x, y] = this.route.point(a + (this.stops[this.stop] - a) * u);
      if (Math.abs(x - this.x) > 0.01) this.dir = Math.sign(x - this.x);
      this.x = x; this.y = y - this.height * 4 * u * (1 - u);
      if (!this.left) { this.pause = this.rest; return 'land'; }
      return null;
    }
    this.pause = Math.max(0, this.pause - dt); this.state = 'wait';
    if (near.dist > this.ignore) { this.state = 'ignore'; return null; }
    if (this.pause > 0 && this.gap > 0) return null;
    if (this.gap < this.lead && this.stop < this.stops.length - 1) { this.jump(this.stop + 1); return 'hop'; }
    if (this.gap > this.comeBack && this.stop > 0) { this.jump(this.stop - 1); return 'hop'; }
    return null;
  }
}

export const LOOK = { enter: 72, exit: 96, delay: 0.3 };

/** 頭の向き。入る距離と出る距離を分けて、境目での首振りを防ぐ */
export class LookCue {
  constructor(opt = {}) { Object.assign(this, LOOK, opt); this.target = null; this.time = 0; this.side = 0; this.turns = 0; }
  update(dt, x, y, markers) {
    if (this.target && (this.target.used || Math.hypot(this.target.x - x, this.target.y - y) > this.exit)) this.target = null;
    if (!this.target) {
      this.time = 0; let best = this.enter;
      for (const m of markers) { const d = Math.hypot(m.x - x, m.y - y); if (!m.used && d <= best) { best = d; this.target = m; } }
    } else this.time += dt;
    const dx = this.target ? this.target.x - x : 0, want = this.target && this.time >= this.delay ? (Math.abs(dx) < 7 ? 2 : Math.sign(dx)) : 0;
    if (want !== this.side) { this.side = want; this.turns++; }
    return this.side;   // -1 左 / 0 通常 / 1 右 / 2 正面の壁を見上げる
  }
}

/** WCAG の相対輝度とコントラスト比 */
const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i));
export const luminance = (r, g, b) => 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
export const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** 手がかりのある画像とない画像を比べ、変わった画素だけでコントラスト比を出す。sign で明るくなった側・暗くなった側に絞れる */
export function cueContrast(withCue, without, threshold = 12, sign = 0) {
  let a = 0, b = 0, n = 0;
  for (let i = 0; i < withCue.length; i += 4) {
    if (Math.max(Math.abs(withCue[i] - without[i]), Math.abs(withCue[i + 1] - without[i + 1]), Math.abs(withCue[i + 2] - without[i + 2])) < threshold) continue;
    const p = luminance(withCue[i], withCue[i + 1], withCue[i + 2]), q = luminance(without[i], without[i + 1], without[i + 2]);
    if (sign && Math.sign(p - q) !== sign) continue;
    a += p; b += q; n++;
  }
  return { ratio: n ? ratio(a / n, b / n) : 1, pixels: n };
}
