// Transforma os dados brutos da API do GitHub em uma "retrospectiva".
// Funções puras: nenhuma chamada de rede aqui, por isso é tudo testável.

export const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Java: '#b07219',
  'C#': '#178600', 'C++': '#f34b7d', C: '#555555', Go: '#00ADD8', Rust: '#dea584',
  PHP: '#4F5D95', Ruby: '#701516', Kotlin: '#A97BFF', Swift: '#F05138', Dart: '#00B4AB',
  HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Vue: '#41b883', Lua: '#000080',
  'Jupyter Notebook': '#DA5B0B', Elixir: '#6e4a7e', Scala: '#c22d40', R: '#198CE7',
};

const LANG_TITLES = {
  JavaScript: 'Mago do JavaScript', TypeScript: 'Guardião dos Tipos', Python: 'Encantador de Serpentes',
  Java: 'Arquiteto de Classes', 'C#': 'Cavaleiro .NET', 'C++': 'Domador de Ponteiros', C: 'Raiz do Metal',
  Go: 'Gopher Veloz', Rust: 'Caranguejo Destemido', PHP: 'Elefante Raiz', Ruby: 'Joalheiro do Código',
  Kotlin: 'Androide Elegante', Swift: 'Pássaro da Maçã', Dart: 'Artesão de Widgets', HTML: 'Construtor da Web',
  CSS: 'Artista dos Pixels', Shell: 'Senhor do Terminal', 'Jupyter Notebook': 'Cientista de Dados', Vue: 'Alquimista Reativo',
};

export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function languageTitle(lang) {
  return LANG_TITLES[lang] ?? (lang ? `Especialista em ${lang}` : 'Explorador Poliglota');
}

/** Linguagens por quantidade de repositórios próprios (forks não contam). */
export function topLanguages(repos, limit = 5) {
  const counts = new Map();
  for (const r of repos) {
    if (r.fork || !r.language) continue;
    counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({
      name,
      count,
      percent: total ? Math.round((count / total) * 100) : 0,
      color: LANG_COLORS[name] ?? '#8b93a7',
    }));
}

export function repoStats(repos) {
  const own = repos.filter((r) => !r.fork);
  const stars = own.reduce((s, r) => s + (r.stargazers_count ?? 0), 0);
  const forks = own.reduce((s, r) => s + (r.forks_count ?? 0), 0);
  const top = [...own].sort((a, b) =>
    (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0) ||
    new Date(b.pushed_at ?? 0) - new Date(a.pushed_at ?? 0))[0] ?? null;
  return {
    total: own.length,
    forked: repos.length - own.length,
    stars,
    forks,
    topRepo: top && {
      name: top.name,
      description: top.description ?? '',
      stars: top.stargazers_count ?? 0,
      language: top.language ?? null,
      url: top.html_url,
    },
  };
}

/** Quantos commits um PushEvent representa (a API nem sempre traz o número). */
export function commitsIn(event) {
  const p = event.payload ?? {};
  if (Number.isFinite(p.size)) return p.size;
  if (Array.isArray(p.commits)) return p.commits.length || 1;
  return 1;
}

/** Atividade recente: horários, dias da semana e tipos de contribuição. */
export function activity(events, tzOffsetMinutes = 0) {
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const days = new Set();
  let commits = 0, prs = 0, issues = 0, reviews = 0, starsGiven = 0;
  const repos = new Map();
  let total = 0;

  for (const e of events) {
    const t = new Date(new Date(e.created_at).getTime() - tzOffsetMinutes * 60_000);
    if (Number.isNaN(t.getTime())) continue;
    total++;
    hours[t.getUTCHours()]++;
    weekdays[t.getUTCDay()]++;
    days.add(t.toISOString().slice(0, 10));
    const name = e.repo?.name;
    if (name) repos.set(name, (repos.get(name) ?? 0) + 1);

    switch (e.type) {
      case 'PushEvent': commits += commitsIn(e); break;
      case 'PullRequestEvent': if (e.payload?.action === 'opened') prs++; break;
      case 'IssuesEvent': if (e.payload?.action === 'opened') issues++; break;
      case 'PullRequestReviewEvent': reviews++; break;
      case 'WatchEvent': starsGiven++; break;
    }
  }

  const peakHour = total ? hours.indexOf(Math.max(...hours)) : null;
  const peakDay = total ? weekdays.indexOf(Math.max(...weekdays)) : null;
  const weekend = weekdays[0] + weekdays[6];
  const favoriteRepo = [...repos.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    total,
    hours,
    weekdays,
    peakHour,
    peakDay,
    weekendRatio: total ? weekend / total : 0,
    activeDays: days.size,
    longestStreak: longestStreak([...days]),
    commits, prs, issues, reviews, starsGiven,
    favoriteRepo,
  };
}

