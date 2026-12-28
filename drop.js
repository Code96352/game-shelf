// つみきドロップ
class DropGame {
  static COLS = 9;
  static ROWS = 16;
  static SIZE = 30;
  static SHAPES = [[[1,1]], [[1,1,1]], [[1,0],[1,1]], [[1,1],[1,1]], [[1,0,1],[1,1,1]], [[0,1,0],[1,1,1]]];
  static COLORS = ['#f6c945', '#59c3a6', '#f27ca2', '#7aa7ff', '#b694e8', '#ff9f5a'];

  constructor() {
    this.ctx = $('cv').getContext('2d');
    this.best = Store.load('best');
    this.timer = null;
    $('l').onclick = () => this.move(-1);
    $('r').onclick = () => this.move(1);
    $('t').onclick = $('cv').onpointerdown = () => this.turn();
    $('d').onclick = () => this.down();
    $('again').onclick = $('retry').onclick = () => this.reset();
  }
  start() {
    this.reset();
    this.timer = setInterval(() => { if (!document.hidden) this.down(); }, 650);
  }
  stop() { clearInterval(this.timer); }
  reset() {
    this.board = Array.from({ length: DropGame.ROWS }, () => Array(DropGame.COLS).fill(0));
    this.score = 0;
    this.over = false;
    this.spawn();
    this.draw();
  }
  spawn() {
    const i = Math.floor(Math.random() * DropGame.SHAPES.length);
    this.piece = { shape: DropGame.SHAPES[i], color: DropGame.COLORS[i], x: 3, y: 0 };
    if (this.hits(this.piece.shape, this.piece.x, this.piece.y)) this.over = true;
  }
  // 壁や他の積み木にぶつかるか調べる
  hits(shape, x, y) {
    return shape.some((row, j) => row.some((v, i) => v &&
      (x + i < 0 || x + i >= DropGame.COLS || y + j >= DropGame.ROWS || this.board[y + j][x + i])));
  }
  move(dx) {
    const p = this.piece;
    if (!this.over && !this.hits(p.shape, p.x + dx, p.y)) p.x += dx;
    this.draw();
  }
  turn() {
    const p = this.piece;
    const turned = p.shape[0].map((_, i) => p.shape.map(row => row[i]).reverse());
    for (const shift of [0, -1, 1, -2]) {
      if (!this.over && !this.hits(turned, p.x + shift, p.y)) { p.shape = turned; p.x += shift; break; }
    }
    this.draw();
  }
  down() {
    if (this.over) return;
    const p = this.piece;
    if (!this.hits(p.shape, p.x, p.y + 1)) p.y++;
    else { this.fix(); this.clearLines(); this.spawn(); }
    this.draw();
  }
  fix() {
    const p = this.piece;
    p.shape.forEach((row, j) => row.forEach((v, i) => { if (v) this.board[p.y + j][p.x + i] = p.color; }));
  }
  clearLines() {
    const rest = this.board.filter(row => row.some(v => !v));
    const count = DropGame.ROWS - rest.length;
    while (rest.length < DropGame.ROWS) rest.unshift(Array(DropGame.COLS).fill(0));
    this.board = rest;
    this.score += count * count * 100;
    if (this.score > this.best) { this.best = this.score; Store.save('best', this.best); }
  }
  cell(x, y, color) {
    const s = DropGame.SIZE;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
  }
  draw() {
    const p = this.piece;
    this.ctx.clearRect(0, 0, 270, 480);
    this.board.forEach((row, y) => row.forEach((color, x) => { if (color) this.cell(x, y, color); }));
    p.shape.forEach((row, j) => row.forEach((v, i) => { if (v) this.cell(p.x + i, p.y + j, p.color); }));
    $('info').textContent = '得点 ' + this.score + '　最高 ' + this.best;
    $('ov').hidden = !this.over;
  }
  key(e, pressed) {
    const actions = { ArrowLeft: () => this.move(-1), ArrowRight: () => this.move(1), ArrowUp: () => this.turn(), ArrowDown: () => this.down() };
    if (pressed && actions[e.key]) { e.preventDefault(); actions[e.key](); }
  }
}
