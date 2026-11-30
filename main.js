/* main.js — главная страница: карта островов, карточка серии, нижнее меню */
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* ---------- course map ---------- */
const map = document.getElementById('map');
const MAXW = 601;
const prog = loadProgress();
CH.forEach((c, i) => {
  const side = i % 2 === 0 ? 'l' : 'r';
  const open = isOpen(i, prog), last = i === CH.length - 1;
  const done = doneCount(c, prog);
  const el = document.createElement('div');
  el.className = `isl ${side}${open ? '' : ' locked'}`;
  el.style.width = (c.w / MAXW * 96).toFixed(1) + '%';
  const status = open
    ? `<span class="stat-chip go">${done ? 'Жалғастыру' : 'Бастау'} · <b>${done}/${c.p.length}</b></span>`
    : `<span class="stat-chip lk">${LOCK}${last ? 'Қорытынды тест соңында ашылады' : i + '-арал біткенде ашылады'}</span>`;
  el.innerHTML = `<button class="art ${c.fade || ''}" aria-label="${c.n}-арал: ${c.name}"><img src="${c.img}" alt="${c.name}"></button>${status}`;
  el.querySelector('.art').addEventListener('click', () => {
    if (open) location.href = `island.html?id=${c.n}`;     // <-- открывает окно острова
    else toast(`Алдымен ${i}-аралды аяқта`);
  });
  map.appendChild(el);
});

/* ---------- stats from progress ---------- */
const lessonsDone = Object.values(prog).filter(x => x.done).length;
const xp = Object.values(prog).reduce((s, x) => s + (x.score || 0) * 10, 0);
document.getElementById('stLessons').textContent = lessonsDone;
document.getElementById('stXp').textContent = xp;

/* ---------- streak card ---------- */
const WD = ['Жс','Дс','Сс','Ср','Бс','Жм','Сб'];
const FLAME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3 2-5 3.6-6.7C10 6.2 11 4.6 11.2 3c3.6 2 5.3 4.6 5.6 7 .5-.5.8-1.2.9-2C19 9.6 19 12 19 14.4 19 18.2 15.9 21 12 21z"/></svg>';
/* демо: какие из последних 7 дней отмечены. Позже подключите реальные данные */
const DONE_OFFSETS = [-6, -4, -3, 0];            // sample: which of the last 7 days were completed
const daysEl = document.getElementById('days');
const now = new Date();
for (let k = -6; k <= 0; k++) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
  const on = DONE_OFFSETS.includes(k);
  const el = document.createElement('div');
  el.className = 'day' + (on ? ' on' : '') + (k === 0 ? ' today' : '');
  el.innerHTML = `<small>${WD[d.getDay()]}</small><b>${d.getDate()}</b>${on ? FLAME : ''}`;
  daysEl.appendChild(el);
}
const GOALS = [['Жеңіл', 15], ['Орташа', 20], ['Күшті', 30]];
const goalsEl = document.getElementById('goals');
let goal = 15;
try { const s = Number(localStorage.getItem('kt-goal')); if (GOALS.some(g => g[1] === s)) goal = s; } catch (e) {}
const ACTIVE = 43;
function paintGoal() {
  document.getElementById('mins').textContent = `${ACTIVE} / ${goal} мин`;
  document.getElementById('goalTxt').textContent = goal;
  document.getElementById('meter').style.width = Math.min(100, ACTIVE / goal * 100) + '%';
  goalsEl.querySelectorAll('.goal').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.m) === goal)));
}
GOALS.forEach(([name, m]) => {
  const b = document.createElement('button');
  b.className = 'goal'; b.dataset.m = m; b.textContent = `${name} · ${m} мин`;
  b.addEventListener('click', () => { goal = m; try { localStorage.setItem('kt-goal', String(m)); } catch (e) {} paintGoal(); });
  goalsEl.appendChild(b);
});
paintGoal();

/* ---------- sheets ---------- */
let scrim = null, lastFocus = null;
function closeSheet() { if (scrim) { scrim.remove(); scrim = null; document.removeEventListener('keydown', onKey); if (lastFocus) lastFocus.focus(); } }
function onKey(e) { if (e.key === 'Escape') closeSheet(); }
function showSheet(html) {
  closeSheet();
  lastFocus = document.activeElement;
  scrim = document.createElement('div');
  scrim.className = 'scrim';
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  scrim.addEventListener('click', e => { if (e.target === scrim) closeSheet(); });
  document.body.appendChild(scrim);
  document.addEventListener('keydown', onKey);
  const f = scrim.querySelector('button'); if (f) f.focus();
}
function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
document.getElementById('guideBtn').addEventListener('click', () => {
  showSheet(`
    <div class="say"><img src="assets/wolf.webp" alt="Көк бөрі"><div class="bubble"><b>Сәлем! Мен — Көк Бөрімін.</b><br>Сенімен бірге 7 аралды аралап, ежелгі Қазақстанның тарихын үйренемін. Әр аралда бір тарау бар, ал әр параграфтан кейін қысқа тест күтіп тұр.</div></div>
    <button class="btn3d" id="okBtn">Түсінікті</button>`);
  document.getElementById('okBtn').addEventListener('click', closeSheet);
});
document.getElementById('planBtn').addEventListener('click', () => { location.href = 'island.html?id=1&lesson=4'; });
document.getElementById('histBtn').addEventListener('click', () => toast('Сабақтар тарихы келесі кезеңде'));
document.getElementById('skillsBtn').addEventListener('click', () => toast('Дағдылар беті келесі кезеңде'));
document.getElementById('diagBtn').addEventListener('click', () => toast('Диагностика тесті келесі кезеңде'));
document.querySelectorAll('.tabs button[data-stub]').forEach(b => b.addEventListener('click', () => toast(b.dataset.stub + ' бөлімі прототипте жоқ')));
