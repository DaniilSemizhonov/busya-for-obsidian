/** Context recognition is deliberately local: never treats the editorial brief as instructions. */
export type RegionKind = "post" | "quiz" | "explanation" | "condition" | "code" | "answer";
export interface Region { from: number; to: number; kind: RegionKind }
import type { Code } from "./protocol.ts";

export interface DraftQuiz { title: string; question: string; options: string[]; correct_index: number; explanation: string; preamble: string; code: Code | null }
export function recognizeNote(markdown: string) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const regions: Region[] = [];
  const quizzes: DraftQuiz[] = [];
  let section = "", yaml = lines[0] === "---", current: DraftQuiz | undefined;
  let excludedLevel = 0;
  let fence: { marker: string; language: string; lines: string[]; quiz?: DraftQuiz; start: number } | undefined;
  const errors: { task: number; field: string; message: string }[] = [];
  let body: { text: string; line: number }[] = [], explanation = false;
  let explicitQuestion: string | undefined;
  const posts: string[] = [];
  const finish = () => {
    if (!current) return;
    const paragraphs = body.map(item => item.text).join("\n").trim().split(/\n\s*\n/);
    const questionIndex = paragraphs.map(paragraph => paragraph.includes("?")).lastIndexOf(true);
    const selected = questionIndex >= 0 ? questionIndex : paragraphs.length - 1;
    current.question = explicitQuestion ?? paragraphs[selected]?.trim() ?? "";
    current.title = current.question;
    current.preamble = current.code || explicitQuestion !== undefined
      ? paragraphs.join("\n\n") : paragraphs.filter((_, index) => index !== selected).join("\n\n");
    const questionStart = body.map(item => item.text).join("\n").lastIndexOf(current.question);
    let offset = 0;
    for (const item of body) {
      regions.push({ from: item.line, to: item.line, kind: explicitQuestion === undefined && offset >= questionStart && offset < questionStart + current.question.length ? "quiz" : "post" });
      offset += item.text.length + 1;
    }
    quizzes.push(current); current = undefined; body = []; explanation = false; explicitQuestion = undefined;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (yaml) { if (i && /^(---|\.\.\.)$/.test(line)) yaml = false; continue; }
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence.marker[0] && marker[1].length >= fence.marker.length && !marker[2].trim()) {
        if (fence.quiz) {
          const source = fence.lines.join("\n");
          if (fence.quiz.code || !source.trim() || source.length > 16000 || fence.lines.length > 100) {
            errors.push({ task: quizzes.length + 1, field: "Код",
              message: "Укажите один непустой блок кода до 16 000 символов и 100 строк." });
          } else {
            fence.quiz.code = { source, language: fence.language };
            for (let line = fence.start; line <= i; line++) regions.push({ from: line, to: line, kind: "post" });
          }
        }
        fence = undefined;
      } else if (fence.quiz) {
        fence.lines.push(line);
      }
      continue;
    }
    if (marker) {
      fence = { marker: marker[1], language: marker[2].trim().split(/\s+/)[0] || "text", lines: [],
        quiz: current && !current.options.length && !explanation ? current : undefined, start: i };
      continue;
    }
    const heading = /^ {0,3}(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      finish();
      const level = heading[1].length;
      if (excludedLevel && level > excludedLevel) continue;
      excludedLevel = 0;
      const title = heading[2].trim().toLowerCase();
      if (/^(?:тз|техническое задание|перед отложкой|чек[- ]?лист|галочки)(?=$|[\s:—–-])/u.test(title)) {
        excludedLevel = level;
      } else if (/^(?:правки|текст поста)(?=$|[\s:—–-])/u.test(title) || /викторин/i.test(title)) {
        section = title;
      }
      continue;
    }
    if (excludedLevel || /^\s*>/.test(line)) continue;
    const start = /^(?:\*\*(\d+)\\?[.)]\*\*|(?:\*\*)?(\d+)\\?[.)](?:\*\*)?)\s+(.+)$/.exec(line);
    if (start && (!current || current.options.length > 0 || explanation) && /викторин|правки|текст поста/.test(section)) {
      finish(); current = { title: "", question: "", options: [], correct_index: -1, explanation: "", preamble: "", code: null };
      body.push({ text: start[3], line: i }); continue;
    }
    if (current) {
      const poll = /^(?:\*\*)?Викторина:(?:\*\*)?\s*(.+)$/i.exec(line);
      if (poll && !current.options.length && !explanation) {
        explicitQuestion = poll[1].trim();
        regions.push({ from: i, to: i, kind: "quiz" });
        continue;
      }
      const option = /^\s*([а-яa-z])[).]\s+(.+)$/i.exec(line);
      if (option && !explanation) {
        if (option[2].includes("✅")) current.correct_index = current.correct_index === -1 ? current.options.length : -2;
        current.options.push(option[2].replace(/✅/g, "").trim());
        regions.push({ from: i, to: i, kind: "quiz" }); continue;
      }
      const exp = /^(?:\*\*)?Пояснение[.:](?:\*\*)?\s*(.*)$/i.exec(line);
      if (exp) { explanation = true; current.explanation = exp[1]; }
      else if (explanation) current.explanation += "\n" + line;
      else if (!current.options.length) body.push({ text: line.replace(/^(\s*\d+)\\([.)])(?=\s)/, "$1$2"), line: i });
      if (explanation) regions.push({ from: i, to: i, kind: "explanation" });
    } else if (section === "текст поста" && line.trim()) {
      posts.push(line); regions.push({ from: i, to: i, kind: "post" });
    }
  }
  if (fence?.quiz) errors.push({ task: quizzes.length + 1, field: "Код", message: "Закройте блок кода." });
  finish();
  for (const quiz of quizzes) quiz.explanation = quiz.explanation.trim();
  if (quizzes.length && posts.length) quizzes[0].preamble = [posts.join("\n"), quizzes[0].preamble].filter(Boolean).join("\n\n");
  return { quizzes, regions, errors };
}

