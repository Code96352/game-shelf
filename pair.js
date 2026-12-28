// 絵合わせ
class PairGame {
  constructor() {
    this.round = 0;
    $('shuffle').onclick = () => this.start();
  }
  start() {
    const cards = ['🍎','🐟','🌙','⭐','🍀','🎈','🐢','🍩'].flatMap(x => [x, x]);
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    this.open = [];
    this.moves = 0;
    this.found = 0;
    this.round++;
    $('cards').innerHTML = '';
    $('pinfo').textContent = '2枚めくってください';
    cards.forEach(face => {
      const button = document.createElement('button');
      button.textContent = '？';
      button.onclick = () => this.flip(button, face);
      $('cards').append(button);
    });
  }
  flip(button, face) {
    if (this.open.length === 2 || button.textContent !== '？') return;
    button.textContent = face;
    this.open.push(button);
    if (this.open.length < 2) return;
    this.moves++;
    const [a, b] = this.open;
    if (a.textContent === b.textContent) {
      this.found++;
      this.open = [];
    } else {
      const round = this.round;
      setTimeout(() => {
        if (round !== this.round) return;
        a.textContent = b.textContent = '？';
        this.open = [];
      }, 800);
    }
    $('pinfo').textContent = this.found === 8 ? '全部そろいました。' + this.moves + '回でクリア' : 'めくった回数 ' + this.moves;
  }
  stop() { this.round++; }
  key() {}
}
