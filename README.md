# Háblalo Easy Read

**An AI toolkit that turns any text into pictograms and easy-to-read language, in Spanish, Portuguese and English.**

Built by [Asteroid Technologies](https://www.asteroidtechs.com/), the team behind [Háblalo](https://www.hablalo.app/), an accessibility app for people with hearing and speech disabilities.

> **Status:** early development. This repository is private for now and will be released as open source as part of the UNICEF Venture Fund program.

---

## Why

Millions of people, including children with intellectual disabilities, autism, language disorders, low literacy or who are still learning a language, can't fully understand everyday written information: school material, health instructions, public services, signs and forms.

Easy-read text and pictograms work, but making them by hand is slow and expensive, so most content never gets adapted. Háblalo Easy Read automates that adaptation so any organization can make its content accessible.

## What it does

Given a text input, the toolkit:

1. **Simplifies** the text into easy-to-read language (short sentences, common words, one idea per line).
2. **Pictogramizes** it by matching key concepts to pictograms, so each sentence can be read with visual support.
3. **Outputs** the result in formats ready to use: structured data (JSON), HTML and printable documents.

On top of that core, three features:

- **Adjustable reading level:** a control from "simple" to "very simple", so the same text adapts to each reader.
- **Photo to easy read:** take a picture of a sign, a form or a prescription and get it back in easy read with pictograms.
- **Guided read-aloud:** reads the text aloud and highlights each pictogram as it goes.

Supported languages: **Spanish, Portuguese and English**.

## Scope

This repository contains only the Easy Read toolkit. It is a standalone component; the core of the Háblalo app is not part of this project.

## Planned structure

```
hablalo-easy-read/
├── core/          # simplification + pictogram matching pipeline
├── languages/     # per-language rules and resources (es, pt, en)
├── api/           # HTTP API to use the toolkit as a service
├── examples/      # sample inputs and outputs
└── docs/          # guides, evaluation and accessibility criteria
```

## Roadmap

- [ ] Text simplification pipeline (ES)
- [ ] Pictogram matching (ES)
- [ ] Portuguese and English support
- [ ] Adjustable reading level
- [ ] Photo to easy read
- [ ] Guided read-aloud
- [ ] Public API and usage examples
- [ ] Evaluation with users and accessibility specialists
- [ ] Open-source release

## Getting started

Setup instructions will be added as the first modules land.

## License

The license will be defined before the public open-source release.

## Contact

Asteroid Technologies · [asteroidtechs.com](https://www.asteroidtechs.com/)
