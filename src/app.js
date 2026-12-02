import { buildWrapped, WEEKDAYS } from './analyze.js';
import { fetchProfile, isValidUsername } from './github.js';
import { demoProfile } from './demo.js';
import { renderCard } from './card.js';

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => new Intl.NumberFormat('pt-BR').format(n);
const pad = (h) => `${String(h).padStart(2, '0')}h`;

// ---------- Slides ----------
// Cada slide devolve { bg, html, after? } — `after` roda depois de entrar na tela (animações).

function slides(w) {
  const a = w.activity;
  const list = [];

  list.push({
    bg: 1,
    html: `
      <div class="slide center">
        <img class="avatar" src="${esc(w.user.avatar)}" alt="" />
        <p class="kicker">Retrospectiva GitHub</p>
        <h2 class="big">Oi, ${esc(w.user.name.split(' ')[0])} 👋</h2>
        <p class="text">Preparamos um resumo de tudo que você anda aprontando no código. Bora?</p>
        <p class="text muted">Toque para avançar →</p>
      </div>`,
  });

  list.push({
    bg: 2,
    html: `
      <div class="slide">
        <p class="kicker">Desde ${w.createdYear}</p>
        <h2 class="huge" data-count="${w.age.days}">0</h2>
        <p class="big">dias de GitHub</p>
        <p class="text">${w.age.years >= 1
          ? `São ${w.age.years} ${w.age.years === 1 ? 'ano' : 'anos'} construindo coisas. Veterano(a) de respeito.`
          : 'Chegou agora e já está fazendo barulho. Bem-vindo(a)!'}</p>
      </div>`,
  });

  list.push({
    bg: 3,
    html: `
      <div class="slide">
        <p class="kicker">Seu acervo</p>
        <h2 class="huge" data-count="${w.repos.total}">0</h2>
        <p class="big">repositórios</p>
        <div class="duo">
          <div class="box"><strong data-count="${w.repos.stars}">0</strong><span>⭐ estrelas recebidas</span></div>
          <div class="box"><strong data-count="${w.user.followers}">0</strong><span>👥 seguidores</span></div>
        </div>
      </div>`,
  });

  if (w.languages.length) {
    list.push({
      bg: 4,
      html: `
        <div class="slide">
          <p class="kicker">Suas linguagens</p>
          <h2 class="big">${esc(w.title)}</h2>
          <div class="langs">
            ${w.languages.map((l) => `
              <div class="lang">
                <div class="lang-head"><span>${esc(l.name)}</span><span>${l.percent}%</span></div>
                <div class="lang-bar"><i style="background:${l.color}" data-width="${l.percent}"></i></div>
              </div>`).join('')}
          </div>
          <p class="text muted">Baseado nos seus repositórios (forks não contam).</p>
        </div>`,
      after: (root) => setTimeout(() => root.querySelectorAll('[data-width]').forEach((b) => { b.style.width = `${b.dataset.width}%`; }), 700),
    });
  }

  if (w.repos.topRepo) {
    const t = w.repos.topRepo;
    list.push({
      bg: 5,
      html: `
        <div class="slide">
          <p class="kicker">O queridinho</p>
          <h2 class="big">Seu repositório estrela</h2>
          <div class="repo-card">
            <h3>${esc(t.name)}</h3>
            ${t.description ? `<p>${esc(t.description)}</p>` : ''}
            <span class="pill">⭐ ${fmt(t.stars)}</span>
            ${t.language ? `<span class="pill">${esc(t.language)}</span>` : ''}
          </div>
          <p class="text">${t.stars >= 100 ? 'Isso aqui já é patrimônio da comunidade. 🏆' : t.stars > 0 ? 'Cada estrela é alguém dizendo "isso aqui é bom".' : 'Toda lenda começa com zero estrelas. 😉'}</p>
        </div>`,
    });
  }

  if (a.total) {
    const max = Math.max(...a.hours, 1);
    list.push({
      bg: 6,
      html: `
        <div class="slide">
          <p class="kicker">Seu relógio interno</p>
          <h2 class="big">Pico às <span style="color:var(--yellow)">${pad(a.peakHour)}</span></h2>
          <div>
            <div class="hours">${a.hours.map((v, h) => `<i data-h="${Math.round((v / max) * 100)}" class="${h === a.peakHour ? 'peak' : ''}" title="${pad(h)}: ${v}"></i>`).join('')}</div>
            <div class="hours-axis"><span>00h</span><span>06h</span><span>12h</span><span>18h</span><span>23h</span></div>
          </div>
          <p class="text">Seu dia favorito é <strong>${WEEKDAYS[a.peakDay]}</strong>. Nos últimos meses você esteve ativo(a) em <strong>${a.activeDays} dias</strong>, com uma sequência de <strong>${a.longestStreak} dias seguidos</strong>. 🔥</p>
          <div class="duo">
            <div class="box"><strong data-count="${a.commits}">0</strong><span>commits</span></div>
            <div class="box"><strong data-count="${a.prs + a.issues + a.reviews}">0</strong><span>PRs, issues e reviews</span></div>
          </div>
        </div>`,
      after: (root) => setTimeout(() => root.querySelectorAll('[data-h]').forEach((b, i) => {
        setTimeout(() => { b.style.height = `${Math.max(3, b.dataset.h)}%`; }, i * 25);
      }), 500),
    });
  }

  list.push({
    bg: 7,
    html: `
      <div class="slide center">
        <p class="kicker">Sua personalidade dev</p>
        <div class="emoji">${w.persona.emoji}</div>
        <h2 class="big">${esc(w.persona.name)}</h2>
        <p class="text">${esc(w.persona.text)}</p>
      </div>`,
  });

  const C = 2 * Math.PI * 96;
  list.push({
    bg: 8,
    html: `
      <div class="slide center">
        <p class="kicker">Dev Score</p>
        <div class="ring">
          <svg width="220" height="220" viewBox="0 0 220 220">
            <circle cx="110" cy="110" r="96" stroke="#ffffff30" stroke-width="16" fill="none"/>
            <circle id="ring-fg" cx="110" cy="110" r="96" stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round"
              stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition: stroke-dashoffset 1.6s cubic-bezier(.2,.8,.2,1)"/>
          </svg>
          <div class="value" data-count="${w.score}">0</div>
        </div>
        <h2 class="big">${esc(w.rank)}</h2>
        <p class="text muted">Mistura de repositórios, estrelas, seguidores e atividade recente.</p>
      </div>`,
    after: (root) => setTimeout(() => { root.querySelector('#ring-fg').style.strokeDashoffset = C * (1 - w.score / 100); }, 400),
  });

  list.push({
    bg: 9,
    final: true,
    html: `
      <div class="slide">
        <p class="kicker">Seu GitWrapped</p>
        <div class="summary">
          <div class="summary-head">
            <img src="${esc(w.user.avatar)}" alt="" />
            <div><strong>${esc(w.user.name)}</strong><span class="muted">${w.persona.emoji} ${esc(w.persona.name)}</span></div>
          </div>
          <div class="duo">
            <div class="box"><strong>${fmt(w.repos.total)}</strong><span>repos</span></div>
            <div class="box"><strong>${fmt(w.repos.stars)}</strong><span>estrelas</span></div>
            <div class="box"><strong>${fmt(a.commits)}</strong><span>commits</span></div>
            <div class="box"><strong>${w.score}</strong><span>score</span></div>
          </div>
          <div class="stripe">${w.languages.map((l) => `<i style="flex:${l.percent};background:${l.color}"></i>`).join('')}</div>
        </div>
        <div class="actions">
          <button class="btn" data-action="download">⬇️ Baixar card para postar</button>
          <button class="btn ghost" data-action="share">🔗 Compartilhar link</button>
          <button class="btn ghost" data-action="again">🔁 Ver de novo</button>
          <button class="btn ghost" data-action="new">🔎 Outro perfil</button>
        </div>
      </div>`,
  });

  return list;
}

