// Connects the page to the MySQL server. `store` is a local copy of what the server allows this user to see.
let token = localStorage.getItem('qt_token'), queue = Promise.resolve();
async function api(url, body) {
  const r = await fetch('/api/' + url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body && JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error), { status: r.status });
  return j;
}
const local = db;
function send(path, data) {
  queue = queue.then(() => api('write', { path, data })).catch(e => { msg = 'Chưa lưu được: ' + e.message; render(); });
}
db = { collection: local.collection, doc: p => ({ ...local.doc(p),
  set: d => { send(p, d); local.doc(p).set(d); },
  delete: () => { send(p, null); local.doc(p).delete(); } }) };
async function load_(id) {
  const data = await api('data');
  store = data.store;
  E.forEach(b => b.length = 0);
  Object.values(T).forEach(s => s.forEach(b => b.length = 0));
  B.splice(0, B.length, ...data.books);
  cards = Object.entries(store).filter(([k]) => k.startsWith('cards/')).map(([k, v]) => ({ id: k.slice(6), ...v }));
 start(id);
}
auth = async function (isNew) {
  try {
    const j = await api(isNew ? 'register' : 'login', { nick: $('nick').value, password: $('pw').value, role: $('jr').value, grade: $('jg').value, subject: $('js').value });
    token = j.token; localStorage.setItem('qt_token', token); localStorage.setItem('qt_id', j.id);
    $('pw').value = ''; msg = ''; await load_(j.id);
  } catch (e) { msg = e.message; render(); }
};
const leave = logout;
logout = () => { localStorage.removeItem('qt_token'); leave(); };
const saved = localStorage.getItem('qt_id');
token && saved ? load_(saved).catch(() => render()) : render();