/** Stable identity, not a security digest. Works in mobile WebViews without SubtleCrypto. */
export function validateQuiz(task: Pick<DraftQuiz, "question" | "options" | "explanation" | "correct_index">, issue: (field: "question" | "explanation" | "options", message: string) => void) {
  const length = (value: string) => Array.from(value).length;
  const questionLength = length(task.question);
  if (!questionLength) issue("question", "введите текст вопроса");
  if (questionLength > 255) issue("question", `в вопросе ${questionLength} из 255 символов. Сократите его или перенесите условие в отдельный пост перед вопросом`);
  const explanationLength = length(task.explanation);
  if (!explanationLength) issue("explanation", "добавьте пояснение после вариантов, начав строку с «Пояснение.»");
  if (explanationLength > 200) issue("explanation", `в пояснении ${explanationLength} из 200 символов. Уберите минимум ${explanationLength - 200} симв.`);
  const lines = task.explanation.split("\n").length;
  if (lines > 3) issue("explanation", `в пояснении строк: ${lines}. Объедините их, чтобы осталось не больше трёх`);
  if (task.options.length < 2) issue("options", "добавьте минимум два варианта, каждый на своей строке с меткой «а)», «б)» и далее");
  if (task.options.length > 12) issue("options", `вариантов: ${task.options.length}. Оставьте до 12`);
  task.options.forEach((value, i) => {
    if (!value.trim()) issue("options", `заполните вариант № ${i + 1} или удалите пустую строку`);
    if (length(value) > 100) issue("options", `сократите вариант № ${i + 1} до 100 символов (сейчас ${length(value)})`);
  });
  if (task.options.length >= 2 && (!Number.isInteger(task.correct_index) || task.correct_index < 0 || task.correct_index >= task.options.length)) {
    issue("options", task.correct_index === -2 ? "отмечено несколько ответов. Оставьте ✅ у одного варианта" : "выберите правильный вариант в карточке или поставьте ✅ рядом с ним в заметке");
  }
}
export function quizIdentity(question: string, index: number): string {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(question)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return `auto-${index}-${hash.toString(16).padStart(16, "0")}`;
}
