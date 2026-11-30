/* island.js — окно острова: выбор параграфа, видео, задания, проверка, прогресс */

const params = new URLSearchParams(location.search);
const chapter = CH.find(c => c.n === Number(params.get('id'))) || CH[0];
const chIndex = CH.indexOf(chapter);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[ch]));

/* если остров ещё закрыт — возвращаем на карту */
if (!isOpen(chIndex, loadProgress())) location.replace('index.html');

let cur = 0;               // индекс выбранного параграфа внутри острова
let checked = false;       // задания уже проверены?

const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

function pickStart() {
  const want = Number(params.get('lesson'));
  const byParam = chapter.p.findIndex(x => x[0] === want);
  if (byParam >= 0) return byParam;
  const p = loadProgress();
  const firstOpen = chapter.p.findIndex(x => !(p[x[0]] && p[x[0]].done));
  return firstOpen >= 0 ? firstOpen : 0;
}

/* ---------- шапка ---------- */
function renderTop() {
  const p = loadProgress(), done = doneCount(chapter, p);
  document.title = `${chapter.name}. Қазақстан тарихы`;
  $('chImg').src = chapter.img; $('chImg').alt = chapter.name;
  $('chNum').textContent = `${chapter.n}-арал · ${chapter.ch.split('.')[0]}`;
  $('chName').textContent = chapter.name;
  $('progTxt').textContent = `${done}/${chapter.p.length}`;
  $('progBar').style.width = (done / chapter.p.length * 100) + '%';
}

/* ---------- список параграфов ---------- */
function renderNav() {
  const p = loadProgress();
  $('lnav').innerHTML = chapter.p.map((x, k) => {
    const d = p[x[0]] && p[x[0]].done;
    return `<button class="lbtn${d ? ' done' : ''}" data-k="${k}" ${k === cur ? 'aria-current="true"' : ''}>${d ? CHECK : ''}§${x[0]}</button>`;
  }).join('');
  $('lnav').querySelectorAll('.lbtn').forEach(b => b.addEventListener('click', () => { cur = Number(b.dataset.k); render(); }));
  const active = $('lnav').querySelector('[aria-current]');
  if (active) active.scrollIntoView({ inline: 'center', block: 'nearest' });
}

/* ---------- видео ---------- */
function renderVideo(l, title) {
  const v = l.video, box = $('player');
  if (v && v.type === 'youtube' && v.id) {
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?rel=0" title="${esc(title)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
  } else if (v && v.type === 'file' && v.src) {
    box.innerHTML = `<video controls preload="metadata" ${v.poster ? `poster="${esc(v.poster)}"` : ''} src="${esc(v.src)}"></video>`;
  } else {
    box.innerHTML = `<div class="ph"><img src="assets/wolf-hero.webp" alt=""><div class="play">${PLAY}</div><b>Видео жақында қосылады</b><span>data.js ішінде LESSONS[${chapter.p[cur][0]}].video толтырыңыз</span></div>`;
  }
}

/* ---------- задания ---------- */
function renderTasks(l) {
  const box = $('tasks'), btn = $('checkBtn');
  checked = false; $('result').hidden = true;
  if (!l.tasks.length) {
    box.innerHTML = `<div class="empty">Бұл параграф үшін тапсырмалар жақында қосылады.</div>`;
    btn.hidden = false; btn.textContent = 'Сабақты аяқтадым'; btn.dataset.mode = 'finish';
    return;
  }
  btn.hidden = false; btn.textContent = 'Тексеру'; btn.dataset.mode = 'check';
  box.innerHTML = l.tasks.map((t, i) => {
    const body = t.type === 'input'
      ? `<input class="txt" type="text" id="a${i}" autocomplete="off" placeholder="Жауабыңды жаз" aria-label="Жауап ${i + 1}">`
      : `<div class="opts" role="radiogroup">${t.options.map((o, k) => `<label class="opt"><input type="radio" name="q${i}" value="${k}"><span class="dot"></span><span>${esc(o)}</span></label>`).join('')}</div>`;
    return `<article class="task" data-i="${i}"><div class="q"><span class="n">${i + 1}</span><span>${esc(t.q)}</span></div>${body}</article>`;
  }).join('');
}

function norm(s) { return String(s).trim().toLowerCase().replace(/\s+/g, ' '); }

function checkTasks(l) {
  let score = 0;
  l.tasks.forEach((t, i) => {
    const card = document.querySelector(`.task[data-i="${i}"]`);
    let ok = false;
    if (t.type === 'input') {
      const inp = $('a' + i); ok = t.answers.map(norm).includes(norm(inp.value)); inp.disabled = true;
    } else {
      const sel = card.querySelector('input:checked');
      ok = !!sel && Number(sel.value) === t.answer;
      card.querySelectorAll('.opt').forEach((lab, k) => {
        lab.querySelector('input').disabled = true;
        if (k === t.answer) lab.classList.add('right');
        else if (lab.querySelector('input').checked) lab.classList.add('wrong');
      });
    }
    card.classList.add(ok ? 'ok' : 'bad');
    if (ok) score++;
    if (t.explain) card.insertAdjacentHTML('beforeend', `<p class="explain">${esc(t.explain)}</p>`);
  });
  return score;
}

function showResult(score, total) {
  const pass = total === 0 || score / total >= 0.6;
  const n = chapter.p[cur][0];
  const hasNext = cur < chapter.p.length - 1;
  const r = $('result');
  r.hidden = false;
  r.innerHTML = `<img src="assets/wolf.webp" alt="Көк бөрі"><div class="rb">
    <h3>${total ? `${score} / ${total} дұрыс` : 'Жарайсың!'}</h3>
    <p>${pass ? 'Керемет! §' + n + ' сабағы аяқталды.' : 'Сәл қайталап көрейік, мен көмектесемін.'}</p>
    <div class="row">
      <button class="btn3d ghost2" id="retry">Қайталау</button>
      ${pass ? `<button class="btn3d" id="next">${hasNext ? 'Келесі сабақ' : 'Картаға оралу'}</button>` : ''}
    </div></div>`;
  $('retry').addEventListener('click', () => render());
  if (pass) {
    saveLesson(n, score, total);
    renderTop(); renderNav();
    $('next').addEventListener('click', () => { if (hasNext) { cur++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } else location.href = 'index.html'; });
  }
  r.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

$('checkBtn').addEventListener('click', () => {
  const l = getLesson(chapter.p[cur][0]);
  if ($('checkBtn').dataset.mode === 'finish') { showResult(0, 0); $('checkBtn').hidden = true; return; }
  if (checked) return;
  checked = true;
  const score = checkTasks(l);
  $('checkBtn').hidden = true;
  showResult(score, l.tasks.length);
});

/* ---------- общая отрисовка ---------- */
function render() {
  const [n, title] = chapter.p[cur];
  const l = getLesson(n);
  renderTop(); renderNav();
  renderVideo(l, title);
  $('lTitle').textContent = `§${n}. ${title}`;
  $('lText').textContent = l.text || '';
  renderTasks(l);
  history.replaceState(null, '', `island.html?id=${chapter.n}&lesson=${n}`);
}

cur = pickStart();
render();
