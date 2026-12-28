// Tower UP

// 図形を描く道具
class Painter {
  constructor(ctx) { this.ctx = ctx; this.cam = 0; }
  box(x, y, w, h, color) { this.ctx.fillStyle = color; this.ctx.fillRect(x, y - this.cam, w, h); }
  oval(x, y, rx, ry, color) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, 0, 0, 7);
    this.ctx.fill();
  }
  triangle(points, color) {
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    points.forEach(([x, y]) => this.ctx.lineTo(x, y));
    this.ctx.fill();
  }
  spikes(list) { list.forEach(([x, y]) => this.triangle([[x-3,y+2], [x,y-4], [x+3,y+2]], '#f6c945')); }
  eye(x, y) {
    this.oval(x, y, 3.5, 4, '#fff');
    this.oval(x + 1, y + 0.5, 2, 2.5, '#000');
    this.oval(x + 1.6, y - 0.6, 0.8, 0.8, '#fff');
  }
}

// 画面に出てくる「もの」の基本形
class Thing {
  constructor(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; }
  touches(o) { return this.x < o.x + o.w && o.x < this.x + this.w && this.y < o.y + o.h && o.y < this.y + this.h; }
}

class Bullet extends Thing {
  constructor(x, y, speed, mine) { super(x, y, 9, 9); this.speed = speed; this.mine = mine; }
  update() { this.x += this.speed; }
  draw(p) { p.box(this.x, this.y, this.w, this.h, this.mine ? '#ffe94a' : '#7a1fa2'); }
}

// 主人公の怪獣
class Monster extends Thing {
  constructor() { super(20, 414, 24, 26); this.vy = 0; this.dir = 1; this.ground = true; this.wait = 0; }
  update(game) {
    const { keys, sound } = game;
    const dx = (keys.right ? 3 : 0) - (keys.left ? 3 : 0);
    if (dx) this.dir = Math.sign(dx);
    this.x = Math.max(0, Math.min(246, this.x + dx));
    if (keys.jump && this.ground) { this.vy = -9.5; sound.jump(); }
    const feet = this.y + this.h;
    this.vy = Math.min(9, this.vy + 0.45);
    this.y += this.vy;
    this.ground = false;
    for (const f of game.floors) {
      if (this.vy >= 0 && feet <= f.y && this.y + this.h >= f.y && this.x + this.w > f.x && this.x < f.x + f.w) {
        this.y = f.y - this.h; this.vy = 0; this.ground = true;
      }
    }
    if (this.wait > 0) this.wait--;
    if (keys.fire && !this.wait) {
      sound.fire();
      this.wait = 22;
      game.bullets.push(new Bullet(this.x + 8, this.y + 8, 6 * this.dir, true));
    }
  }
  draw(p) {
    p.ctx.save();
    p.ctx.translate(this.x + 12, this.y - p.cam);
    p.ctx.scale(this.dir, 1);
    Monster.paint(p, '#1f5fe0', '#1d55b8', '#cfe6ff');
    p.ctx.restore();
  }
  static paint(p, blue, back, belly) {
    p.triangle([[-4,14], [-18,23], [-3,23]], blue);
    [[-7,6], [-10,12], [-11,18]].forEach(([x, y]) => p.oval(x, y, 3, 3, back));
    p.oval(-5,23,4,3,blue); p.oval(6,23,4,3,blue);
    p.oval(0,16,9,8,blue); p.oval(3,18,5,5,belly);
    p.oval(2,7,11,9,blue); p.oval(10,15,4,2,blue);
    p.oval(1,5,4,4,'#fff'); p.oval(9,5,3.5,4,'#fff');
    p.oval(2,5.5,2.5,2.8,'#000'); p.oval(10,5.5,2.2,2.8,'#000');
    p.oval(3,4.3,1,1,'#fff'); p.oval(11,4.3,1,1,'#fff');
  }
}

// 敵の基本形。巻貝とイカはこれを引き継ぐ
class Enemy extends Thing {
  constructor(x, floor) { super(x, floor.y - 22, 22, 22); this.floor = floor; }
  update() {}
  // 攻撃を受けたとき。倒れたら true
  damage() { return true; }
  draw(p, monster) {
    p.ctx.save();
    p.ctx.translate(this.x + 11, this.y - p.cam);
    p.ctx.scale(this.facing(monster), 1);
    this.drawBody(p);
    p.ctx.restore();
  }
}

