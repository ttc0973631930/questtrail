// Games and avatars. Uses helpers from index.html when called.
let game = null;
const AVATARS = [['🐼',0],['🦊',0],['🐸',0],['🐯',0],['🐰',0],['🐨',0],['🦁',50],['🐙',100],['🦄',200],['🤖',300],['👽',400],['🐲',500],
  ['🐶',0],['🐱',0],['🐧',0],['🦉',0],['🐢',0],['🐝',0],['🦋',25],['🐬',75],['🦖',150],['🦕',150],['🚀',250],['🧙',350],['🧑‍🚀',450],['🦸',600],['🧜',700],['🥷',800],['🌟',900],['👑',1000]];

function reward(n) { mine = { ...mine, xp: mine.xp + n }; put('students/' + uid, mine); }

function profile() {
  el('h2', `${mine.av || '🐼'} My avatar`);
  const r = row();
  AVATARS.forEach(([a, need]) => {
    const locked = mine.xp < need;
    const b = el('button', locked ? `🔒 ${need}⭐` : a, () => { mine = { ...mine, av: a }; put('students/' + uid, mine); }, (mine.av || '🐼') === a ? 'on' : '', r);
    b.disabled = locked;
    b.setAttribute('aria-label', locked ? `Locked until ${need} stars` : 'Choose ' + a);
  });
  const read = (mine.read || []).length;
  const right = s => Object.entries(mine.stats || {}).reduce((n, [k, v]) => n + (!s || k.startsWith(s + ' ') ? v.r : 0), 0);
  const badges = [
    ['🌱 First stars', mine.xp, 10], ['🔥 Star collector', mine.xp, 100], ['👑 Star royalty', mine.xp, 500], ['🌌 Star legend', mine.xp, 1000],
    ['📖 First book', read, 1], ['📚 Bookworm', read, 3], ['🦉 Wise reader', read, 5], ['🏰 Library master', read, 10],
    ['✅ 10 right answers', right(), 10], ['🎯 50 right answers', right(), 50],
    ...Object.keys(ICON).map(s => [`${ICON[s]} ${s} explorer: 10 right`, right(s), 10]),
    ['🎮 Game winner', mine.won ? 1 : 0, 1], ['🧩 Memory master: 5 matches', mine.matches || 0, 5], ['🎈 Balloon champion: pop 10', mine.best || 0, 10]
  ];
  el('h2', `🎖️ My badges (${badges.filter(b => b[1] >= b[2]).length}/${badges.length})`);
  badges.forEach(([name, have, need]) => el('div', have >= need ? `✅ ${name}` : `🔒 ${name} (${have}/${need})`, null, 'item'));
}

function startMatch() {
  const pairs = [];
  for (let i = 0; i < 80 && pairs.length < 4; i++) {
    make();
    if (!pairs.some(p => p.q === card.q || p.a === card.a)) pairs.push(card);
  }
  const tiles = shuffle(pairs.flatMap((p, id) => [{ id, t: p.q }, { id, t: p.a }]));
  game = { type: 'match', tiles, open: [], done: [] };
  render();
}

function flipTile(i) {
  const g = game;
  if (g.done.includes(g.tiles[i].id)) return;
  if (g.open.length === 2) g.open = [];
  if (g.open.includes(i)) return;
  g.open.push(i);
  const [x, y] = g.open;
  if (g.open.length === 2 && g.tiles[x].id === g.tiles[y].id) {
    g.done.push(g.tiles[x].id);
    g.open = [];
    confetti();
    if (g.done.length === g.tiles.length / 2) { mine = { ...mine, won: true, matches: (mine.matches || 0) + 1 }; return reward(30); }
  }
  render();
}

function startPop() {
  const g = game = { type: 'pop', end: Date.now() + 30000, score: 0, note: '', over: false };
  make();
  const timer = setInterval(() => {
    if (game !== g || view !== 'games') return clearInterval(timer);
    const left = Math.ceil((g.end - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(timer);
      g.over = true;
      mine = { ...mine, won: mine.won || g.score >= 5, best: Math.max(mine.best || 0, g.score) };
      put('students/' + uid, mine);
      return render();
    }
    const t = document.getElementById('timer');
    if (t) t.textContent = `⏱️ ${left}s`;
  }, 250);
  render();
}

function pop(choice) {
  const g = game;
  if (g.over || Date.now() >= g.end) return;
  const right = choice === card.a;
  g.note = right ? '🎉 Pop! +5 ⭐' : `💨 Missed. It was ${card.a}.`;
  make();
  if (right) { g.score++; confetti(); reward(5); } else render();
}

function games() {
  el('h2', '🎮 Game room');
  const m = row();
  el('button', '🧩 Memory Match', startMatch, 'go', m);
  el('button', '🎈 Balloon Pop', startPop, 'go', m);
  Object.entries(MODES).forEach(([k, name]) => el('button', name, () => begin(k), 'go', m));
  if (!game) return el('p', 'Match questions to answers, or pop as many right answers as you can in 30 seconds.');
  if (game.extra) drawExtra();
  else if (game.type === 'match') {
    const board = row('tiles');
    game.tiles.forEach((t, i) => {
      const matched = game.done.includes(t.id), shown = matched || game.open.includes(i);
      el('button', shown ? t.t : '❓', () => flipTile(i), matched ? 'ok' : shown ? 'on' : '', board);
    });
    el('p', game.done.length === 4 ? '🏆 You matched them all! +30 ⭐' : 'Find the four pairs.');
  } else if (game.over) {
    el('p', `🏁 Time! You popped ${game.score}.`, null, 'big on');
  } else {
    el('p', `⏱️ ${Math.ceil((game.end - Date.now()) / 1000)}s`).id = 'timer';
    el('div', card.q, null, 'big on');
    const r = row('tiles');
    card.opts.forEach(o => el('button', '🎈 ' + o, () => pop(o), 'balloon', r));
    el('p', game.note);
  }
}
