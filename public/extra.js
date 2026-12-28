// Quizzes and extra games. Uses helpers from index.html when called.
const QUIZZES = [['⚡', 'Quick Five', '5 questions for a fast warm-up', 5, 0], ['🏆', 'Grand Quiz', '10 questions, +20 ⭐ for a perfect score', 10, 0], ['❤️', 'Survival', 'Keep going until you lose 3 hearts', 999, 3]];
const MODES = { tf: '⚖️ True or False', type: '⌨️ Type It', climb: '🧗 Mountain Climb' };

function record(ok) {
  const k = subject + ' ' + (grade || 'K'), stats = { ...mine.stats }, v = stats[k] || { r: 0, t: 0 };
  stats[k] = { r: v.r + ok, t: v.t + 1 };
  mine = { ...mine, stats, xp: mine.xp + (ok ? 10 : 0) };
  if (ok) confetti();
}

function ask() {
  const g = game;
  for (let i = 0; i < 40; i++) {
    make();
    if (g.type !== 'type' || /^[a-z0-9 .'’-]+$/i.test(card.a)) break;
  }
  g.picked = null;
  g.shown = Math.random() < .5 ? card.a : card.opts.find(o => o !== card.a);
}

function begin(type, total = 10, hearts = 0) {
  game = { extra: true, type, total, hearts, lives: hearts, n: 0, score: 0, step: 0, over: false };
  ask();
  render();
}

const clean = t => String(t).trim().toLowerCase().replace(/’/g, "'").replace(/−/g, '-');

function choose(value) {
  const g = game;
  if (g.picked !== null || g.over) return;
  const ok = g.type === 'tf' ? value === (g.shown === card.a) : clean(value) === clean(card.a);
  g.picked = value;
  g.ok = ok;
  g.n++;
  g.score += ok;
  if (g.hearts && !ok) g.lives--;
  if (g.type === 'climb') g.step = Math.max(0, g.step + (ok ? 1 : -1));
  record(ok);
  put('students/' + uid, mine);
}

function onward() {
  const g = game;
  if (g.type === 'climb' ? g.step >= 6 : g.n >= g.total || (g.hearts && g.lives <= 0)) {
    g.over = true;
    const perfect = g.total === 10 && g.type === 'quiz' && g.score === 10;
    mine = { ...mine, won: mine.won || g.type === 'climb' || g.score >= 5, xp: mine.xp + (perfect ? 20 : 0) };
    confetti();
    return put('students/' + uid, mine);
  }
  ask();
  render();
}

function drawExtra() {
  const g = game, box = el('div', '', null, 'quiz');
  const add = (tag, text, fn, cls, parent = box) => el(tag, text, fn, cls, parent);
  if (g.over) {
    add('div', g.type === 'climb' ? '🏔️' : g.score === g.n ? '🏆' : g.score * 2 >= g.n ? '🥈' : '🌱', null, 'medal');
    add('h2', g.type === 'climb' ? 'You reached the summit!' : `${g.score} out of ${g.n} correct`);
    add('button', '🔁 Play again', () => begin(g.type, g.total, g.hearts), 'go');
    add('button', '↩️ Back', () => { game = null; render(); });
    return;
  }
  add('small', `${ICON[subject]} ${subject} · ${grade ? 'Grade ' + grade : 'Kindergarten'} · ✅ ${g.score}`);
  if (g.hearts) add('div', '❤️'.repeat(g.lives) + '🤍'.repeat(g.hearts - g.lives));
  if (g.type === 'climb') add('div', '🟩'.repeat(g.step) + '🧗' + '⬜'.repeat(Math.max(0, 5 - g.step)) + '🚩', null, 'medal small');
  else if (!g.hearts) {
    const bar = add('div', '', null, 'bar');
    add('i', '', null, '', bar).style.width = g.n / g.total * 100 + '%';
  }
  add('p', card.q, null, 'qtext');
  const done = g.picked !== null;
  if (g.type === 'type') {
    const input = add('input', '');
    input.placeholder = 'Type your answer';
    input.setAttribute('aria-label', 'Your answer');
    input.value = done ? g.picked : '';
    input.disabled = done;
    input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) choose(input.value); };
    if (!done) add('button', '✔️ Check', () => input.value.trim() && choose(input.value), 'go');
  } else {
    const grid = add('div', '', null, 'row tiles');
    if (g.type === 'tf') {
      add('p', `Is the answer “${g.shown}”?`, null, 'qtext', box).after?.(grid);
      [[true, '👍 True'], [false, '👎 False']].forEach(([v, t]) => add('button', t, () => choose(v), done && v === (g.shown === card.a) ? 'ok' : done && v === g.picked ? 'no' : '', grid));
    } else {
      card.opts.forEach((o, i) => add('button', ['🔴', '🔵', '🟡', '🟢'][i] + ' ' + o, () => choose(o), done && o === card.a ? 'ok' : done && o === g.picked ? 'no' : '', grid));
    }
  }
  if (done) {
    add('p', g.ok ? '🎉 Correct! +10 ⭐' : `💪 The answer is ${card.a}.`).setAttribute('role', 'status');
    add('button', 'Continue ➡️', onward, 'go');
  }
}

function quizzes() {
  el('h2', '🧠 Quiz arena');
  if (game?.extra) return drawExtra();
  el('p', `${ICON[subject]} ${subject} · ${grade ? 'Grade ' + grade : 'Kindergarten'}. Change these in ⚙️ Settings.`);
  QUIZZES.forEach(([icon, name, info, total, hearts]) => {
    const b = el('button', '', () => begin('quiz', total, hearts), 'quizpick');
    el('span', icon, null, 'medal small', b);
    el('b', name, null, '', b);
    el('small', info, null, '', b);
  });
}