// 巻貝：左右に動く
class Snail extends Enemy {
  constructor(floor) { super(floor.x, floor); this.speed = 1; }
  update() {
    this.x += this.speed;
    if (this.x <= this.floor.x || this.x + this.w >= this.floor.x + this.floor.w) this.speed *= -1;
  }
  facing() { return this.speed > 0 ? 1 : -1; }
  drawBody(p) {
    p.oval(1,19,12,3,'#5cae4a'); p.oval(-5,21,3,2,'#3d8032'); p.oval(6,21,3,2,'#3d8032');
    p.spikes([[-10,6], [-4,3], [2,6]]);
    p.oval(-4,12,9,8,'#d98a2b'); p.oval(-4,12,5.5,5,'#f2b44d'); p.oval(-3,12,2,2,'#8a4f12');
    p.oval(8,11,6,7,'#5cae4a'); p.eye(9,8);
  }
}

// イカ：動かずに弾を撃つ
class Squid extends Enemy {
  constructor(floor, x) { super(x, floor); this.wait = 60; }
  update(game) {
    const m = game.monster;
    if (Math.abs(this.y - m.y) < 220 && --this.wait <= 0) {
      this.wait = 120;
      game.bullets.push(new Bullet(this.x + 7, this.y + 7, m.x < this.x ? -2.5 : 2.5, false));
    }
  }
  facing(monster) { return monster.x > this.x ? 1 : -1; }
  drawBody(p) {
    p.spikes([[-9,9], [-7,4], [-3,0]]);
    [-7, -2, 3, 8].forEach(x => p.oval(x,18,2,4,'#c2478f'));
    p.oval(0,9,9,10,'#e36bb0'); p.oval(2,13,5,4,'#ffd3ea');
    p.oval(-9,15,4,2,'#c2478f'); p.oval(10,13,3,2,'#c2478f');
    p.eye(0,7); p.eye(7,7);
  }
}

// 大型怪獣：ライフがなくなるまで倒れない
class Boss extends Enemy {
  constructor(floor) {
    super(194, floor);
    this.y = floor.y - 70; this.w = 64; this.h = 70;
    this.life = 10;
    this.wait = 90;      // 次に弾を撃つまでの時間
    this.rest = 200;     // 次にジャンプするまでの時間
    this.charge = 0;     // ジャンプ前のためている時間（震えて知らせる）
    this.jumping = false;
    this.vx = 0; this.vy = 0;
    this.dying = 0;      // やられる演出の残り時間
  }
  damage() { return --this.life <= 0; }
  update(game) {
    const m = game.monster;
    const ground = this.floor.y - this.h;
    if (this.jumping) {
      this.vy += 0.45;
      this.x += this.vx;
      this.y += this.vy;
      if (this.y >= ground) { // 着地
        this.y = ground; this.jumping = false; this.rest = 160 + Math.random() * 120;
        game.sound.tone(120, 40, 0.3, 'sawtooth', 0, 0.12);
      }
      return;
    }
    if (this.charge > 0) {
      if (--this.charge === 0) { // 主人公のいる場所をめがけて飛ぶ
        const target = Math.max(0, Math.min(270 - this.w, m.x + m.w / 2 - this.w / 2));
        this.jumping = true;
        this.vy = -11;
        this.vx = (target - this.x) / 49; // 49コマで着地する
        game.sound.jump();
      }
      return;
    }
    // 主人公が頂上にいるときだけジャンプする
    if (m.y + m.h <= this.floor.y && --this.rest <= 0) { this.charge = 45; return; }
    if (Math.abs(this.floor.y - m.y) < 150 && --this.wait <= 0) {
      this.wait = 90;
      const left = m.x < this.x;
      game.bullets.push(new Bullet(left ? this.x : this.x + this.w, this.floor.y - 20, left ? -2.5 : 2.5, false));
    }
  }
  // やられる演出を1コマ進める
  fall(sound) {
    this.dying--;
    this.y = Math.min(this.floor.y - this.h, this.y + 4);
    if (this.dying % 20 === 0) sound.kill();
  }
  draw(p, monster) {
    const c = p.ctx;
    const rate = this.dying ? this.dying / 120 : 1; // だんだん小さくなる
    const shake = this.charge || this.dying ? (Math.floor(Date.now() / 40) % 2 ? 3 : -3) : 0;
    const bottom = this.y + this.h - p.cam;
    if (!this.dying || Math.floor(this.dying / 6) % 2) { // やられる間は点滅
      c.save();
      c.translate(this.x + 32 + shake, bottom - 70 * rate);
      c.scale((monster.x > this.x + 32 ? 2.6 : -2.6) * rate, 2.6 * rate);
      Monster.paint(p, '#d9363e', '#8f1d2c', '#ffd9a8');
      c.restore();
    }
    if (this.dying) { // 爆発
      for (let i = 0; i < 6; i++) {
        const t = (120 - this.dying + i * 7) % 30;
        p.oval(this.x + 8 + (i * 29) % 56, bottom - 10 - (i * 37) % 60, t / 2, t / 2, i % 2 ? '#ffe94a' : '#ff9f1c');
      }
    } else {
      p.box(this.x, this.y - 12, 64, 6, '#333');
      p.box(this.x, this.y - 12, 6.4 * this.life, 6, '#ffe94a');
    }
  }
}

