/**
 * Háblalo Easy Read · API de simplificación (Cloudflare Worker)
 *
 * POST /api/simplify
 *   body:  { "text": "...", "lang": "es" | "pt" | "en", "level": "easy" | "very" }
 *   resp:  { "lines": [ { "text": "Frase corta.", "keywords": ["palabra"] } ] }
 *
 * - Usa Workers AI (plan gratuito de Cloudflare). El modelo se cambia con la variable MODEL.
 * - No guarda ni registra los textos: solo los manda al modelo y devuelve el resultado.
 * - El mismo worker publica la página (carpeta /public). Las demás rutas las sirve Cloudflare.
 * - CORS: acepta la página propia y los orígenes de ALLOWED_ORIGINS (separados por coma, o "*").
 */

const MAX_CHARS = 6000;
const LANGS = { es: "Spanish", pt: "Portuguese (Brazil)", en: "English" };
const LEVELS = {
  easy: { words: 12, lines: 14, label: "simple" },
  very: { words: 7, lines: 9, label: "very simple" },
};

/* -------------------------------------------------------------------------
   Prompt de lectura fácil
   Basado en las pautas de lectura fácil (Inclusion Europe / IFLA):
   una idea por frase, frases cortas, palabras comunes, voz activa.
   ------------------------------------------------------------------------- */
function buildPrompt(lang, level) {
  const L = LEVELS[level];
  const register = {
    es: "Use neutral Latin American Spanish. Address the reader as \"tú\".",
    pt: "Use Brazilian Portuguese. Address the reader as \"você\".",
    en: "Use plain English. Address the reader as \"you\".",
  }[lang];

  return `You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.

Write the result in ${LANGS[lang]}, whatever the language of the input. ${register}

Reading level: ${L.label}.
Rules:
- One idea per sentence. Each sentence has at most ${L.words} words.
- Use short, common, concrete words. Explain or replace difficult words.
- Use active voice and present tense when possible.
- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.
- Do not add information that is not in the text. Do not give opinions.
- Put the most important idea first.
- Write numbers as digits (3, not three).
- Use at most ${L.lines} sentences.${level === "very" ? "\n- Very simple: keep only the essential information. Prefer 3 to 6 words per sentence." : ""}

For each sentence, give 1 or 2 keywords to find a pictogram:
- Concrete words that a picture can show (objects, places, people, actions, days).
- In ${LANGS[lang]}, base form: singular nouns, verbs in the infinitive, no articles.

Answer ONLY with JSON, no other text, in exactly this shape:
{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}`;
}

/* ------------------------------------------------------------------------- */

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(request.url);
    if (url.pathname !== "/api/simplify") return json({ error: "not_found" }, 404, cors);
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);
    if (request.headers.get("Origin") && !cors["Access-Control-Allow-Origin"]) return json({ error: "origin_not_allowed" }, 403, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, cors); }

    const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_CHARS) : "";
    const lang = LANGS[body.lang] ? body.lang : "es";
    const level = LEVELS[body.level] ? body.level : "easy";
    if (!text) return json({ error: "empty_text" }, 400, cors);

    try {
      const out = await env.AI.run(env.MODEL || "@cf/google/gemma-4-26b-a4b-it", {
        messages: [
          { role: "system", content: buildPrompt(lang, level) },
          { role: "user", content: text },
        ],
        max_tokens: 1200,
        temperature: 0.2,
      });
      const lines = parseLines(readText(out), LEVELS[level].lines);
      if (!lines.length) return json({ error: "empty_result" }, 502, cors);
      return json({ lines }, 200, cors);
    } catch (err) {
      // Cupo diario agotado o modelo no disponible: el front usa su respaldo.
      const msg = String(err && err.message || err);
      const quota = /4006|daily|neurons|quota|limit/i.test(msg);
      return json({ error: quota ? "quota_exceeded" : "ai_error" }, quota ? 429 : 502, cors);
    }
  },
};

/* ---------- utilidades ---------- */

// Workers AI devuelve { response } en modelos clásicos y { choices } en los compatibles con OpenAI.
function readText(out) {
  if (!out) return "";
  if (typeof out === "string") return out;
  if (typeof out.response === "string") return out.response;
  if (out.response && typeof out.response === "object") return JSON.stringify(out.response);
  const c = out.choices && out.choices[0];
  if (c && c.message && typeof c.message.content === "string") return c.message.content;
  return "";
}

// Saca el JSON aunque el modelo agregue texto o ```json alrededor, y limpia el resultado.
export function parseLines(raw, maxLines) {
  let data = null;
  const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try { data = JSON.parse(raw.slice(start, end + 1)); } catch { data = null; }
  }
  let lines = data && Array.isArray(data.lines) ? data.lines : [];
  // Respaldo: si no vino JSON, una línea por oración, sin pictogramas.
  if (!lines.length && raw.trim() && start === -1) {
    lines = raw.split(/\n+|(?<=[.!?])\s+/).map(t => ({ text: t.replace(/^[-*\d.\s]+/, ""), keywords: [] }));
  }
  return lines
    .map(l => ({
      text: String((l && l.text) || "").replace(/\s+/g, " ").trim(),
      keywords: (Array.isArray(l && l.keywords) ? l.keywords : [])
        .map(k => String(k).toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim())
        .filter(Boolean).slice(0, 2),
    }))
    .filter(l => l.text.length > 1)
    .slice(0, maxLines);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "*").split(",").map(s => s.trim()).filter(Boolean);
  const self = new URL(request.url).origin;
  const ok = allowed.includes("*") || allowed.includes(origin) || origin === self;
  const h = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (ok) h["Access-Control-Allow-Origin"] = allowed.includes("*") ? "*" : (origin || self);
  return h;
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
