const fs = require('fs'), { pool, q, pre, bcrypt } = require('./db');
(async () => {
  const admin = 'admin@questtrail.demo', pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.length < 8) throw new Error('Set ADMIN_PASSWORD (8+ characters) in .env');
  await q('INSERT IGNORE INTO users(username,password_hash,nickname) VALUES(?,?,?)', [admin, await bcrypt.hash(pre(admin + ':' + pw), 10), 'Admin']);
  const d = require('./seed-data.json');
  // only fill empty tables, so content you delete in the admin page stays deleted
  if (!(await q('SELECT 1 FROM questions LIMIT 1')).length) await q('INSERT INTO questions VALUES ?', [d.questions]);
  if (!(await q('SELECT 1 FROM books LIMIT 1')).length) for (const b of d.books) await q('INSERT INTO books(data) VALUES(?)', [JSON.stringify(b)]);
  for (const [name, v] of Object.entries(d.content)) await q('INSERT IGNORE INTO content VALUES(?,?)', [name, JSON.stringify(v)]);
  console.log('Seeded', d.questions.length, 'questions'); await pool.end();
})();
