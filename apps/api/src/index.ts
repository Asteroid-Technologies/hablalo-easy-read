import { createApp } from "./app.js";
import { toBindings } from "./bindings.js";

const app = createApp();

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, toBindings(env), ctx);
  },
} satisfies ExportedHandler<Env>;