// ---------- Player de stories ----------
const story = $('#story');
const stage = $('#stage');
const bars = $('#bars');
const SLIDE_MS = 6500;
let deck = [];
let current = 0;
let wrapped = null;

function countUp(root) {
  root.querySelectorAll('[data-count]').forEach((node) => {
    const target = Number(node.dataset.count);
    const start = performance.now();
    const dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - start) / dur);
      node.textContent = fmt(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 300);
  });
}

function show(i) {
  current = Math.max(0, Math.min(i, deck.length - 1));
  const s = deck[current];
  stage.className = `stage bg-${s.bg}`;
  stage.innerHTML = s.html;
  countUp(stage);
  s.after?.(stage);

  bars.querySelectorAll('span').forEach((b, k) => {
    b.className = k < current ? 'done' : k === current ? '' : '';
    const fill = b.firstElementChild;
    fill.replaceWith(fill.cloneNode()); // reinicia a animação
  });
  const active = bars.children[current];
  if (!s.final) {
    active.classList.add('active');
    active.firstElementChild.addEventListener('animationend', () => next(), { once: true });
  } else {
    active.classList.add('done');
  }
  // Na tela final os botões precisam receber clique
  $('#prev').hidden = $('#next').hidden = !!s.final;
}

function next() { if (current < deck.length - 1) show(current + 1); }
function prev() { show(current - 1); }

