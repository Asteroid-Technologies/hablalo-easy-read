import { describe, expect, it } from "vitest";
import { LEVELS, parseLines, readAiText } from "../src/index.js";
import { ORIGINAL_PARSE_LINES, ORIGINAL_READ_TEXT } from "./fixtures/original-outputs.js";

type ParseCase = keyof typeof ORIGINAL_PARSE_LINES;

const parseEasy = (raw: string) => parseLines(raw, LEVELS.easy.lines);
const parseVery = (raw: string) => parseLines(raw, LEVELS.very.lines);
const rawOf = (name: ParseCase) => ORIGINAL_PARSE_LINES[name].raw;

describe("parseLines parity with the prototype", () => {
  for (const name of Object.keys(ORIGINAL_PARSE_LINES) as ParseCase[]) {
    it(`matches the original output for "${name}" (easy and very)`, () => {
      const { raw, easy, very } = ORIGINAL_PARSE_LINES[name];
      expect(parseEasy(raw)).toEqual(easy);
      expect(parseVery(raw)).toEqual(very);
    });
  }
});

describe("parseLines behaviour", () => {
  it("parses clean JSON", () => {
    expect(parseEasy(rawOf("cleanJson"))).toEqual([
      { text: "No hay escuela el lunes.", keywords: ["escuela", "lunes"] },
      { text: "Están arreglando el edificio.", keywords: ["arreglar"] },
    ]);
  });

  it("extracts JSON surrounded by text", () => {
    expect(parseEasy(rawOf("surroundingText"))).toEqual([
      { text: "El martes hay vacunas.", keywords: ["vacuna"] },
    ]);
  });

  it("extracts JSON inside ```json fences", () => {
    expect(parseEasy(rawOf("jsonFences"))).toEqual([
      { text: "Trae tu libreta.", keywords: ["libreta"] },
    ]);
  });

  it.each(["", "   ", '{"lines":[]}', '{"lines":"nada"}'])("returns [] for %j", (raw) => {
    expect(parseEasy(raw)).toEqual([]);
  });

  it("returns [] for invalid JSON that contains a brace (no plain-text fallback)", () => {
    expect(parseEasy(rawOf("invalidJsonWithBrace"))).toEqual([]);
    expect(parseEasy(rawOf("braceWithoutJson"))).toEqual([]);
  });

  it("repairs a stray bracket before a sentence text instead of dropping every line", () => {
    const raw =
      '{"lines":[{"text":"You can say what you think.","keywords":["think"]},' +
      '{"text":["They listen more if you are older.","keywords":["age"]},' +
      '{"text":"You can go to school.","keywords":["school"]}]}';
    expect(parseEasy(raw)).toEqual([
      { text: "You can say what you think.", keywords: ["think"] },
      { text: "They listen more if you are older.", keywords: ["age"] },
      { text: "You can go to school.", keywords: ["school"] },
    ]);
  });

  it("keeps a valid text array untouched when the JSON already parses", () => {
    expect(parseEasy('{"lines":[{"text":["a b"],"keywords":[]}]}')).toEqual([
      { text: "a b", keywords: [] },
    ]);
  });

  it("keeps up to 2 cleaned backups that are not keywords, and omits the field when empty", () => {
    const raw =
      '{"lines":[{"text":"Tu opinión es importante.","keywords":["opinión"],"backups":["Hablar!","opinión","pensar","decir"]},' +
      '{"text":"Hay clases.","keywords":["clase"],"backups":[]}]}';
    expect(parseEasy(raw)).toEqual([
      { text: "Tu opinión es importante.", keywords: ["opinión"], backups: ["hablar", "pensar"] },
      { text: "Hay clases.", keywords: ["clase"] },
    ]);
  });

  it("splits plain text into sentences without bullets or numbers", () => {
    const lines = parseEasy(rawOf("plainText"));
    expect(lines.map((line) => line.text)).toEqual([
      "La escuela cierra el lunes.",
      "Están arreglando el edificio!",
      "¿Vienes mañana?",
      "Sí.",
    ]);
    expect(lines.every((line) => line.keywords.length === 0)).toBe(true);
  });

  it("cleans dirty keywords, collapses spaces and keeps at most 2 keywords", () => {
    expect(parseEasy(rawOf("dirtyKeywords"))).toEqual([
      { text: "La escuela cierra.", keywords: ["escuela", "lunes"] },
      { text: "Otra frase.", keywords: ["día", "mañana"] },
    ]);
    expect(parseEasy('{"lines":[{"text":"Hola.","keywords":["#vacuna"]}]}')).toEqual([
      { text: "Hola.", keywords: ["vacuna"] },
    ]);
  });

  it("stringifies numeric and null keywords like the prototype", () => {
    expect(parseEasy(rawOf("numericAndNullKeywords"))[0]).toEqual({
      text: "Son las 3 en punto.",
      keywords: ["3", "null"],
    });
  });

  it("turns local icon keywords like svg:calendar into svgcalendar (prototype parity)", () => {
    const raw =
      '{"lines":[{"text":"No hay escuela el lunes.","keywords":["svg:calendar","svg:noschool"]}]}';
    expect(parseEasy(raw)).toEqual([
      { text: "No hay escuela el lunes.", keywords: ["svgcalendar", "svgnoschool"] },
    ]);
  });

  it("keeps accents, ñ, ç and hyphens in keywords", () => {
    const keywords = parseEasy(rawOf("accents")).flatMap((line) => line.keywords);
    expect(keywords).toEqual(["terça-feira", "vacinação", "niño", "pequeño", "açúcar"]);
  });

  it("drops lines whose text has 1 character or less", () => {
    expect(parseEasy(rawOf("shortTexts"))).toEqual([{ text: "Ok", keywords: [] }]);
  });

  it("ignores keywords that are not an array", () => {
    expect(parseEasy(rawOf("nonArrayKeywords"))).toEqual([{ text: "Hola amigos.", keywords: [] }]);
  });

  it("skips items that are not line objects and stringifies non-string texts", () => {
    const raw = '{"lines":[null,5,"str",{"text":0},{"text":["Hola","mundo"]},{"text":"Ok."}]}';
    expect(parseEasy(raw)).toEqual([
      { text: "Hola,mundo", keywords: [] },
      { text: "Ok.", keywords: [] },
    ]);
  });

  it("drops keywords that become empty after cleaning", () => {
    const raw = '{"lines":[{"text":"Hola.","keywords":["!!","  ","","¿?","sol"]}]}';
    expect(parseEasy(raw)).toEqual([{ text: "Hola.", keywords: ["sol"] }]);
  });

  it("returns [] when the braces are in the wrong order", () => {
    expect(parseEasy("} texto {")).toEqual([]);
  });

  it("caps the result at 14 lines for easy and 12 for very", () => {
    const raw = rawOf("twentyLines");
    expect(parseEasy(raw)).toHaveLength(14);
    expect(parseVery(raw)).toHaveLength(12);
  });
});

describe("readAiText", () => {
  const inputs = {
    string: "hola",
    responseString: { response: "texto" },
    responseObject: { response: { lines: [{ text: "Hola.", keywords: [] }] } },
    choices: { choices: [{ message: { content: "desde choices" } }] },
    null: null,
    undefined: undefined,
    unknownShape: { foo: "bar" },
    number: 42,
    emptyChoices: { choices: [] },
    choicesNonString: { choices: [{ message: { content: 5 } }] },
    choicesObjectIndexed: { choices: { 0: { message: { content: "x" } } } },
  } satisfies Record<keyof typeof ORIGINAL_READ_TEXT, unknown>;

  for (const [name, input] of Object.entries(inputs)) {
    it(`matches the prototype for ${name}`, () => {
      expect(readAiText(input)).toBe(ORIGINAL_READ_TEXT[name as keyof typeof inputs]);
    });
  }

  it("serializes a structured response so parseLines can read it", () => {
    const text = readAiText(inputs.responseObject);
    expect(parseEasy(text)).toEqual([{ text: "Hola.", keywords: [] }]);
  });

  it("returns an empty string for unknown shapes", () => {
    expect(readAiText({ foo: "bar" })).toBe("");
    expect(readAiText(null)).toBe("");
  });
});
