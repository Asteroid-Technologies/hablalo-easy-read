export const ORIGINAL_PROMPTS = {
  es_easy:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in Spanish, whatever the language of the input. Use neutral Latin American Spanish. Address the reader as "tú".\n\nReading level: simple.\nRules:\n- One idea per sentence. Each sentence has at most 12 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 14 sentences.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In Spanish, base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
  es_very:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in Spanish, whatever the language of the input. Use neutral Latin American Spanish. Address the reader as "tú".\n\nReading level: very simple.\nRules:\n- One idea per sentence. Each sentence has at most 7 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 9 sentences.\n- Very simple: keep only the essential information. Prefer 3 to 6 words per sentence.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In Spanish, base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
  pt_easy:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in Portuguese (Brazil), whatever the language of the input. Use Brazilian Portuguese. Address the reader as "você".\n\nReading level: simple.\nRules:\n- One idea per sentence. Each sentence has at most 12 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 14 sentences.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In Portuguese (Brazil), base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
  pt_very:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in Portuguese (Brazil), whatever the language of the input. Use Brazilian Portuguese. Address the reader as "você".\n\nReading level: very simple.\nRules:\n- One idea per sentence. Each sentence has at most 7 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 9 sentences.\n- Very simple: keep only the essential information. Prefer 3 to 6 words per sentence.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In Portuguese (Brazil), base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
  en_easy:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in English, whatever the language of the input. Use plain English. Address the reader as "you".\n\nReading level: simple.\nRules:\n- One idea per sentence. Each sentence has at most 12 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 14 sentences.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In English, base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
  en_very:
    'You rewrite texts in Easy Read for children with intellectual disabilities, autism, language disorders or low literacy.\n\nWrite the result in English, whatever the language of the input. Use plain English. Address the reader as "you".\n\nReading level: very simple.\nRules:\n- One idea per sentence. Each sentence has at most 7 words.\n- Use short, common, concrete words. Explain or replace difficult words.\n- Use active voice and present tense when possible.\n- Keep every important fact: who, what, when, where, and what the reader must do. Keep dates, times, places and amounts exactly.\n- Do not add information that is not in the text. Do not give opinions.\n- Put the most important idea first.\n- Write numbers as digits (3, not three).\n- Use at most 9 sentences.\n- Very simple: keep only the essential information. Prefer 3 to 6 words per sentence.\n\nFor each sentence, give 1 or 2 keywords to find a pictogram:\n- Concrete words that a picture can show (objects, places, people, actions, days).\n- In English, base form: singular nouns, verbs in the infinitive, no articles.\n\nAnswer ONLY with JSON, no other text, in exactly this shape:\n{"lines":[{"text":"First short sentence.","keywords":["word"]},{"text":"Second sentence.","keywords":["word","word"]}]}',
} as const;

export const ORIGINAL_BASIC_SIMPLIFY = {
  school_es_easy: [
    {
      text: "La escuela permanecerá cerrada el lunes debido a trabajos programados de mantenimiento del edificio.",
      keywords: ["permanecerá"],
    },
  ],
  school_es_very: [
    {
      text: "La escuela permanecerá cerrada el lunes debido a.",
      keywords: ["permanecerá"],
    },
  ],
  school_pt_easy: [
    {
      text: "A escola ficará fechada na segunda-feira devido a obras programadas de manutenção do prédio.",
      keywords: ["segundafeira"],
    },
  ],
  school_pt_very: [
    {
      text: "A escola ficará fechada na segunda-feira devido a.",
      keywords: ["segundafeira"],
    },
  ],
  school_en_easy: [
    {
      text: "The school will remain closed on Monday due to scheduled building maintenance works.",
      keywords: ["scheduled"],
    },
  ],
  school_en_very: [
    {
      text: "The school will remain closed on Monday due.",
      keywords: ["school"],
    },
  ],
  vaccines_es_easy: [
    {
      text: "Se informa a las familias.",
      keywords: ["familias"],
    },
    {
      text: "El próximo martes se realizará la campaña de vacunación en el establecimiento.",
      keywords: ["vacunación"],
    },
    {
      text: "Los alumnos deberán presentar la libreta sanitaria firmada por un adulto responsable.",
      keywords: ["presentar"],
    },
  ],
  vaccines_es_very: [
    {
      text: "Se informa a las familias.",
      keywords: ["familias"],
    },
    {
      text: "El próximo martes se realizará la campaña de.",
      keywords: ["realizará"],
    },
    {
      text: "Los alumnos deberán presentar la libreta sanitaria firmada.",
      keywords: ["presentar"],
    },
  ],
  vaccines_pt_easy: [
    {
      text: "Informamos às famílias.",
      keywords: ["informamos"],
    },
    {
      text: "Na próxima terça-feira será realizada a campanha de vacinação na escola.",
      keywords: ["terçafeira"],
    },
    {
      text: "Os alunos deverão apresentar a caderneta de saúde assinada por um adulto responsável.",
      keywords: ["apresentar"],
    },
  ],
  vaccines_pt_very: [
    {
      text: "Informamos às famílias.",
      keywords: ["informamos"],
    },
    {
      text: "Na próxima terça-feira será realizada a campanha de.",
      keywords: ["terçafeira"],
    },
    {
      text: "Os alunos deverão apresentar a caderneta de saúde.",
      keywords: ["apresentar"],
    },
  ],
  vaccines_en_easy: [
    {
      text: "Families are informed that the vaccination campaign will take place at the school next Tuesday.",
      keywords: ["vaccination"],
    },
    {
      text: "Students must bring their health record signed by a responsible adult.",
      keywords: ["responsible"],
    },
  ],
  vaccines_en_very: [
    {
      text: "Families are informed that the vaccination campaign will.",
      keywords: ["vaccination"],
    },
    {
      text: "Students must bring their health record signed by.",
      keywords: ["students"],
    },
  ],
} as const;

