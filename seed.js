const fs = require('fs'), { pool, q, pre, bcrypt } = require('./db');
(async () => {
  const admin = 'admin@questtrail.demo', pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.length < 8) throw new Error('Set ADMIN_PASSWORD (8+ characters) in .env');
  await q('INSERT IGNORE INTO users(username,password_hash,nickname) VALUES(?,?,?)', [admin, await bcrypt.hash(pre(admin + ':' + pw), 10), 'Admin']);
  const html = fs.readFileSync('public/index.html', 'utf8');
  const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf('\n', html.indexOf(b, i)); return html.slice(i, j); };
  const { E, T } = new Function(cut('const E=[', '.map(s=>s.split') + cut('const MORE=[', 'MORE.forEach') + cut('const T={', 'for(const k in T)') + ';return {E,T}')();
  const rows = [];
  for (let g = 0; g < 13; g++) {
    const band = g < 3 ? 0 : g < 6 ? 1 : g < 9 ? 2 : 3;
    const add = (s, list) => list.forEach(([a, b], i) => rows.push([`${s}-${g}-${i}`, s, g, a, b]));
    add('English', E[g]);
    for (const s in T) add(s, T[s][band]);
  }
  await q('INSERT IGNORE INTO questions VALUES ?', [rows]);
  if (!(await q('SELECT 1 FROM books LIMIT 1')).length) {
    global.window = {};
    for (let i = 1; i <= 10; i++) require(`./public/books/book-${String(i).padStart(2, '0')}.js`);
    for (const b of window.BOOKS) await q('INSERT INTO books(data) VALUES(?)', [JSON.stringify(b)]);
  }
  console.log('Seeded', rows.length, 'questions'); await pool.end();
})();