// ゲーム全体の進行
class TowerGame {
  // top: 階の数 / every: 何階ごとに敵がいるか / boss: 大型怪獣がいるか
  static STAGES = {
    1: { top: 24, every: 2, boss: false, key: 'towerBest' },
    2: { top: 36, every: 1, boss: false, key: 'towerBest2' },
    3: { top: 24, every: 2, boss: true, key: 'towerBest3' }
  };
  static GAP = 70;
  static BGM = [392,0,523,494,440,0,330,392,349,0,440,523,587,523,494,0];
  static KEYS = { ArrowLeft:'left', ArrowRight:'right', ArrowUp:'jump', ' ':'jump', z:'fire', Z:'fire', Enter:'fire' };

  constructor(sound) {
    this.sound = sound;
    this.painter = new Painter($('tc').getContext('2d'));
    this.stage = TowerGame.STAGES[1];
    document.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => {
      this.stage = TowerGame.STAGES[b.dataset.stage];
      document.querySelectorAll('[data-stage]').forEach(x => x.setAttribute('aria-pressed', x === b));
      b.blur();
      this.reset();
    });
    this.keys = {};
    $('tretry').onclick = () => this.reset();
    $('mute').onclick = () => {
      sound.mute = !sound.mute;
      $('mute').textContent = '音: ' + (sound.mute ? 'OFF' : 'ON');
    };
    document.querySelectorAll('[data-k]').forEach(b => {
      b.onpointerdown = () => this.keys[b.dataset.k] = true;
      b.onpointerup = b.onpointercancel = b.onpointerleave = () => this.keys[b.dataset.k] = false;
      b.oncontextmenu = e => e.preventDefault();
    });
  }
  start() {
    this.reset();
    let last = performance.now(), pool = 0;
    const loop = now => {
      this.frame = requestAnimationFrame(loop);
      pool += Math.max(0, Math.min(100, now - last));
      last = now;
      while (pool >= 1000 / 60) { pool -= 1000 / 60; if (!this.end) this.step(); }
      this.draw();
    };
    this.frame = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.frame); }
  reset() {
    const { GAP } = TowerGame;
    const { top, every, boss, key } = this.stage;
    this.record = Store.load(key);
    this.floors = [{ x: 0, y: 440, w: 270 }];
    this.enemies = [];
    this.bullets = [];
    this.monster = new Monster();
    this.keys = {};
    this.end = '';
    this.boss = null; // やられる演出中の大型怪獣
    this.time = 0;
    this.painter.cam = 0;
    let center = 135;
    for (let i = 1; i <= top; i++) {
      center = Math.max(65, Math.min(205, center + (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 60)));
      const floor = { x: center - 65, y: 440 - i * GAP, w: 130 };
      // 大型怪獣のステージは、頂上を広くして、その下の足場を左に寄せる
      if (boss && i === top - 1) floor.x = 0;
      if (boss && i === top) { floor.x = 0; floor.w = 270; }
      this.floors.push(floor);
      if (i < top && i % every === 0) {
        const snail = every === 1 ? i % 2 === 0 : i % 4 === 0;
        this.enemies.push(snail ? new Snail(floor) : new Squid(floor, floor.x + (center < 135 ? 104 : 4)));
      }
    }
    if (boss) this.enemies.push(new Boss(this.floors[top]));
    $('tov').hidden = true;
  }
  step() {
    if (this.boss) { // 撃破の演出中は、ほかの動きを止める
      this.boss.fall(this.sound);
      if (!this.boss.dying) this.finish(true);
      return;
    }
    this.time++;
    if (this.time % 12 === 1) {
      const f = TowerGame.BGM[Math.floor(this.time / 12) % TowerGame.BGM.length];
      if (f) this.sound.tone(f, f, 0.18, 'triangle', 0, 0.05);
    }
    const m = this.monster;
    m.update(this);
    this.enemies.forEach(e => e.update(this));
    for (const b of this.bullets) {
      b.update();
      if (b.mine) {
        const i = this.enemies.findIndex(e => b.touches(e));
        if (i >= 0) {
          b.x = -99;
          if (this.hitEnemy(this.enemies[i])) return;
        }
      } else if (b.touches(m)) return this.finish(false);
    }
    this.bullets = this.bullets.filter(b => b.x > -10 && b.x < 280);
    for (const e of [...this.enemies]) {
      if (!m.touches(e)) continue;
      if (m.vy > 0 && m.y + m.h - e.y < 14) {
        m.vy = -9;
        if (this.hitEnemy(e)) return;
      } else return this.finish(false);
    }
    if (!this.stage.boss && m.ground && m.y + m.h === this.floors[this.stage.top].y) return this.finish(true);
    this.painter.cam = Math.min(0, m.y - 260);
  }
  // 敵に攻撃が当たった。大型怪獣を倒したら演出を始めて true
  hitEnemy(enemy) {
    this.sound.kill();
    if (!enemy.damage()) return false;
    if (enemy instanceof Boss) {
      this.boss = enemy;
      enemy.dying = 120;
      this.bullets = [];
      return true;
    }
    this.enemies.splice(this.enemies.indexOf(enemy), 1);
    return false;
  }
  seconds(frames) { return (frames / 60).toFixed(2) + '秒'; }
  finish(cleared) {
    this.end = cleared ? 'Clear!' : 'Game Over';
    let note = '';
    if (cleared) {
      const isNew = !this.record || this.time < this.record;
      if (isNew) { this.record = this.time; Store.save(this.stage.key, this.time); }
      note = 'タイム ' + this.seconds(this.time) + (isNew ? '　新記録！' : '　最速 ' + this.seconds(this.record));
      this.sound.clear();
    } else this.sound.over();
    $('tmsg').textContent = this.end;
    $('tsub').textContent = note;
    $('tov').hidden = false;
  }
  draw() {
    const p = this.painter, m = this.monster;
    p.ctx.fillStyle = '#8fd3ff';
    p.ctx.fillRect(0, 0, 270, 480);
    for (let i = 0; i < 5; i++) {
      const x = (40 + i * 97) % 270, y = (i * 120 - p.cam * 0.3) % 600 - 40;
      p.oval(x,y,26,11,'#fff'); p.oval(x-8,y-7,13,11,'#fff'); p.oval(x+10,y-5,11,9,'#fff');
    }
    this.floors.forEach((f, i) => this.brick(f, i ? 12 : 40));
    const top = this.stage.top, goal = this.floors[top];
    if (!this.stage.boss) {
      p.box(goal.x + 62, goal.y - 40, 4, 40, '#fff');
      p.box(goal.x + 66, goal.y - 40, 24, 16, '#f27ca2');
    }
    this.enemies.forEach(e => e.draw(p, m));
    this.bullets.forEach(b => b.draw(p));
    m.draw(p);
    const level = Math.max(0, Math.min(top, Math.floor((440 - m.y - m.h) / TowerGame.GAP)));
    $('tinfo').textContent = '高さ ' + level + ' / ' + top + '階　' + this.seconds(this.time) +
      '　最速 ' + (this.record ? this.seconds(this.record) : 'なし');
  }
  brick(f, h) {
    const p = this.painter;
    p.box(f.x, f.y, f.w, h, '#c4452f');
    for (let y = 0; y < h; y += 8) {
      p.box(f.x, f.y + y, f.w, 1, '#f1d2bd');
      for (let x = y % 16 ? 8 : 0; x < f.w; x += 16) p.box(f.x + x, f.y + y, 1, Math.min(8, h - y), '#f1d2bd');
    }
  }
  key(e, pressed) {
    const name = TowerGame.KEYS[e.key];
    if (name && !(pressed && this.end)) { e.preventDefault(); this.keys[name] = pressed; }
  }
}
