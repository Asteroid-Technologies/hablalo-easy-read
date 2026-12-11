# Deploy (F5)

Un solo Worker, `hablalo-easy-reading`, sirve la web (`apps/web/dist`, Static Assets) y la API (`/api/*`, Hono).
Lo despliega **Workers Builds** conectado a este repo de GitLab: no hay tokens de Cloudflare en el CI ni en el repo.

## Cómo funciona

- `apps/api/wrangler.jsonc` define `assets.directory: "../web/dist"`, `not_found_handling: "single-page-application"`
  y `run_worker_first: ["/api", "/api/*"]`. Las rutas de la web devuelven `index.html`; `/api/*` siempre pasa por el Worker
  (por ejemplo `GET /api/other` responde `404 {"error":"not_found"}`).
- La web llama a `/api/simplify` del mismo origen (no hace falta `VITE_API_URL` ni hay preflight CORS).
- `ALLOWED_ORIGINS` está vacío en producción: la API solo acepta su propio origen (o requests sin `Origin`).
  Un `Origin` ajeno recibe `403 origin_not_allowed` sin `Access-Control-Allow-Origin`.
  Para desarrollo local, `apps/api/.dev.vars.example` habilita `localhost:5173`.
- `apps/web/public/_headers` agrega CSP y headers de seguridad a la web (pictogramas de ARASAAC, worker de PDF.js,
  voz e imprimir funcionan sin violaciones de CSP).
- Si la IA falla o se acaba la cuota, la API responde `429`/`502` y la web muestra la versión básica con aviso.

## Pasos en el dashboard de Cloudflare (los hace el dueño de la cuenta)

1. **Workers & Pages → Create → Import a repository → GitLab** y autorizar el acceso al repo.
2. **Project name:** `hablalo-easy-reading` (tiene que ser igual al `name` de `wrangler.jsonc`).
3. **Production branch:** `main`.
4. **Non-production branch builds / preview builds:** desactivados (solo se despliega `main`).
5. **Root directory:** `/` (raíz del repo).
6. **Build command:** `corepack enable && pnpm install --frozen-lockfile && pnpm build`
7. **Deploy command:** `pnpm --filter @hablalo/api exec wrangler deploy`
8. **Variables de build** (no son secretas): `NODE_VERSION=24` si el log del build no muestra Node 24.
   Revisar en el log que pnpm sea la versión de `packageManager` (`pnpm@11`).
9. No hace falta cargar secretos: Workers AI y el rate limit son bindings. No agregar `account_id` al repo.

## Verificar después del deploy

```bash
URL=https://hablalo-easy-reading.<subdominio>.workers.dev
curl -i $URL/                       # 200 HTML con Content-Security-Policy
curl -i $URL/cualquier-ruta         # 200 HTML (SPA)
curl -i $URL/api/other              # 404 {"error":"not_found"}
curl -i -X POST $URL/api/simplify -H "Content-Type: application/json" \
  -d '{"text":"La escuela permanecerá cerrada el lunes.","lang":"es","level":"easy"}'
                                    # 200 {"lines":[...]} o 429/502 controlado
```

Probar también a mano en 390 px y en escritorio (ejemplo, texto propio, PDF, Escuchar, Dictar, Imprimir)
y revisar que la consola no muestre violaciones de CSP.

## Secretos

- **gitleaks** corre en cada pipeline de GitLab sobre todo el historial (job `gitleaks` en `.gitlab-ci.yml`).
- `.dev.vars`, `.env*` y `.wrangler/` están en `.gitignore`.
- El secret scanning de GitHub solo aplica si el repo se publica en GitHub; en ese caso, activarlo en
  **Settings → Code security**.