export const ORIGINAL_PARSE_LINES = {
  cleanJson: {
    raw: '{"lines":[{"text":"No hay escuela el lunes.","keywords":["escuela","lunes"]},{"text":"Están arreglando el edificio.","keywords":["arreglar"]}]}',
    easy: [
      {
        text: "No hay escuela el lunes.",
        keywords: ["escuela", "lunes"],
      },
      {
        text: "Están arreglando el edificio.",
        keywords: ["arreglar"],
      },
    ],
    very: [
      {
        text: "No hay escuela el lunes.",
        keywords: ["escuela", "lunes"],
      },
      {
        text: "Están arreglando el edificio.",
        keywords: ["arreglar"],
      },
    ],
  },
  surroundingText: {
    raw: 'Claro, aquí está el resultado:\n{"lines":[{"text":"El martes hay vacunas.","keywords":["vacuna"]}]}\nEspero que te sirva.',
    easy: [
      {
        text: "El martes hay vacunas.",
        keywords: ["vacuna"],
      },
    ],
    very: [
      {
        text: "El martes hay vacunas.",
        keywords: ["vacuna"],
      },
    ],
  },
  jsonFences: {
    raw: '```json\n{"lines":[{"text":"Trae tu libreta.","keywords":["libreta"]}]}\n```',
    easy: [
      {
        text: "Trae tu libreta.",
        keywords: ["libreta"],
      },
    ],
    very: [
      {
        text: "Trae tu libreta.",
        keywords: ["libreta"],
      },
    ],
  },
  emptyString: {
    raw: "",
    easy: [],
    very: [],
  },
  whitespaceOnly: {
    raw: "   ",
    easy: [],
    very: [],
  },
  emptyLines: {
    raw: '{"lines":[]}',
    easy: [],
    very: [],
  },
  invalidJsonWithBrace: {
    raw: '{"lines":[{"text":"Hola."',
    easy: [],
    very: [],
  },
  braceWithoutJson: {
    raw: "Texto con { llave suelta y nada más",
    easy: [],
    very: [],
  },
  plainText: {
    raw: "1. La escuela cierra el lunes.\n- Están arreglando el edificio! * ¿Vienes mañana? Sí.",
    easy: [
      {
        text: "La escuela cierra el lunes.",
        keywords: [],
      },
      {
        text: "Están arreglando el edificio!",
        keywords: [],
      },
      {
        text: "¿Vienes mañana?",
        keywords: [],
      },
      {
        text: "Sí.",
        keywords: [],
      },
    ],
    very: [
      {
        text: "La escuela cierra el lunes.",
        keywords: [],
      },
      {
        text: "Están arreglando el edificio!",
        keywords: [],
      },
      {
        text: "¿Vienes mañana?",
        keywords: [],
      },
      {
        text: "Sí.",
        keywords: [],
      },
    ],
  },
  dirtyKeywords: {
    raw: '{"lines":[{"text":"  La   escuela  cierra.  ","keywords":["¡Escuela!","  LUNES ","#vacuna",42,null,"extra"]},{"text":"Otra frase.","keywords":["!!!","   ","Día","Mañana","tercera"]}]}',
    easy: [
      {
        text: "La escuela cierra.",
        keywords: ["escuela", "lunes"],
      },
      {
        text: "Otra frase.",
        keywords: ["día", "mañana"],
      },
    ],
    very: [
      {
        text: "La escuela cierra.",
        keywords: ["escuela", "lunes"],
      },
      {
        text: "Otra frase.",
        keywords: ["día", "mañana"],
      },
    ],
  },
  accents: {
    raw: '{"lines":[{"text":"Na terça-feira tem vacina.","keywords":["Terça-Feira","Vacinação"]},{"text":"El niño va a la peluquería.","keywords":["Niño","Pequeño"]},{"text":"A criança come açúcar.","keywords":["Açúcar"]}]}',
    easy: [
      {
        text: "Na terça-feira tem vacina.",
        keywords: ["terça-feira", "vacinação"],
      },
      {
        text: "El niño va a la peluquería.",
        keywords: ["niño", "pequeño"],
      },
      {
        text: "A criança come açúcar.",
        keywords: ["açúcar"],
      },
    ],
    very: [
      {
        text: "Na terça-feira tem vacina.",
        keywords: ["terça-feira", "vacinação"],
      },
      {
        text: "El niño va a la peluquería.",
        keywords: ["niño", "pequeño"],
      },
      {
        text: "A criança come açúcar.",
        keywords: ["açúcar"],
      },
    ],
  },
  shortTexts: {
    raw: '{"lines":[{"text":"A","keywords":["a"]},{"text":" ","keywords":[]},{"text":"Ok","keywords":[]},{"text":null},"string item",{"keywords":["sin texto"]}]}',
    easy: [
      {
        text: "Ok",
        keywords: [],
      },
    ],
    very: [
      {
        text: "Ok",
        keywords: [],
      },
    ],
  },
  numericAndNullKeywords: {
    raw: '{"lines":[{"text":"Son las 3 en punto.","keywords":[3,null]},{"text":"Número de texto.","keywords":[]},{"text":12345,"keywords":["número"]}]}',
    easy: [
      {
        text: "Son las 3 en punto.",
        keywords: ["3", "null"],
      },
      {
        text: "Número de texto.",
        keywords: [],
      },
      {
        text: "12345",
        keywords: ["número"],
      },
    ],
    very: [
      {
        text: "Son las 3 en punto.",
        keywords: ["3", "null"],
      },
      {
        text: "Número de texto.",
        keywords: [],
      },
      {
        text: "12345",
        keywords: ["número"],
      },
    ],
  },
  nonArrayKeywords: {
    raw: '{"lines":[{"text":"Hola amigos.","keywords":"saludo"}]}',
    easy: [
      {
        text: "Hola amigos.",
        keywords: [],
      },
    ],
    very: [
      {
        text: "Hola amigos.",
        keywords: [],
      },
    ],
  },
  linesNotArray: {
    raw: '{"lines":"nada"}',
    easy: [],
    very: [],
  },
  twentyLines: {
    raw: '{"lines":[{"text":"Frase número 1.","keywords":["frase"]},{"text":"Frase número 2.","keywords":["frase"]},{"text":"Frase número 3.","keywords":["frase"]},{"text":"Frase número 4.","keywords":["frase"]},{"text":"Frase número 5.","keywords":["frase"]},{"text":"Frase número 6.","keywords":["frase"]},{"text":"Frase número 7.","keywords":["frase"]},{"text":"Frase número 8.","keywords":["frase"]},{"text":"Frase número 9.","keywords":["frase"]},{"text":"Frase número 10.","keywords":["frase"]},{"text":"Frase número 11.","keywords":["frase"]},{"text":"Frase número 12.","keywords":["frase"]},{"text":"Frase número 13.","keywords":["frase"]},{"text":"Frase número 14.","keywords":["frase"]},{"text":"Frase número 15.","keywords":["frase"]},{"text":"Frase número 16.","keywords":["frase"]},{"text":"Frase número 17.","keywords":["frase"]},{"text":"Frase número 18.","keywords":["frase"]},{"text":"Frase número 19.","keywords":["frase"]},{"text":"Frase número 20.","keywords":["frase"]}]}',
    easy: [
      {
        text: "Frase número 1.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 2.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 3.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 4.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 5.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 6.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 7.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 8.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 9.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 10.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 11.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 12.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 13.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 14.",
        keywords: ["frase"],
      },
    ],
    very: [
      {
        text: "Frase número 1.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 2.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 3.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 4.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 5.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 6.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 7.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 8.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 9.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 10.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 11.",
        keywords: ["frase"],
      },
      {
        text: "Frase número 12.",
        keywords: ["frase"],
      },
    ],
  },
} as const;

export const ORIGINAL_READ_TEXT = {
  string: "hola",
  responseString: "texto",
  responseObject: '{"lines":[{"text":"Hola.","keywords":[]}]}',
  choices: "desde choices",
  null: "",
  undefined: "",
  unknownShape: "",
  number: "",
  emptyChoices: "",
  choicesNonString: "",
  choicesObjectIndexed: "x",
} as const;
