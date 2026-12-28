// Ranks, leaderboard and Crown tournament. Uses helpers from index.html when called.
const RANKS = [['🪵','Wood',0],['🥉','Bronze',100],['🟠','Copper',250],['🥈','Silver',500],['🥇','Gold',900],['🔷','Sapphire',1400],['♦️','Ruby',2000],['💚','Emerald',2800],['💎','Diamond',3800],['👑','King',5000]];
const STAGES = ['', 'Crown Knock-out', 'Crown Semifinals', 'Crown Finals'];
const KEEP = [0, 4, 2, 1]; // players who survive each round
const rankOf = (xp, id) => id === AK ? RANKS[9] : RANKS.filter(r => xp >= r[2]).pop();
const everyone = () => Object.entries(store).filter(([k]) => k.startsWith('students/')).map(([k, v]) => ({ ...v, id: k.slice(9) }));
const qualifiers = () => everyone().filter(p => p.xp >= RANKS[9][2]).sort((a, b) => b.xp - a.xp).slice(0, 10);

function board() {
  el('h2', '🏆 Leaderboard');
  const all = everyone().sort((a, b) => b.xp - a.xp);
  const rows = [...all.filter(p => p.id === AK), ...all.filter(p => p.id !== AK).slice(0, 10)];
  rows.forEach(p => {
    const [icon, name] = rankOf(p.xp, p.id), admin = p.id === AK;
    el('div', `${icon} ${name} · ${p.av || '🐼'} ${p.nick}: ${p.xp} ⭐${admin ? ' (Admin)' : ''}`, null, admin ? 'item glow' : 'item');
  });
}

function crown() {
  const ev = store['event/crown'] || { round: 0 };
  el('h2', '👑 Crown tournament');
  if (game?.crown) return playRound();
  const next = RANKS.find(r => mine.xp < r[2]);
  const [icon, name] = rankOf(mine.xp, uid);
  el('p', `Your rank: ${icon} ${name}` + (uid !== AK && next ? `. ${next[2] - mine.xp} ⭐ to ${next[1]}.` : ''), null, uid === AK ? 'item glow' : 'item');
  el('p', RANKS.map(r => `${r[0]} ${r[1]} ${r[2]}+`).join('  ·  '));
  if (uid === AK && mine.xp < 5000) el('p', `To enter the tournament, the admin must earn it too: ${5000 - mine.xp} ⭐ to go.`);
  if (ev.champ && store['students/' + ev.champ]) el('p', `🎉 Champion: ${store['students/' + ev.champ].nick} 👑`, null, 'qtext');
  if (!ev.round) {
    const q = qualifiers();
    el('p', `Qualified now (top 10 with 5000+ ⭐): ${q.map(p => p.nick).join(', ') || 'nobody yet'}.`);
    if (isAdmin && q.length > 1) el('button', '🚩 Start the Knock-out', () => put('event/crown', { round: 1, players: q.map(p => p.id), scores: {} }), 'go');
    return;
  }
  el('h2', `⚔️ ${STAGES[ev.round]}`);
  el('p', `10 questions, one try each. The best ${KEEP[ev.round]} go through; faster time wins a tie.`);
  ev.players.filter(id => store['students/' + id]).forEach(id => {
    const s = ev.scores[id];
    el('div', `${store['students/' + id].nick}: ${s ? `${s.right}/10` : 'not played yet'}`, null, 'item');
  });
  if (ev.players.includes(uid) && !ev.scores[uid]) el('button', '▶️ Play my round', startRound, 'go');
  if (isAdmin) sure('crown', 'Close this round', closeRound, row());
}

function startRound() {
  game = { crown: true, round: store['event/crown'].round, n: 0, right: 0, start: Date.now() };
  crownQuestion();
  saveScore();
}

function crownQuestion() {
  const mineSubject = subject, names = Object.keys(ICON);
  subject = names[rnd(0, names.length - 1)];
  make();
  game.subject = subject;
  subject = mineSubject;
}

function saveScore() {
  const ev = store['event/crown'];
  if (!ev || ev.round !== game.round) { game = null; return render(); }
  put('event/crown', { ...ev, scores: { ...ev.scores, [uid]: { right: game.right, ms: Date.now() - game.start } } });
}

function playRound() {
  if (game.n >= 10) {
    el('p', `🏁 Done! You scored ${game.right}/10.`, null, 'big on');
    el('button', 'Back to the tournament', () => { game = null; render(); }, 'go');
    return;
  }
  el('p', `Question ${game.n + 1} of 10 · ${ICON[game.subject]} ${game.subject}`);
  el('div', card.q, null, 'big on');
  const r = row('row tiles');
  card.opts.forEach(o => el('button', o, () => {
    const ok = o === card.a;
    game.right += ok;
    game.n++;
    if (ok) confetti();
    if (game.n < 10) crownQuestion();
    saveScore();
  }, '', r));
}

function closeRound() {
  const ev = store['event/crown'];
  const score = id => ev.scores[id] || { right: -1, ms: Infinity };
  const through = ev.players.filter(id => store['students/' + id] && ev.scores[id])
    .sort((a, b) => score(b).right - score(a).right || score(a).ms - score(b).ms).slice(0, KEEP[ev.round]);
  if (!through.length) return put('event/crown', { round: 0 });
  if ((ev.round === 3 || through.length === 1) && through[0] === AK) {
    confetti();
    put('students/' + AK, { ...store['students/' + AK], theme: DIAMOND });
  }
  if (ev.round === 3 || through.length === 1) return put('event/crown', { round: 0, champ: through[0] });
  put('event/crown', { round: ev.round + 1, players: through, scores: {} });
}
