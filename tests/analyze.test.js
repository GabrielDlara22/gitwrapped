import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  topLanguages, repoStats, activity, longestStreak, persona, accountAge,
  devScore, scoreRank, commitsIn, languageTitle, buildWrapped,
} from '../src/analyze.js';
import { demoProfile } from '../src/demo.js';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const ev = (type, iso, payload = {}, repo = 'u/a') => ({ type, created_at: iso, payload, repo: { name: repo } });

describe('topLanguages', () => {
  test('conta por repositório, ignora forks e linguagem nula', () => {
    const langs = topLanguages([
      { language: 'Python' }, { language: 'Python' }, { language: 'Go' },
      { language: 'Go', fork: true }, { language: null },
    ]);
    assert.deepEqual(langs.map((l) => [l.name, l.count, l.percent]), [['Python', 2, 67], ['Go', 1, 33]]);
    assert.equal(langs[0].color, '#3572A5');
  });

  test('desempata por nome e respeita o limite', () => {
    const repos = ['Rust', 'C', 'Go', 'Java', 'PHP', 'Ruby'].map((language) => ({ language }));
    const langs = topLanguages(repos, 3);
    assert.deepEqual(langs.map((l) => l.name), ['C', 'Go', 'Java']);
  });

  test('linguagem desconhecida ganha cor neutra', () => {
    assert.equal(topLanguages([{ language: 'Zig' }])[0].color, '#8b93a7');
  });
});

describe('repoStats', () => {
  test('soma estrelas só dos repositórios próprios e acha o destaque', () => {
    const s = repoStats([
      { name: 'a', stargazers_count: 5, forks_count: 1 },
      { name: 'b', stargazers_count: 50, forks_count: 3, description: 'top' },
      { name: 'c', stargazers_count: 999, fork: true },
    ]);
    assert.equal(s.total, 2);
    assert.equal(s.forked, 1);
    assert.equal(s.stars, 55);
    assert.equal(s.topRepo.name, 'b');
  });

  test('sem repositórios não quebra', () => {
    assert.equal(repoStats([]).topRepo, null);
  });
});

describe('commitsIn', () => {
  test('usa size, depois commits, e no mínimo 1', () => {
    assert.equal(commitsIn({ payload: { size: 4 } }), 4);
    assert.equal(commitsIn({ payload: { commits: [1, 2] } }), 2);
    assert.equal(commitsIn({ payload: {} }), 1);
    assert.equal(commitsIn({}), 1);
  });
});

describe('activity', () => {
  test('agrega horários, dias, tipos e repositório favorito', () => {
    const a = activity([
      ev('PushEvent', '2026-11-30T22:10:00Z', { size: 3 }, 'u/x'),
      ev('PushEvent', '2026-11-30T22:40:00Z', { size: 2 }, 'u/x'),
      ev('PullRequestEvent', '2026-11-29T10:00:00Z', { action: 'opened' }),
      ev('PullRequestEvent', '2026-11-29T11:00:00Z', { action: 'closed' }),
      ev('IssuesEvent', '2026-11-28T10:00:00Z', { action: 'opened' }),
      ev('WatchEvent', '2026-11-28T10:00:00Z'),
      ev('PushEvent', 'data quebrada'),
    ]);
    assert.equal(a.total, 6); // a data quebrada é ignorada
    assert.equal(a.commits, 5);
    assert.equal(a.prs, 1);
    assert.equal(a.issues, 1);
    assert.equal(a.starsGiven, 1);
    assert.equal(a.peakHour, 10);
    assert.equal(a.activeDays, 3);
    assert.equal(a.longestStreak, 3);
    assert.equal(a.favoriteRepo, 'u/a');
  });

  test('aplica o fuso horário (UTC-3 => 180 minutos)', () => {
    const a = activity([ev('PushEvent', '2026-11-30T02:00:00Z')], 180);
    assert.equal(a.peakHour, 23);
    assert.equal(a.peakDay, 0); // 29/11/2026 23h local = domingo
  });

  test('lista vazia', () => {
    const a = activity([]);
    assert.equal(a.peakHour, null);
    assert.equal(a.weekendRatio, 0);
  });
});

describe('longestStreak', () => {
  test('conta dias consecutivos, ignorando duplicados e ordem', () => {
    assert.equal(longestStreak(['2026-01-03', '2026-01-01', '2026-01-02', '2026-01-02', '2026-01-10']), 3);
    assert.equal(longestStreak([]), 0);
    assert.equal(longestStreak(['2026-02-28', '2026-03-01']), 2);
  });
});

describe('persona', () => {
  const base = { total: 10, weekendRatio: 0 };
  test('por horário de pico', () => {
    assert.match(persona({ ...base, peakHour: 2 }).name, /Coruja/);
    assert.match(persona({ ...base, peakHour: 8 }).name, /Madrugador/);
    assert.match(persona({ ...base, peakHour: 14 }).name, /Expediente/);
    assert.match(persona({ ...base, peakHour: 21 }).name, /Noturno/);
  });
  test('fim de semana tem prioridade, e sem atividade vira fantasma', () => {
    assert.match(persona({ ...base, peakHour: 21, weekendRatio: 0.5 }).name, /Fim de Semana/);
    assert.match(persona({ total: 0 }).name, /Fantasma/);
  });
});

describe('pontuação', () => {
  test('devScore fica entre 0 e 100 e cresce com atividade', () => {
    const zero = devScore({ repos: { total: 0, stars: 0 }, act: { commits: 0, activeDays: 0 }, followers: 0 });
    const max = devScore({ repos: { total: 1e4, stars: 1e6 }, act: { commits: 1e4, activeDays: 999 }, followers: 1e6 });
    const mid = devScore({ repos: { total: 10, stars: 20 }, act: { commits: 40, activeDays: 15 }, followers: 10 });
    assert.equal(zero, 0);
    assert.equal(max, 100);
    assert.ok(mid > 30 && mid < 85, `mid=${mid}`);
  });
  test('scoreRank', () => {
    assert.equal(scoreRank(90), 'Lendário');
    assert.equal(scoreRank(10), 'Em ascensão');
  });
});

describe('extras', () => {
  test('accountAge', () => {
    assert.deepEqual(accountAge('2024-12-01T12:00:00Z', NOW), { years: 2, days: 730 });
  });
  test('languageTitle', () => {
    assert.equal(languageTitle('Rust'), 'Caranguejo Destemido');
    assert.equal(languageTitle('Zig'), 'Especialista em Zig');
    assert.equal(languageTitle(undefined), 'Explorador Poliglota');
  });
});

describe('buildWrapped com o perfil de exemplo', () => {
  test('gera retrospectiva completa e coerente', () => {
    const w = buildWrapped(demoProfile(NOW), { now: NOW });
    assert.equal(w.user.login, 'dev-exemplo');
    assert.equal(w.repos.total, 12);
    assert.equal(w.repos.topRepo.name, 'chat-realtime');
    assert.equal(w.languages[0].name, 'TypeScript');
    assert.equal(w.title, 'Guardião dos Tipos');
    assert.ok(w.activity.total > 50 && w.activity.total <= 300);
    assert.ok(w.score >= 0 && w.score <= 100);
    assert.equal(w.age.years, 4);
  });
});
