# Easy profile for GitHub

Make your GitHub profile page by answering one simple question at a time. You do not need to know how to code.

**[Start here](https://e81solutions.github.io/easy-github-profile/)** (English, Português, Español)

## What makes it different

- **One question per screen**, in everyday words, with examples you can click and change.
- **You see the page while you answer.** The part you are writing is marked in yellow.
- **It goes with you to the end.** The last step opens the right GitHub page, already filled in, tells you which button to
  click and then checks whether your page is online.
- **Nothing to fill twice.** If you already have a GitHub account, your name, bio, website and projects come from there.
- **Three looks:** simple, colourful and organised.

## Your data

There is no server, account or tracking. Your answers stay in your browser until you send them to GitHub. To build the
preview, your browser reads public data from the GitHub API and loads the labels from [shields.io](https://shields.io).

## For developers

Plain HTML, CSS and JavaScript, with no build step. Open `docs/index.html` in a browser to run it.

| File | What it has |
|---|---|
| `docs/texts.js` | Everything people read, in the three languages |
| `docs/profile.js` | Turns answers into Markdown (no page code, runs in Node too) |
| `docs/app.js` | Questions, preview and the publishing guide |

Tests: `node --test tests/profile.test.js`

Corrections and new languages are welcome: add your language to `docs/texts.js` and to the two lists of languages.

## Em português

Monte sua página de perfil do GitHub respondendo uma pergunta simples por vez, sem saber programar. Você vê a página se
formando e, no fim, o guia mostra onde clicar para colocar no ar e confere se deu certo.
**[Comece aqui](https://e81solutions.github.io/easy-github-profile/)**

## Licence

[MIT](LICENSE). Made by [E81 Solutions](https://e81.uk). Not an official GitHub product.
