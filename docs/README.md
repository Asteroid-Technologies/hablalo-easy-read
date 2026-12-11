# Documentation

- [Architecture](architecture.md): how `apps/web`, `apps/api` and `packages/core` fit together, the request flow, the fallback and privacy.
- [API](api.md): the `POST /api/simplify` contract, limits and errors.
- [Deployment](deployment.md): how to deploy the Worker that serves the web and the API, and its security headers.
- [Architecture decision records](adr/): why the project is built this way.

Each package also has its own README:

- [`apps/api/README.md`](../apps/api/README.md)
- [`apps/web/README.md`](../apps/web/README.md)

The `prototype/` folder keeps the first prototype (one Worker serving the page and the API). Its [`DEPLOY.md`](../prototype/DEPLOY.md) is only a historical reference.
