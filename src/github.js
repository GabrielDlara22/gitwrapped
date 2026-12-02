// Busca dados públicos na API do GitHub (sem token, direto do navegador).

const API = 'https://api.github.com';
const CACHE_MS = 10 * 60_000;

export class GitHubError extends Error {
  constructor(message, kind) {
    super(message);
    this.kind = kind;
  }
}

export function isValidUsername(name) {
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(String(name ?? '').trim());
}

async function get(path, fetchImpl) {
  const res = await fetchImpl(`${API}${path}`, { headers: { Accept: 'application/vnd.github+json' } });
  if (res.status === 404) throw new GitHubError('Usuário não encontrado no GitHub.', 'not-found');
  if (res.status === 403 || res.status === 429) {
    const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
    const mins = reset ? Math.max(1, Math.ceil((reset - Date.now()) / 60_000)) : null;
    throw new GitHubError(
      `Limite da API do GitHub atingido. Tente de novo${mins ? ` em ~${mins} min` : ' mais tarde'} ou veja o exemplo.`,
      'rate-limit',
    );
  }
  if (!res.ok) throw new GitHubError(`Erro ${res.status} ao falar com o GitHub.`, 'http');
  return res.json();
}

/** Busca perfil, repositórios (até 200) e eventos públicos recentes (até 300). */
export async function fetchProfile(username, { fetchImpl = globalThis.fetch.bind(globalThis), storage = globalThis.sessionStorage } = {}) {
  const login = String(username).trim().replace(/^@/, '');
  if (!isValidUsername(login)) throw new GitHubError('Nome de usuário inválido.', 'invalid');

  const key = `gitwrapped:${login.toLowerCase()}`;
  try {
    const hit = JSON.parse(storage?.getItem(key) ?? 'null');
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  } catch { /* cache indisponível */ }

  let user;
  try {
    user = await get(`/users/${login}`, fetchImpl);
  } catch (err) {
    if (err instanceof GitHubError) throw err;
    throw new GitHubError('Sem conexão com o GitHub. Verifique sua internet.', 'network');
  }

  const repoPages = Math.min(2, Math.ceil((user.public_repos ?? 0) / 100)) || 1;
  const [repos, events] = await Promise.all([
    Promise.all(Array.from({ length: repoPages }, (_, i) =>
      get(`/users/${login}/repos?per_page=100&sort=pushed&page=${i + 1}`, fetchImpl))).then((p) => p.flat()),
    // Eventos são "bônus": se falharem, a retrospectiva sai mesmo assim
    Promise.all([1, 2, 3].map((page) =>
      get(`/users/${login}/events/public?per_page=100&page=${page}`, fetchImpl).catch(() => [])))
      .then((p) => p.flat()),
  ]);

  const data = { user, repos, events };
  try { storage?.setItem(key, JSON.stringify({ at: Date.now(), data })); } catch { /* cota cheia */ }
  return data;
}
