// Perfil fictício para o modo exemplo (funciona offline e sem gastar limite da API).

function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function demoProfile(now = Date.now()) {
  const rand = rng(42);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const user = {
    login: 'dev-exemplo',
    name: 'Dev Exemplo',
    avatar_url: 'icon.svg',
    bio: 'Perfil fictício para demonstração',
    followers: 128,
    following: 64,
    public_repos: 24,
    created_at: new Date(now - 4.3 * 365.25 * 86_400_000).toISOString(),
    html_url: 'https://github.com',
  };

  const langs = ['TypeScript', 'TypeScript', 'TypeScript', 'Python', 'Python', 'JavaScript', 'Go', 'Rust', 'CSS'];
  const names = ['api-pagamentos', 'portfolio', 'bot-discord', 'dotfiles', 'chat-realtime', 'cli-tarefas',
    'ml-previsao', 'game-snake', 'landing-page', 'scraper-precos', 'design-system', 'raytracer'];
  const repos = names.map((name, i) => ({
    name,
    fork: false,
    language: langs[i % langs.length],
    stargazers_count: i === 4 ? 342 : Math.floor(rand() * 40),
    forks_count: Math.floor(rand() * 12),
    description: i === 4 ? 'Chat em tempo real com WebSockets, salas e indicador de digitação.' : '',
    html_url: 'https://github.com',
    pushed_at: new Date(now - i * 5 * 86_400_000).toISOString(),
  }));
  repos.push({ name: 'awesome-lista', fork: true, language: 'Markdown', stargazers_count: 0, forks_count: 0 });

  // Atividade concentrada à noite, com sequências de dias seguidos
  const types = ['PushEvent', 'PushEvent', 'PushEvent', 'PushEvent', 'PullRequestEvent', 'IssuesEvent', 'PullRequestReviewEvent', 'WatchEvent'];
  const events = [];
  for (let d = 0; d < 80; d++) {
    if (rand() < 0.3) continue;
    const perDay = 1 + Math.floor(rand() * 5);
    for (let k = 0; k < perDay; k++) {
      const hour = rand() < 0.7 ? 19 + Math.floor(rand() * 5) : 9 + Math.floor(rand() * 8);
      const t = new Date(now - d * 86_400_000);
      t.setHours(hour, Math.floor(rand() * 60));
      const type = pick(types);
      events.push({
        type,
        created_at: t.toISOString(),
        repo: { name: `dev-exemplo/${pick(names.slice(0, 5))}` },
        payload: type === 'PushEvent' ? { size: 1 + Math.floor(rand() * 4) } : { action: 'opened' },
      });
    }
  }
  return { user, repos, events: events.slice(0, 300) };
}
