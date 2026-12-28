// アプリの入口：画面の切り替えとキー操作
const sound = new Sound();
const games = { drop: new DropGame(), pair: new PairGame(), tower: new TowerGame(sound) };
let current = null;

function show(name) {
  if (current) current.stop();
  current = games[name] || null;
  ['menu', ...Object.keys(games)].forEach(id => $(id).hidden = id !== name);
  if (current) current.start();
}

document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => show(b.dataset.go));
addEventListener('keydown', e => current && current.key(e, true));
addEventListener('keyup', e => current && current.key(e, false));