export function longestStreak(isoDays) {
  const sorted = [...new Set(isoDays)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    const t = Date.parse(`${d}T00:00:00Z`);
    run = prev !== null && t - prev === 86_400_000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

/** A "personalidade dev", baseada em quando a pessoa programa. */
export function persona(act) {
  if (!act.total) return { emoji: '👻', name: 'Fantasma Silencioso', text: 'Pouca atividade pública recente. Misterioso... ou trabalhando em repositórios privados.' };
  if (act.weekendRatio >= 0.4) return { emoji: '⚔️', name: 'Guerreiro de Fim de Semana', text: 'Enquanto o mundo descansa, você faz deploy.' };
  const h = act.peakHour;
  if (h < 5) return { emoji: '🦉', name: 'Coruja da Madrugada', text: 'Seu melhor código nasce quando todo mundo está dormindo.' };
  if (h < 12) return { emoji: '☀️', name: 'Madrugador Produtivo', text: 'Café na mão e commits antes do almoço.' };
  if (h < 18) return { emoji: '⚡', name: 'Máquina do Expediente', text: 'Foco total no horário comercial. Consistência é o seu superpoder.' };
  return { emoji: '🌙', name: 'Dev Noturno', text: 'Quando o sol se põe, seu editor acende.' };
}

export function accountAge(createdAt, now = Date.now()) {
  const start = new Date(createdAt);
  const end = new Date(now);
  const days = Math.floor((end - start) / 86_400_000);
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  const anniversary = new Date(start);
  anniversary.setUTCFullYear(end.getUTCFullYear());
  if (end < anniversary) years--;
  return { years, days };
}

/** Pontuação divertida de 0 a 100 (escala logarítmica para não favorecer só os famosos). */
export function devScore({ repos, act, followers }) {
  const log = (v, max) => Math.min(1, Math.log10(1 + v) / Math.log10(1 + max));
  const score =
    25 * log(repos.total, 100) +
    20 * log(repos.stars, 1000) +
    15 * log(followers, 500) +
    25 * log(act.commits, 300) +
    15 * log(act.activeDays, 60);
  return Math.round(score);
}

export function scoreRank(score) {
  if (score >= 85) return 'Lendário';
  if (score >= 70) return 'Épico';
  if (score >= 50) return 'Raro';
  if (score >= 30) return 'Incomum';
  return 'Em ascensão';
}

/** Junta tudo em uma retrospectiva pronta para exibir. */
export function buildWrapped({ user, repos, events }, { now = Date.now(), tzOffsetMinutes = 0 } = {}) {
  const r = repoStats(repos);
  const act = activity(events, tzOffsetMinutes);
  const langs = topLanguages(repos);
  const score = devScore({ repos: r, act, followers: user.followers ?? 0 });
  return {
    user: {
      login: user.login,
      name: user.name || user.login,
      avatar: user.avatar_url,
      bio: user.bio ?? '',
      followers: user.followers ?? 0,
      following: user.following ?? 0,
      url: user.html_url,
    },
    age: accountAge(user.created_at, now),
    createdYear: new Date(user.created_at).getFullYear(),
    repos: r,
    languages: langs,
    title: languageTitle(langs[0]?.name),
    activity: act,
    persona: persona(act),
    score,
    rank: scoreRank(score),
  };
}
