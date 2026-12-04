# Cómo publicar Háblalo Easy Read (gratis)

Todo corre en el **plan gratuito de Cloudflare**: un solo Worker publica la página y la API de IA.
No hace falta tarjeta de crédito.

```
hablalo-easy-read/
├── public/index.html      ← la página (buscador de lectura fácil)
├── worker/src/index.js    ← la API /api/simplify (IA + prompt de lectura fácil)
├── wrangler.toml          ← configuración de Cloudflare
└── DEPLOY.md              ← este archivo
```

## Qué usa y cuánto cuesta

| Parte | Servicio | Costo |
|---|---|---|
| Página + API | Cloudflare Workers | Gratis |
| IA | Workers AI, modelo `@cf/google/gemma-4-26b-a4b-it` | Gratis hasta 10.000 neurons por día (alcanza para la demo y el jurado) |
| Pictogramas | API de ARASAAC | Gratis |
| Voz, PDF, micrófono | El navegador | Gratis |

Si se agota el cupo del día o la IA falla, la página **no se rompe**: muestra los ejemplos
cargados a mano o una versión básica, con un aviso. El cupo se renueva todos los días (00:00 UTC).

## Opción A: desde el panel de Cloudflare (sin instalar nada) — recomendada

1. Subir estos archivos al repo https://github.com/Asteroid-Technologies/hablalo-easy-read respetando las carpetas.
2. Crear una cuenta gratis en https://dash.cloudflare.com (si no hay una).
3. Ir a **Workers & Pages** → **Create application** → **Import a repository**.
4. Conectar la cuenta de GitHub de la organización Asteroid-Technologies y elegir el repo `hablalo-easy-read`
   (funciona con repos privados).
5. En la configuración:
   - **Project name:** `hablalo-easy-read` (tiene que ser igual al `name` de `wrangler.toml`).
   - **Root directory:** la raíz del repo (donde está `wrangler.toml`).
   - **Deploy command:** dejar el que viene, `npx wrangler deploy`.
6. **Save and Deploy**. En uno o dos minutos queda publicado en
   `https://hablalo-easy-read.<tu-subdominio>.workers.dev`.

Cada `git push` a la rama principal vuelve a publicar solo.

## Opción B: desde la terminal

Requiere Node.js 18 o más nuevo.

```bash
cd hablalo-easy-read
npx wrangler login      # abre el navegador para entrar a Cloudflare
npx wrangler deploy     # publica página + API
```

## Probar que funciona

1. Abrir la URL `https://hablalo-easy-read.<tu-subdominio>.workers.dev`.
2. Pegar un texto cualquiera (no uno de los ejemplos) y tocar **Hacerlo fácil**.
3. Probar **Simple / Muy simple**, **Leémelo** y el micrófono (necesita https: ya lo tiene).

Probar solo la API:

```bash
curl -X POST https://hablalo-easy-read.<tu-subdominio>.workers.dev/api/simplify \
  -H "Content-Type: application/json" \
  -d '{"text":"La escuela permanecerá cerrada el lunes por trabajos de mantenimiento.","lang":"es","level":"easy"}'
```

Respuesta esperada (el texto puede variar):

```json
{"lines":[{"text":"El lunes no hay escuela.","keywords":["lunes","escuela"]}, ...]}
```

## Ajustes

Todo se cambia en `wrangler.toml`, sección `[vars]`:

- **`MODEL`**: el modelo de IA. Si Cloudflare deja de ofrecerlo gratis, elegir otro del
  catálogo de Workers AI que diga que está disponible en el plan Free.
- **`ALLOWED_ORIGINS`**: desde qué sitios se puede llamar a la API. La página propia siempre
  puede. Para la demo se puede dejar `"*"`; después conviene poner solo los dominios propios.

El prompt de lectura fácil está en `worker/src/index.js`, función `buildPrompt`.

## Privacidad

- La API **no guarda ni registra** los textos (`observability` desactivado y sin base de datos).
- Los textos solo pasan por el modelo de Workers AI para generar la respuesta.
- La página guarda en el navegador de cada persona solo sus preferencias de accesibilidad.

## Publicar la página en otro lado (opcional)

Si la página se publica fuera del Worker (por ejemplo GitHub Pages), en `public/index.html`
poner la URL completa en `CONFIG.API_URL` y agregar ese dominio a `ALLOWED_ORIGINS`.
Para probar sin editar: `index.html?api=https://.../api/simplify`.

## Licencias

- Código: Apache 2.0.
- Pictogramas: Sergio Palao para ARASAAC (Gobierno de Aragón), CC BY-NC-SA. No se guardan
  en el repo: la página los pide a la API de ARASAAC al momento de mostrarlos.
