# Como contribuir

Obrigado pelo interesse! 💜

1. Faça um fork e crie uma branch: `git checkout -b feat/nova-personalidade`
2. Rode com `npm start` e teste com `npm test`
3. Lógica nova vai em `src/analyze.js` **com teste** em `tests/`
4. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (`feat:`, `fix:`, `docs:`)
5. Abra um Pull Request

## Ideias fáceis para começar

- Novos títulos de linguagem em `LANG_TITLES` (`src/analyze.js`)
- Novas personalidades em `persona()`
- Novas cores de linguagem em `LANG_COLORS`

## Padrões

- Sem dependências externas: o projeto é plug and play
- Todo texto vindo da API passa por `esc()` antes de ir para o HTML
