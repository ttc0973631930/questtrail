const express = require('express'), { q, pre, bcrypt, crypto } = require('./db');
const app = express(), AK = 'admin@questtrail.demo', SELF = ['Student', 'Parent', 'Guardian', 'Helper-parent'];
app.use(express.json()); app.use(express.static('public'));
const run = f => (req, res) => f(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'Server error' }); });
const isAdmin = u => u.username === AK || u.role === 'Co-admin';
const user = async id => (await q('SELECT * FROM users WHERE username=?', [id]))[0];
async function session(username) {
  const token = crypto.randomBytes(32).toString('hex');
  await q('INSERT INTO sessions VALUES(?,?)', [token, username]);
  return { token, id: username };
}
app.post('/api/register', run(async (req, res) => {
  const { nick = '', password = '', role, grade, subject } = req.body, id = String(nick).trim().toLowerCase();
  if (!id || id.length > 40 || id.includes('/') || String(password).length < 4) return res.status(400).json({ error: 'Invalid nickname or password' });
  if (await user(id)) return res.status(409).json({ error: 'That nickname is taken.' });
  await q('INSERT INTO users(username,password_hash,nickname,role,grade,subject) VALUES(?,?,?,?,?,?)',
    [id, await bcrypt.hash(pre(id + ':' + password), 10), String(nick).trim(), SELF.includes(role) ? role : 'Student', +grade || 0, subject || 'Math']);
  res.json(await session(id));
}));
const tries = {};
app.post('/api/login', run(async (req, res) => {
  const id = String(req.body.nick || '').trim().toLowerCase(), key = req.ip + id;
  if (tries[key]?.n >= 5 && Date.now() - tries[key].t < 600000) return res.status(429).json({ error: 'Too many tries. Wait 10 minutes.' });
  const u = await user(id);
  if (!u || !await bcrypt.compare(pre(id + ':' + req.body.password), u.password_hash)) {
    tries[key] = { n: (tries[key]?.n || 0) + 1, t: Date.now() };
    return res.status(401).json({ error: 'Nickname or password doesn’t match.' });
  }
  delete tries[key]; res.json(await session(id));
}));
const json = v => typeof v === 'string' ? JSON.parse(v) : v;
app.get('/api/content', run(async (req, res) => {
  res.json(Object.fromEntries((await q('SELECT * FROM content')).map(r => [r.name, json(r.data)])));
}));
app.use('/api', run(async (req, res) => {
  const s = (await q('SELECT username FROM sessions WHERE token=?', [(req.headers.authorization || '').slice(7)]))[0];
  if (!s) return res.status(401).json({ error: 'Please log in' });
  req.me = await user(s.username); req.next();
}));
app.get('/api/data', run(async (req, res) => {
  const me = req.me, admin = isAdmin(me), store = {};
  const [users, stats, read, family, cards, ev, players] = await Promise.all(['users', 'stats', 'books_read', 'family', 'questions', 'tournament', 'tournament_players'].map(t => q('SELECT * FROM ??', [t])));
  const kids = family.filter(f => f.adult === me.username).map(f => f.child);
  for (const u of users) {
    const id = u.username, full = admin || id === me.username || kids.includes(id);
    store['students/' + id] = {
      nick: u.nickname, xp: u.xp, av: u.avatar || undefined, role: u.role, ...(full && {
        grade: u.grade, subject: u.subject, theme: u.theme, won: !!u.won, matches: u.matches, best: u.best,
        stats: Object.fromEntries(stats.filter(x => x.username === id).map(x => [x.name, { r: x.right_count, t: x.total_count }])),
        read: read.filter(x => x.username === id).map(x => x.title), kids: family.filter(f => f.adult === id).map(f => f.child)
      })
    };
    if (u.paused && full) store['blocked/' + id] = { b: true };
  }
  for (const c of cards) store['cards/' + c.id] = { s: c.subject, g: c.grade, q: c.question, a: c.answer };
  store['event/crown'] = {
    round: ev[0]?.round || 0, champ: ev[0]?.champion, players: players.map(p => p.username),
    scores: Object.fromEntries(players.filter(p => p.right_count !== null).map(p => [p.username, { right: p.right_count, ms: Number(p.ms) }]))
  };
  res.json({ store, books: (await q('SELECT data FROM books ORDER BY id')).map(b => json(b.data)) });
}));
app.post('/api/write', run(async (req, res) => {
  const { path, data: d } = req.body, me = req.me, admin = isAdmin(me), main = me.username === AK;
  const i = path.indexOf('/'), type = path.slice(0, i), id = path.slice(i + 1);
  const deny = () => res.status(403).json({ error: 'Not allowed' });
  const own = id === me.username, target = ['students', 'auth', 'blocked'].includes(type) ? await user(id) : null;
  if (me.paused) return deny();
  const manage = main || (admin && target && !isAdmin(target));
  if (type === 'cards') {
    if (!admin) return deny();
    if (d) await q('REPLACE INTO questions VALUES(?,?,?,?,?)', [id, d.s, d.g, d.q, d.a]); else await q('DELETE FROM questions WHERE id=?', [id]);
  } else if (type === 'event') {
    if (admin) {
      await q('REPLACE INTO tournament VALUES(1,?,?)', [d.round, d.champ || null]);
      await q('DELETE FROM tournament_players');
      for (const p of d.players || []) await q('INSERT IGNORE INTO tournament_players VALUES(?,?,?)', [p, d.scores?.[p]?.right ?? null, d.scores?.[p]?.ms ?? null]);
    } else {
      const s = d.scores?.[me.username];
      if (s) await q('UPDATE tournament_players SET right_count=?, ms=? WHERE username=?', [Math.min(10, +s.right || 0), +s.ms || 0, me.username]);
    }
  } else if (!target) {
    return res.json({ ok: true }); // already removed
  } else if (type === 'blocked') {
    if (!manage || id === AK) return deny();
    await q('UPDATE users SET paused=? WHERE username=?', [!!d, id]);
  } else if (type === 'auth') {
    if (!d) return res.json({ ok: true });
    if (!(manage || own)) return deny();
    await q('UPDATE users SET password_hash=? WHERE username=?', [await bcrypt.hash(d.h, 10), id]);
    await q('DELETE FROM sessions WHERE username=?', [id]);
  } else if (type === 'students') {
    if (!d) { if (!manage || id === AK) return deny(); await q('DELETE FROM users WHERE username=?', [id]); }
    else {
      if (!own && !manage) return deny();
      let role = target.role;
      if (main && id !== AK) role = d.role || role;
      else if (own && SELF.includes(role) && SELF.includes(d.role)) role = d.role;
      await q('UPDATE users SET nickname=?,role=?,xp=?,grade=?,subject=?,avatar=?,theme=?,won=?,matches=?,best=? WHERE username=?',
        [d.nick, role, d.xp | 0, d.grade | 0, d.subject || 'Math', d.av || null, d.theme || null, !!d.won, d.matches | 0, d.best | 0, id]);
      await q('DELETE FROM stats WHERE username=?', [id]);
      for (const [name, v] of Object.entries(d.stats || {})) await q('INSERT INTO stats VALUES(?,?,?,?)', [id, name, v.r, v.t]);
      for (const t of d.read || []) await q('INSERT IGNORE INTO books_read VALUES(?,?)', [id, t]);
      if (admin) {
        await q('DELETE FROM family WHERE adult=?', [id]);
        for (const k of d.kids || []) await q('INSERT IGNORE INTO family VALUES(?,?)', [id, k]);
      }
    }
  } else return deny();
  res.json({ ok: true });
}));
const admins = (req, res) => isAdmin(req.me) || (res.status(403).json({ error: 'Chỉ dành cho quản trị viên' }), false);
const TABLES = { users: 'username', questions: 'id', books: 'id', content: 'name' };
app.get('/api/admin/:t', run(async (req, res) => {
  const t = req.params.t; if (!admins(req, res)) return; if (!TABLES[t]) return res.sendStatus(404);
  const rows = await q('SELECT * FROM ??', [t]);
  res.json(rows.map(({ password_hash, data, ...r }) => t === 'books' ? { ...r, ...Object.fromEntries(['icon', 'title', 'band', 'pages', 'question', 'choices'].map((k, i) => [k, json(data)[i]])) } : t === 'content' ? { ...r, data: json(data) } : r));
}));
app.post('/api/admin/:t', run(async (req, res) => {
  const t = req.params.t, d = req.body, main = req.me.username === AK; if (!admins(req, res)) return;
  const bad = m => res.status(400).json({ error: m });
  if (t === 'questions') {
    if (!d.question || !d.answer) return bad('Thiếu câu hỏi hoặc đáp án');
    await q('REPLACE INTO questions VALUES(?,?,?,?,?)', [d.id || crypto.randomUUID(), d.subject, +d.grade || 0, d.question, d.answer]);
  } else if (t === 'books') {
    if (!d.title || !d.pages?.length || !(d.choices?.length > 1)) return bad('Cần tên, ít nhất 1 trang và 2 lựa chọn');
    const data = JSON.stringify([d.icon, d.title, d.band, d.pages, d.question, d.choices]);
    if (d.id) await q('UPDATE books SET data=? WHERE id=?', [data, d.id]); else await q('INSERT INTO books(data) VALUES(?)', [data]);
  } else if (t === 'content') {
    const v = d.data, ok = d.name === 'site' ? v?.title : Array.isArray(v) && v.length && (d.name !== 'ranks' || v.length === 10);
    if (!ok) return bad('Dữ liệu không hợp lệ (ranks phải đủ 10 bậc)');
    await q('REPLACE INTO content VALUES(?,?)', [d.name, JSON.stringify(v)]);
  } else if (t === 'users') {
    const id = String(d.username || '').trim().toLowerCase(), old = await user(id);
    if (!id || id.includes('/')) return bad('Tên đăng nhập không hợp lệ');
    if (!main && ((old && isAdmin(old) && id !== req.me.username) || id === AK || (d.role !== old?.role && !SELF.includes(d.role)))) return bad('Chỉ admin chính làm được việc này');
    if (!old && String(d.password || '').length < 4) return bad('Tài khoản mới cần mật khẩu từ 4 ký tự');
    if (!old) await q('INSERT INTO users(username,password_hash,nickname) VALUES(?,?,?)', [id, '', d.nickname || id]);
    if (d.password) {
      await q('UPDATE users SET password_hash=? WHERE username=?', [await bcrypt.hash(pre(id + ':' + d.password), 10), id]);
      await q('DELETE FROM sessions WHERE username=?', [id]);
    }
    await q('UPDATE users SET nickname=?,role=?,xp=?,grade=?,paused=? WHERE username=?', [d.nickname || id, d.role || 'Student', d.xp | 0, d.grade | 0, +d.paused ? 1 : 0, id]);
  } else return res.sendStatus(404);
  res.json({ ok: true });
}));
app.delete('/api/admin/:t/:id', run(async (req, res) => {
  const { t, id } = req.params; if (!admins(req, res)) return;
  if (!['users', 'questions', 'books'].includes(t)) return res.sendStatus(404);
  if (t === 'users') { const u = await user(id); if (id === AK || (u && isAdmin(u) && req.me.username !== AK)) return res.status(400).json({ error: 'Không được xoá tài khoản này' }); }
  await q('DELETE FROM ?? WHERE ??=?', [t, TABLES[t], id]);
  res.json({ ok: true });
}));
app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
