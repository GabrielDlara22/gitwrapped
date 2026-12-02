<div align="center">

<img src="icon.svg" width="80" alt="GitWrapped" />

# GitWrapped

**A retrospectiva do seu GitHub, no estilo stories.**
Descubra sua personalidade dev, linguagens favoritas, horário de pico e gere um card para postar.

### [✨ Gerar a minha retrospectiva →](https://gabrieldlara22.github.io/gitwrapped)

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?logo=javascript&logoColor=000)
![Zero dependências](https://img.shields.io/badge/depend%C3%AAncias-0-00e0b4)
![Canvas API](https://img.shields.io/badge/Canvas-PNG%20export-ff3d9a)
![Testes](https://img.shields.io/badge/testes-node%3Atest-339933?logo=node.js&logoColor=fff)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue)

<img src="docs/slides.png" alt="Slides do GitWrapped" width="900" />

</div>

---

## 🎬 Como funciona

Digite qualquer usuário do GitHub e assista a 9 telas animadas, como nos stories do Instagram:

| | Slide | O que mostra |
|---|---|---|
| 👋 | Boas-vindas | Avatar e nome |
| 📅 | Tempo de casa | Dias desde que a conta foi criada |
| 📦 | Acervo | Repositórios, estrelas e seguidores |
| 🧑‍💻 | Linguagens | Top 5 + um **título** (ex.: *Caranguejo Destemido* para Rust 🦀) |
| ⭐ | Repositório estrela | O projeto mais popular |
| 🕐 | Relógio interno | Gráfico das 24h, dia favorito, maior sequência de dias e commits |
| 🦉 | Personalidade dev | Coruja da Madrugada, Dev Noturno, Guerreiro de Fim de Semana... |
| 🏆 | Dev Score | Nota de 0 a 100 com raridade (Incomum → Lendário) |
| 📤 | Resumo | **Baixar card em PNG**, compartilhar link e ver de novo |

<div align="center">
<img src="docs/card.png" alt="Card gerado para compartilhar" width="320" />
<br /><sub>Card gerado em 1080×1350, pronto para Instagram/LinkedIn</sub>
</div>

### Controles

Toque ou <kbd>→</kbd> para avançar · <kbd>←</kbd> para voltar · segurar ou <kbd>Espaço</kbd> para pausar · <kbd>Esc</kbd> para sair

Links compartilháveis: `?u=usuario` abre direto a retrospectiva de alguém, e `?demo` abre o exemplo.

## 🚀 Rodando localmente

Só precisa do [Node.js](https://nodejs.org) 18+. Não tem nada para instalar.

```bash
npm start   # http://localhost:5173
npm test    # 22 testes
```

## 🏗️ Arquitetura

```
src/
├── github.js    # cliente da API: paginação, cache, rate limit e erros amigáveis
├── analyze.js   # transforma dados brutos em estatísticas (funções puras)
├── card.js      # desenha o card PNG com Canvas 2D
├── demo.js      # perfil fictício determinístico (modo exemplo/offline)
├── app.js       # player de stories e interface
└── styles.css
```

**Decisões técnicas**

- **100% client-side:** chama a API pública do GitHub direto do navegador. Não tem backend nem token, e não coleta dados.
- **Resiliente:** se os eventos falharem, a retrospectiva sai mesmo assim. O limite da API (60 req/h) mostra quando dá para tentar de novo, e um cache de 10 minutos evita chamadas repetidas.
- **Fuso horário correto:** o "horário de pico" é calculado no horário local de quem está vendo.
- **Score justo:** escala logarítmica, para que perfis pequenos e ativos também pontuem bem.
- **Seguro:** todo texto vindo da API é escapado antes de ir para o HTML.
- **Acessível:** navegação por teclado, `aria-live` e respeito a `prefers-reduced-motion`.
- **Testável:** a rede é injetável (`fetchImpl`), então os testes rodam sem internet.

## 🛣️ Ideias futuras

- [ ] Comparar dois perfis lado a lado ("batalha de devs")
- [ ] Trilha sonora nos slides
- [ ] Mais personalidades (ex.: "Colecionador de Estrelas", "Revisor Implacável")
- [ ] Versão em inglês

Contribuições são bem-vindas, veja o [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 Licença

[MIT](LICENSE). Não é afiliado ao GitHub.
