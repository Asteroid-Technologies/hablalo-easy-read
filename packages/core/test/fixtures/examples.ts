import type { Lang } from "../../src/index.js";

type ManualLine = readonly [text: string, keywords: readonly string[]];

export interface ManualExample {
  readonly label: string;
  readonly text: string;
  readonly easy: readonly ManualLine[];
  readonly very: readonly ManualLine[];
}

export const MANUAL_EXAMPLES = {
  es: [
    {
      label: "Aviso de la escuela",
      text: "La escuela permanecerá cerrada el lunes debido a trabajos programados de mantenimiento del edificio.",
      easy: [
        ["No hay escuela el lunes.", ["svg:calendar", "svg:noschool"]],
        ["Están arreglando el edificio.", ["svg:wrench"]],
      ],
      very: [
        ["Lunes: no hay escuela.", ["svg:calendar", "svg:noschool"]],
        ["Arreglan la escuela.", ["svg:wrench"]],
      ],
    },
    {
      label: "Derechos del niño",
      text: "La Convención sobre los Derechos del Niño establece que todos los niños, niñas y adolescentes tienen derecho a la educación, a la salud, al juego y a ser escuchados en los asuntos que los afectan, sin discriminación de ningún tipo.",
      easy: [
        ["Todos los chicos y chicas tienen derechos.", ["niño"]],
        ["Tienes derecho a ir a la escuela.", ["escuela"]],
        ["Tienes derecho a que cuiden tu salud.", ["médico"]],
        ["Tienes derecho a jugar.", ["jugar"]],
        ["Tienes derecho a decir lo que piensas.", ["hablar"]],
        ["Tus derechos son iguales a los de todos.", ["igual"]],
      ],
      very: [
        ["Tienes derechos.", ["niño"]],
        ["Ir a la escuela.", ["escuela"]],
        ["Estar sano.", ["médico"]],
        ["Jugar.", ["jugar"]],
        ["Hablar.", ["hablar"]],
      ],
    },
    {
      label: "Aviso de vacunas",
      text: "Se informa a las familias que el próximo martes se realizará la campaña de vacunación en el establecimiento. Los alumnos deberán presentar la libreta sanitaria firmada por un adulto responsable.",
      easy: [
        ["El martes hay vacunas en la escuela.", ["martes", "vacuna"]],
        ["Trae tu libreta de salud.", ["libreta"]],
        ["Un adulto de tu familia tiene que firmarla.", ["firmar"]],
        ["Las vacunas te cuidan de enfermedades.", ["salud"]],
      ],
      very: [
        ["Martes: vacunas.", ["martes", "vacuna"]],
        ["Trae tu libreta.", ["libreta"]],
        ["Un adulto la firma.", ["firmar"]],
      ],
    },
  ],
  pt: [
    {
      label: "Aviso da escola",
      text: "A escola ficará fechada na segunda-feira devido a obras programadas de manutenção do prédio.",
      easy: [
        ["Não tem escola na segunda.", ["svg:calendar", "svg:noschool"]],
        ["Estão consertando o prédio.", ["svg:wrench"]],
      ],
      very: [
        ["Segunda: sem escola.", ["svg:calendar", "svg:noschool"]],
        ["Consertam a escola.", ["svg:wrench"]],
      ],
    },
    {
      label: "Direitos da criança",
      text: "A Convenção sobre os Direitos da Criança estabelece que todas as crianças e adolescentes têm direito à educação, à saúde, ao brincar e a serem ouvidos nos assuntos que os afetam, sem discriminação de nenhum tipo.",
      easy: [
        ["Todas as crianças têm direitos.", ["criança"]],
        ["Você tem direito de ir à escola.", ["escola"]],
        ["Você tem direito à saúde.", ["médico"]],
        ["Você tem direito de brincar.", ["brincar"]],
        ["Você tem direito de dizer o que pensa.", ["falar"]],
        ["Seus direitos são iguais aos de todos.", ["igual"]],
      ],
      very: [
        ["Você tem direitos.", ["criança"]],
        ["Ir à escola.", ["escola"]],
        ["Ter saúde.", ["médico"]],
        ["Brincar.", ["brincar"]],
        ["Falar.", ["falar"]],
      ],
    },
    {
      label: "Aviso de vacinas",
      text: "Informamos às famílias que na próxima terça-feira será realizada a campanha de vacinação na escola. Os alunos deverão apresentar a caderneta de saúde assinada por um adulto responsável.",
      easy: [
        ["Na terça tem vacina na escola.", ["terça-feira", "vacina"]],
        ["Traga sua caderneta de saúde.", ["caderno"]],
        ["Um adulto da família precisa assinar.", ["assinar"]],
        ["As vacinas protegem você de doenças.", ["saúde"]],
      ],
      very: [
        ["Terça: vacinas.", ["terça-feira", "vacina"]],
        ["Traga a caderneta.", ["caderno"]],
        ["Um adulto assina.", ["assinar"]],
      ],
    },
  ],
  en: [
    {
      label: "School notice",
      text: "The school will remain closed on Monday due to scheduled building maintenance works.",
      easy: [
        ["No school on Monday.", ["svg:calendar", "svg:noschool"]],
        ["They are fixing the building.", ["svg:wrench"]],
      ],
      very: [
        ["Monday: no school.", ["svg:calendar", "svg:noschool"]],
        ["Fixing the school.", ["svg:wrench"]],
      ],
    },
    {
      label: "Children's rights",
      text: "The Convention on the Rights of the Child establishes that all children and adolescents have the right to education, health, play and to be heard in matters affecting them, without discrimination of any kind.",
      easy: [
        ["All children have rights.", ["child"]],
        ["You have the right to go to school.", ["school"]],
        ["You have the right to be healthy.", ["doctor"]],
        ["You have the right to play.", ["play"]],
        ["You have the right to say what you think.", ["speak"]],
        ["Your rights are the same as everyone's.", ["equal"]],
      ],
      very: [
        ["You have rights.", ["child"]],
        ["Go to school.", ["school"]],
        ["Be healthy.", ["doctor"]],
        ["Play.", ["play"]],
        ["Speak.", ["speak"]],
      ],
    },
    {
      label: "Vaccine notice",
      text: "Families are informed that the vaccination campaign will take place at the school next Tuesday. Students must bring their health record signed by a responsible adult.",
      easy: [
        ["On Tuesday there are vaccines at school.", ["Tuesday", "vaccine"]],
        ["Bring your health booklet.", ["notebook"]],
        ["An adult in your family must sign it.", ["sign"]],
        ["Vaccines protect you from illness.", ["health"]],
      ],
      very: [
        ["Tuesday: vaccines.", ["Tuesday", "vaccine"]],
        ["Bring your booklet.", ["notebook"]],
        ["An adult signs it.", ["sign"]],
      ],
    },
  ],
} as const satisfies Record<Lang, readonly ManualExample[]>;

export const EXAMPLE_INDEX = { school: 0, rights: 1, vaccines: 2 } as const;

export type ManualExampleName = keyof typeof EXAMPLE_INDEX;

function textsAt(index: (typeof EXAMPLE_INDEX)[ManualExampleName]): Record<Lang, string> {
  return {
    es: MANUAL_EXAMPLES.es[index].text,
    pt: MANUAL_EXAMPLES.pt[index].text,
    en: MANUAL_EXAMPLES.en[index].text,
  };
}

export const EXAMPLE_TEXTS = {
  school: textsAt(EXAMPLE_INDEX.school),
  vaccines: textsAt(EXAMPLE_INDEX.vaccines),
} as const;

export type ExampleName = keyof typeof EXAMPLE_TEXTS;

export const LANG_CODES = ["es", "pt", "en"] as const satisfies readonly Lang[];
export const LEVEL_CODES = ["easy", "very"] as const;