function openStory(w) {
  wrapped = w;
  deck = slides(w);
  bars.innerHTML = deck.map(() => '<span><i></i></span>').join('');
  bars.style.setProperty('--dur', `${SLIDE_MS}ms`);
  story.hidden = false;
  document.body.style.overflow = 'hidden';
  show(0);
}

function closeStory() {
  story.hidden = true;
  document.body.style.overflow = '';
  stage.innerHTML = '';
  history.replaceState(null, '', location.pathname);
  $('#username').focus();
}

$('#next').addEventListener('click', () => { if (!heldLong) next(); });
$('#prev').addEventListener('click', () => { if (!heldLong) prev(); });
$('#close').addEventListener('click', closeStory);

// Segurar o dedo/mouse pausa, como no Instagram
let holdTimer, heldLong = false;
story.addEventListener('pointerdown', () => {
  heldLong = false;
  holdTimer = setTimeout(() => { heldLong = true; story.classList.add('paused'); }, 220);
});
story.addEventListener('pointerup', () => { clearTimeout(holdTimer); story.classList.remove('paused'); });
story.addEventListener('pointerleave', () => { clearTimeout(holdTimer); story.classList.remove('paused'); });

document.addEventListener('keydown', (e) => {
  if (story.hidden) return;
  if (e.key === 'ArrowRight') next();
  if (e.key === 'ArrowLeft') prev();
  if (e.key === 'Escape') closeStory();
  if (e.key === ' ') { e.preventDefault(); story.classList.toggle('paused'); }
});

stage.addEventListener('click', async (e) => {
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'again') show(0);
  if (action === 'new') closeStory();
  if (action === 'share') share();
  if (action === 'download') download(e.target);
});

async function download(btn) {
  const label = btn.textContent;
  btn.textContent = 'Gerando imagem...';
  try {
    const blob = await renderCard(wrapped);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gitwrapped-${wrapped.user.login}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Card baixado! Agora é só postar 🚀');
  } catch {
    toast('Não consegui gerar a imagem 😕');
  }
  btn.textContent = label;
}

async function share() {
  const url = `${location.origin}${location.pathname}?u=${encodeURIComponent(wrapped.user.login)}`;
  const text = `Sou ${wrapped.persona.emoji} ${wrapped.persona.name} no GitHub, com Dev Score ${wrapped.score}. Descubra o seu:`;
  if (navigator.share) {
    try { await navigator.share({ title: 'GitWrapped', text, url }); return; } catch { /* cancelado */ }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast('Link copiado! 📋');
  } catch {
    prompt('Copie o link:', url);
  }
}

// ---------- Busca ----------
const form = $('#form');
const input = $('#username');
const goBtn = $('#go');
const errorEl = $('#error');

async function generate(username) {
  errorEl.textContent = '';
  if (!isValidUsername(username.replace(/^@/, ''))) {
    errorEl.textContent = 'Digite um usuário válido do GitHub.';
    return;
  }
  goBtn.disabled = true;
  goBtn.innerHTML = '<span class="loading"><i></i><i></i><i></i></span>';
  try {
    const data = await fetchProfile(username);
    const w = buildWrapped(data, { tzOffsetMinutes: new Date().getTimezoneOffset() });
    history.replaceState(null, '', `?u=${encodeURIComponent(w.user.login)}`);
    openStory(w);
  } catch (err) {
    errorEl.textContent = err.message || 'Algo deu errado. Tente de novo.';
  } finally {
    goBtn.disabled = false;
    goBtn.textContent = 'Gerar ✨';
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  generate(input.value.trim());
});

$('#demo').addEventListener('click', () => {
  const w = buildWrapped(demoProfile(), { tzOffsetMinutes: new Date().getTimezoneOffset() });
  history.replaceState(null, '', '?demo');
  openStory(w);
});

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- Link compartilhado (?u=usuario) ----------
const params = new URLSearchParams(location.search);
if (params.has('u')) {
  input.value = params.get('u');
  generate(params.get('u'));
} else if (params.has('demo')) {
  $('#demo').click();
}
