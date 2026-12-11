# Háblalo Easy Read

[English](#english) · [Español](#español)

## English

**An open-source toolkit that turns any text into easy-to-read language with pictograms, in Spanish, Portuguese and English.**

Built by [Asteroid Technologies](https://www.asteroidtechs.com/), the team behind [Háblalo](https://www.hablalo.app/), an accessibility app for people with hearing and speech disabilities.
Released as open source as part of the UNICEF Venture Fund program.

### What it is

Many people cannot fully understand everyday written information: school notes, health instructions, public services, forms.
This includes people with intellectual disabilities, autism or language disorders, people with low literacy and people who are still learning the language.
Easy-read text with pictograms helps them, but writing it by hand is slow, so most content is never adapted.

Háblalo Easy Read does that adaptation automatically:

1. **Simplifies** the text with AI into short sentences, common words and one idea per line.
2. **Adds pictograms** from [ARASAAC](https://arasaac.org) to the key words of each sentence.
3. **Shows** the result on a page that can be read aloud, viewed as full-screen cards or printed.

Other features: two reading levels ("Simple" and "Very simple"), dictation, reading PDF and TXT files in the browser,
and an accessibility panel (text size, high contrast, dark mode, easier-to-read font, voice speed).
If the AI is not available, the page still works with a basic simplification.

### Demo

[https://hablalo-easy-reading.vercel.app/](https://hablalo-easy-reading.vercel.app/)

> Provisional demo: for now it only shows the basic version, without AI.
> The full version, with AI, will run on the Cloudflare Worker (see the [deployment guide](docs/deployment.md)).

![Háblalo Easy Read results page: the Spanish text "La escuela permanecerá cerrada el lunes debido a trabajos programados de mantenimiento del edificio." becomes two easy sentences, "No hay escuela el lunes." and "Están arreglando el edificio.": the first with pictograms of a calendar and a closed school, the second with a wrench.](docs/assets/screenshot-results.png)

### Run it locally

You need Node.js 24 and pnpm 11.

```bash
pnpm install
pnpm dev        # web (http://localhost:5173) and API (http://127.0.0.1:8787) together
pnpm test       # unit tests of every package
pnpm --filter @hablalo/web e2e:install   # once, downloads the Playwright browsers
pnpm e2e        # end-to-end tests (network always mocked)
```

- The API uses Workers AI, so `pnpm dev` needs `npx wrangler login` first (free Cloudflare account).
- Copy [`apps/api/.dev.vars.example`](apps/api/.dev.vars.example) to `apps/api/.dev.vars` (ignored by git). It allows the Vite dev server origin, so the local web can use the API.
- Without a Cloudflare account, run only the web without AI: `VITE_API_URL= pnpm --filter @hablalo/web dev`. The page shows the basic version.
- `VITE_API_URL` changes the simplify API used by the web build. In production it is not needed: the Worker serves the web and the API on the same origin. See [`apps/web/README.md`](apps/web/README.md).

Other scripts: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm build`.

### Architecture

A pnpm monorepo with three packages:

| Package                          | What it does                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [`packages/core`](packages/core) | `@hablalo/easy-read`: prompt, AI answer parser, basic fallback, ARASAAC finder, HTML/JSON render.             |
| [`apps/api`](apps/api/README.md) | `@hablalo/api`: Cloudflare Worker (Hono) with `POST /api/simplify`, using Workers AI. It also serves the web. |
| [`apps/web`](apps/web/README.md) | `@hablalo/web`: React + Vite page, served by the Worker as static files.                                      |

More details in [`docs/architecture.md`](docs/architecture.md), the [API reference](docs/api.md), the [decision records](docs/adr/) and the [deployment guide](docs/deployment.md).

### Privacy

- Texts are only sent to the AI model and returned. The API never stores nor logs them.
- PDF and TXT files are read in the browser. They are never uploaded.
- Display preferences are saved only in the browser (`localStorage`). No cookies, no analytics, no CDNs.
- Dictation and some online voices are browser features that may send audio or text to the browser vendor. See [`apps/web/README.md`](apps/web/README.md).

### Licenses

- The code is under the [Apache License 2.0](LICENSE).
- The Háblalo logo and the name "Háblalo" are trademarks and are **not** under the Apache License 2.0. See [`brand/README.md`](brand/README.md).
- ARASAAC pictograms (Sergio Palao, Government of Aragón, CC BY-NC-SA) are **not** included in this repository. The page loads them live from ARASAAC.
- Third-party notices are in [`NOTICE`](NOTICE).

### Contributing and security

- How to contribute: [`CONTRIBUTING.md`](CONTRIBUTING.md). Code of conduct: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- To report a vulnerability, do not open a public issue. Follow [`SECURITY.md`](SECURITY.md).
- Changes: [`CHANGELOG.md`](CHANGELOG.md).

## Español

**Un toolkit de código abierto que convierte cualquier texto en lectura fácil con pictogramas, en español, portugués e inglés.**

Lo hace [Asteroid Technologies](https://www.asteroidtechs.com/), el equipo de [Háblalo](https://www.hablalo.app/), una app de accesibilidad para personas con discapacidad auditiva y del habla.
Se publica como código abierto dentro del programa UNICEF Venture Fund.

### Qué es

Mucha gente no entiende del todo la información escrita de todos los días: notas de la escuela, indicaciones de salud, trámites, formularios.
Por ejemplo, personas con discapacidad intelectual, autismo o trastornos del lenguaje, personas con poca alfabetización y personas que están aprendiendo el idioma.
La lectura fácil con pictogramas las ayuda, pero escribirla a mano lleva tiempo, y por eso casi nada se adapta.

Háblalo Easy Read hace esa adaptación sola:

1. **Simplifica** el texto con IA: frases cortas, palabras comunes y una idea por línea.
2. **Agrega pictogramas** de [ARASAAC](https://arasaac.org) a las palabras clave de cada frase.
3. **Muestra** el resultado en una página que se puede escuchar, ver como tarjetas a pantalla completa o imprimir.

Además: dos niveles de lectura ("Simple" y "Muy simple"), dictado por micrófono, lectura de archivos PDF y TXT en el navegador
y un panel de accesibilidad (tamaño de letra, alto contraste, modo oscuro, letra más fácil de leer, velocidad de la voz).
Si la IA no está disponible, la página sigue andando con una simplificación básica.

### Demo

[https://hablalo-easy-reading.vercel.app/](https://hablalo-easy-reading.vercel.app/)

> Demo provisoria: por ahora muestra solo la versión básica, sin IA.
> La versión completa, con IA, va a correr en el Worker de Cloudflare (mirá la [guía de despliegue](docs/deployment.md)).

![Página de resultados de Háblalo Easy Read: el texto "La escuela permanecerá cerrada el lunes debido a trabajos programados de mantenimiento del edificio." queda en dos frases fáciles, "No hay escuela el lunes." y "Están arreglando el edificio.": la primera con pictogramas de un calendario y una escuela cerrada, la segunda con una llave inglesa.](docs/assets/screenshot-results.png)

### Cómo correrlo

Necesitás Node.js 24 y pnpm 11.

```bash
pnpm install
pnpm dev        # web (http://localhost:5173) y API (http://127.0.0.1:8787) juntas
pnpm test       # tests unitarios de todos los paquetes
pnpm --filter @hablalo/web e2e:install   # una sola vez, baja los navegadores de Playwright
pnpm e2e        # tests de punta a punta (la red siempre está simulada)
```

- La API usa Workers AI, así que `pnpm dev` necesita `npx wrangler login` antes (cuenta gratis de Cloudflare).
- Copiá [`apps/api/.dev.vars.example`](apps/api/.dev.vars.example) a `apps/api/.dev.vars` (git lo ignora). Permite el origen del servidor de Vite, así la web local puede usar la API.
- Sin cuenta de Cloudflare, corré solo la web sin IA: `VITE_API_URL= pnpm --filter @hablalo/web dev`. La página muestra la versión básica.
- `VITE_API_URL` cambia qué API usa el build de la web. En producción no hace falta: el Worker sirve la web y la API en el mismo origen. Mirá [`apps/web/README.md`](apps/web/README.md).

Otros scripts: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm build`.

### Arquitectura

Un monorepo pnpm con tres paquetes:

| Paquete                          | Qué hace                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [`packages/core`](packages/core) | `@hablalo/easy-read`: prompt, lectura de la respuesta de la IA, versión básica, buscador ARASAAC, HTML/JSON. |
| [`apps/api`](apps/api/README.md) | `@hablalo/api`: Cloudflare Worker (Hono) con `POST /api/simplify`, usa Workers AI. También sirve la web.     |
| [`apps/web`](apps/web/README.md) | `@hablalo/web`: página en React + Vite, servida por el Worker como archivos estáticos.                       |

Más detalles en [`docs/architecture.md`](docs/architecture.md), la [referencia de la API](docs/api.md), las [decisiones de arquitectura](docs/adr/) y la [guía de despliegue](docs/deployment.md) (en inglés).

### Privacidad

- Los textos solo se mandan al modelo de IA y vuelven. La API nunca los guarda ni los registra.
- Los archivos PDF y TXT se leen en el navegador. Nunca se suben.
- Las preferencias de pantalla se guardan solo en el navegador (`localStorage`). Sin cookies, sin analítica, sin CDNs.
- El dictado y algunas voces en línea son funciones del navegador que pueden mandar audio o texto a su proveedor. Mirá [`apps/web/README.md`](apps/web/README.md).

### Licencias

- El código está bajo la [licencia Apache 2.0](LICENSE).
- El logo de Háblalo y el nombre "Háblalo" son marcas y **no** están bajo la licencia Apache 2.0. Mirá [`brand/README.md`](brand/README.md).
- Los pictogramas de ARASAAC (Sergio Palao, Gobierno de Aragón, CC BY-NC-SA) **no** están incluidos en este repositorio. La página los pide en vivo a ARASAAC.
- Los avisos de terceros están en [`NOTICE`](NOTICE).

### Contribuir y seguridad

- Cómo contribuir: [`CONTRIBUTING.md`](CONTRIBUTING.md). Código de conducta: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
- Para reportar una vulnerabilidad, no abras un issue público. Seguí [`SECURITY.md`](SECURITY.md).
- Cambios: [`CHANGELOG.md`](CHANGELOG.md).
