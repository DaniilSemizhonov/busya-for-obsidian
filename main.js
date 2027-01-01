"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => TelegramPublisher
});

var import_obsidian4 = require("obsidian");

// src/api.ts
var import_obsidian = require("obsidian");

// src/protocol.ts
var themeNames = {
  sand: "\u041F\u0435\u0441\u043E\u0447\u043D\u0430\u044F",
  dark: "\u0422\u0451\u043C\u043D\u0430\u044F",
  light: "\u0421\u0432\u0435\u0442\u043B\u0430\u044F",
  coral: "\u041A\u043E\u0440\u0430\u043B\u043B\u043E\u0432\u0430\u044F",
  "minus-error": "\u0420\u043E\u0437\u043E\u0432\u043E-\u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u0430\u044F",
  "shkolkovo-gradient": "Школково — градиент",
  "shkolkovo-stripes": "Школково — полосы"
};
function backendUrl(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043F\u043E\u043B\u043D\u044B\u0439 \u0430\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430, \u0432\u043A\u043B\u044E\u0447\u0430\u044F https://.");
  }
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("\u0414\u043B\u044F \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 HTTPS \u0438\u043B\u0438 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 SSH-\u0442\u0443\u043D\u043D\u0435\u043B\u044C.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("\u0410\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u0431\u0435\u0437 \u0443\u0447\u0451\u0442\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445, \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u043E\u0432 \u0438 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442\u0430.");
  }
  return url.href.replace(/\/+$/, "");
}
function connectionUrl(desktop, mobile, isMobile) {
  const base = backendUrl(isMobile && mobile.trim() ? mobile : desktop);
  if (isMobile && ["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname)) {
    throw new Error("\u041D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435 localhost \u0432\u0435\u0434\u0451\u0442 \u043D\u0430 \u0441\u0430\u043C \u0442\u0435\u043B\u0435\u0444\u043E\u043D. \u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0439 HTTPS-\u0430\u0434\u0440\u0435\u0441 \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0435 \xAB\u0421\u0435\u0440\u0432\u0435\u0440 \u0434\u043B\u044F \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430\xBB.");
  }
  return base;
}
function attachmentKeys(link) {
  const path = link.replace(/\\/g, "/");
  if (!path || /^([a-z][a-z\d+.-]*:|\/)|[?#]/i.test(path)) return [];
  try {
    const decoded = decodeURIComponent(path);
    return [.../* @__PURE__ */ new Set([path, decoded])];
  } catch {
    return [path];
  }
}
function multipartImage(data, extension) {
  if (!/^(png|jpe?g|webp)$/i.test(extension)) throw new Error("\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044E\u0442\u0441\u044F PNG, JPEG \u0438 WebP.");
  const boundary = "obsidian-" + Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const encoder = new TextEncoder();
  const header = encoder.encode(
    `--${boundary}\r
Content-Disposition: form-data; name="image"; filename="image.${extension}"\r
Content-Type: application/octet-stream\r
\r
`
  );
  const tail = encoder.encode(`\r
--${boundary}--\r
`);
  const body = new Uint8Array(header.length + data.byteLength + tail.length);
  body.set(header);
  body.set(new Uint8Array(data), header.length);
  body.set(tail, header.length + data.byteLength);
  return { body: body.buffer, contentType: `multipart/form-data; boundary=${boundary}` };
}
function localFields(zone, instant = new Date(Date.now() + 30 * 6e4)) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(instant);
  const field = (name) => parts.find((part) => part.type === name)?.value;
  return { date: `${field("year")}-${field("month")}-${field("day")}`, start: `${field("hour")}:${field("minute")}` };
}
function formatTime(value, zone) {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: zone,
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));
}
function issueText(issue) {
  return [issue.task ? `\u0417\u0430\u0434\u0430\u043D\u0438\u0435 \u2116${issue.task}` : "", issue.field, issue.message].filter(Boolean).join(" \xB7 ");
}
function errorText(error) {
  return error instanceof Error ? error.message : "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441.";
}
function channelName(channel) {
  return `${channel.title} (${channel.username ? "@" + channel.username + ", " : ""}${channel.id})`;
}
function channelFor(channels, choice) {
  if (typeof choice !== "string" && typeof choice !== "number") return;
  const key = String(choice).trim().toLowerCase();
  const exact = channels.filter((channel) => channel.title.trim().toLowerCase() === key);
  return channels.find((channel) => String(channel.id) === key || channel.username !== null && "@" + channel.username.toLowerCase() === key) ?? (exact.length === 1 ? exact[0] : void 0);
}
var states = {
  draft: "\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A",
  queued: "\u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438",
  pending: "\u041E\u0436\u0438\u0434\u0430\u0435\u0442",
  ready: "\u0413\u043E\u0442\u043E\u0432\u043E \u043A \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0435",
  processing: "\u041E\u0431\u0440\u0430\u0431\u0430\u0442\u044B\u0432\u0430\u0435\u0442\u0441\u044F",
  rendering: "\u0413\u043E\u0442\u043E\u0432\u0438\u0442\u0441\u044F \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435",
  scheduling: "\u041E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F",
  verifying: "\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u0435\u0442\u0441\u044F \u0432 Telegram",
  scheduled: "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E \u0432 \u043E\u0442\u043B\u043E\u0436\u043A\u0435",
  removed: "\u0423\u0434\u0430\u043B\u0435\u043D\u043E \u0438\u0437 \u043E\u0442\u043B\u043E\u0436\u043A\u0438",
  published: "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043E",
  partial: "\u0427\u0430\u0441\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u0432 \u0434\u0440\u0443\u0433\u043E\u043C \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0438",
  blocked: "\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E",
  uncertain: "\u0422\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u0441\u0432\u0435\u0440\u043A\u0430",
  retryable_error: "\u041E\u0436\u0438\u0434\u0430\u0435\u0442 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E\u0439 \u043F\u043E\u043F\u044B\u0442\u043A\u0438"
};
function kindName(kind) {
  return kind === "photo" ? "\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435" : kind === "poll" ? "\u0412\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0430" : kind === "rich" ? "Rich Message" : kind === "text" ? "\u041F\u043E\u0441\u0442" : "\u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435";
}

// src/api.ts
var PublisherApi = class {
  constructor(base, token) {
    this.token = token;
    this.base = backendUrl(base);
    if (!token.trim()) throw new Error("\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u0442\u043E\u043A\u0435\u043D API \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 Telegram Publisher.");
  }
  token;
  base;
  async send(path, options = {}) {
    let response;
    try {
      response = await (0, import_obsidian.requestUrl)({
        ...options,
        url: this.base + "/api/v1" + path,
        throw: false,
        headers: { Authorization: "Bearer " + this.token }
      });
    } catch {
      throw new Error("\u0421\u0435\u0440\u0432\u0435\u0440 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438\u043D\u0442\u0435\u0440\u043D\u0435\u0442 \u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0441\u0442\u044C \u0443\u043A\u0430\u0437\u0430\u043D\u043D\u043E\u0433\u043E \u0430\u0434\u0440\u0435\u0441\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 \u0441 \u044D\u0442\u043E\u0433\u043E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430.");
    }
    if (response.status >= 200 && response.status < 300) return response;
    let detail;
    try {
      detail = response.json?.detail;
    } catch {
    }
    if (Array.isArray(detail) && detail.every((issue) => issue && typeof issue.message === "string")) {
      throw new Error(detail.map((issue) => issueText(issue)).join("\n"));
    }
    if (typeof detail === "string") throw new Error(detail);
    throw new Error(response.status === 401 ? "\u0421\u0435\u0440\u0432\u0435\u0440 \u043E\u0442\u043A\u043B\u043E\u043D\u0438\u043B \u0442\u043E\u043A\u0435\u043D API." : `\u0421\u0435\u0440\u0432\u0435\u0440 \u043E\u0442\u0432\u0435\u0442\u0438\u043B HTTP ${response.status}.`);
  }
  async json(path, body) {
    const response = await this.send(path, body === void 0 ? {} : {
      method: "POST",
      contentType: "application/json",
      body: JSON.stringify(body)
    });
    try {
      return response.json;
    } catch {
      throw new Error("\u0421\u0435\u0440\u0432\u0435\u0440 \u0432\u0435\u0440\u043D\u0443\u043B \u043E\u0442\u0432\u0435\u0442 \u0432 \u043D\u0435\u043E\u0436\u0438\u0434\u0430\u043D\u043D\u043E\u043C \u0444\u043E\u0440\u043C\u0430\u0442\u0435.");
    }
  }
  channels() {
    return this.json("/channels");
  }
  status() {
    return this.json("/telegram/status");
  }
  startTelegramLogin() {
    return this.json("/telegram/login", {});
  }
  telegramLoginStatus(id) {
    return this.json(`/telegram/login/${encodeURIComponent(id)}`);
  }
  telegramLoginPassword(id, password) {
    return this.json(`/telegram/login/${encodeURIComponent(id)}/password`, {password});
  }
  async cancelTelegramLogin(id) {
    await this.send(`/telegram/login/${encodeURIComponent(id)}`, {method: "DELETE"});
  }
  parse(markdown, attachments, minusError = false) {
    return this.json("/notes/parse", { markdown, attachments, ...minusError ? { minus_error: true } : {} });
  }
  preview(batch, images) {
    return this.json(`/batches/preview?preview_images=${images}`, batch);
  }
  create(batch) {
    return this.json("/batches?enqueue_now=true", batch);
  }
  schedule(id) {
    return this.json(`/batches/${encodeURIComponent(id)}/schedule`, {});
  }
  cancelDraft(id) {
    return this.json(`/batches/${encodeURIComponent(id)}/cancel`, {});
  }
  rescheduleDraft(id, timing) {
    return this.json(`/batches/${encodeURIComponent(id)}/reschedule`, timing);
  }
  batch(id) {
    return this.json(`/batches/${encodeURIComponent(id)}`);
  }
  messages(id) {
    return this.json(`/batches/${encodeURIComponent(id)}/messages`);
  }
  reconcile(id) {
    return this.json(`/batches/${encodeURIComponent(id)}/reconcile`, {});
  }
  queue(id) {
    return this.json(`/scheduled?channel_id=${id}`);
  }
  schedulePost(post) {
    return this.json("/posts", post);
  }
  refreshQueue(id) {
    return this.json(`/scheduled/${id}/refresh`, {});
  }
  replacePoll(channel, id, expected, fields) {
    return this.json(
      `/scheduled/${channel}/replace/${encodeURIComponent(id)}`,
      { ...fields, expected_telegram_id: expected }
    );
  }
  removeTask(channel, id) {
    return this.json(`/scheduled/${channel}/delete/${encodeURIComponent(id)}`, {});
  }
  async upload(data, extension) {
    const options = multipartImage(data, extension);
    const response = await this.send("/uploads", { method: "POST", ...options });
    return response.json.digest;
  }
  async image(path) {
    if (!/^\/api\/v1\/images\/[a-f0-9]{64}$/.test(path)) throw new Error("\u0421\u0441\u044B\u043B\u043A\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043D\u0435 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u0430.");
    const response = await this.send(path.slice("/api/v1".length));
    const mime = Object.entries(response.headers).find(([key]) => key.toLowerCase() === "content-type")?.[1];
    if (mime !== "image/png" && mime !== "image/jpeg") throw new Error("\u0421\u0435\u0440\u0432\u0435\u0440 \u0432\u0435\u0440\u043D\u0443\u043B \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F.");
    return URL.createObjectURL(new Blob([response.arrayBuffer], { type: mime }));
  }
};

// src/dialogs.ts
var import_obsidian3 = require("obsidian");

// src/note.ts
var import_obsidian2 = require("obsidian");

// src/context.ts
function recognizeNote(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const regions = [];
  const quizzes = [];
  let section = "", yaml = lines[0] === "---", current;
  let excludedLevel = 0;
  let fence;
  const errors = [];
  let body = [], explanation = false;
  let explicitQuestion;
  const posts = [];
  const finish = () => {
    if (!current) return;
    const paragraphs = body.map((item) => item.text).join("\n").trim().split(/\n\s*\n/);
    const questionIndex = paragraphs.map((paragraph) => paragraph.includes("?")).lastIndexOf(true);
    const selected = questionIndex >= 0 ? questionIndex : paragraphs.length - 1;
    current.question = explicitQuestion ?? paragraphs[selected]?.trim() ?? "";
    current.title = current.question;
    current.preamble = current.code || explicitQuestion !== void 0 ? paragraphs.join("\n\n") : paragraphs.filter((_, index) => index !== selected).join("\n\n");
    const questionStart = body.map((item) => item.text).join("\n").lastIndexOf(current.question);
    let offset = 0;
    for (const item of body) {
      regions.push({ from: item.line, to: item.line, kind: explicitQuestion === void 0 && offset >= questionStart && offset < questionStart + current.question.length ? "quiz" : "post" });
      offset += item.text.length + 1;
    }
    quizzes.push(current);
    current = void 0;
    body = [];
    explanation = false;
    explicitQuestion = void 0;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (yaml) {
      if (i && /^(---|\.\.\.)$/.test(line)) yaml = false;
      continue;
    }
    const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence.marker[0] && marker[1].length >= fence.marker.length && !marker[2].trim()) {
        if (fence.quiz) {
          const source = fence.lines.join("\n");
          if (fence.quiz.code || !source.trim() || source.length > 16e3 || fence.lines.length > 100) {
            errors.push({
              task: quizzes.length + 1,
              field: "\u041A\u043E\u0434",
              message: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043E\u0434\u0438\u043D \u043D\u0435\u043F\u0443\u0441\u0442\u043E\u0439 \u0431\u043B\u043E\u043A \u043A\u043E\u0434\u0430 \u0434\u043E 16 000 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432 \u0438 100 \u0441\u0442\u0440\u043E\u043A."
            });
          } else {
            fence.quiz.code = { source, language: fence.language };
            for (let line2 = fence.start; line2 <= i; line2++) regions.push({ from: line2, to: line2, kind: "post" });
          }
        }
        fence = void 0;
      } else if (fence.quiz) {
        fence.lines.push(line);
      }
      continue;
    }
    if (marker) {
      fence = {
        marker: marker[1],
        language: marker[2].trim().split(/\s+/)[0] || "text",
        lines: [],
        quiz: current && !current.options.length && !explanation ? current : void 0,
        start: i
      };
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
      finish();
      current = { title: "", question: "", options: [], correct_index: -1, explanation: "", preamble: "", code: null };
      body.push({ text: start[3], line: i });
      continue;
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
        if (option[2].includes("\u2705")) current.correct_index = current.correct_index === -1 ? current.options.length : -2;
        current.options.push(option[2].replace(/✅/g, "").trim());
        regions.push({ from: i, to: i, kind: "quiz" });
        continue;
      }
      const exp = /^(?:\*\*)?Пояснение[.:](?:\*\*)?\s*(.*)$/i.exec(line);
      if (exp) {
        explanation = true;
        current.explanation = exp[1];
      } else if (explanation) current.explanation += "\n" + line;
      else if (!current.options.length) body.push({ text: line.replace(/^(\s*\d+)\\([.)])(?=\s)/, "$1$2"), line: i });
      if (explanation) regions.push({ from: i, to: i, kind: "explanation" });
    } else if (section === "\u0442\u0435\u043A\u0441\u0442 \u043F\u043E\u0441\u0442\u0430" && line.trim()) {
      posts.push(line);
      regions.push({ from: i, to: i, kind: "post" });
    }
  }
  if (fence?.quiz) errors.push({ task: quizzes.length + 1, field: "\u041A\u043E\u0434", message: "\u0417\u0430\u043A\u0440\u043E\u0439\u0442\u0435 \u0431\u043B\u043E\u043A \u043A\u043E\u0434\u0430." });
  finish();
  for (const quiz of quizzes) quiz.explanation = quiz.explanation.trim();
  if (quizzes.length && posts.length) quizzes[0].preamble = [posts.join("\n"), quizzes[0].preamble].filter(Boolean).join("\n\n");
  return { quizzes, regions, errors };
}
function validateQuiz(task, issue) {
  const length = (value) => Array.from(value).length;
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
function quizIdentity(question, index) {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(question)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return `auto-${index}-${hash.toString(16).padStart(16, "0")}`;
}

// src/minus-error.ts
function minusErrorNote(markdown) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const yamlEnd = lines[0] === "---" ? lines.findIndex((s, i) => i > 0 && /^(---|\.\.\.)$/.test(s)) : -1;
  const header = lines.slice(0, yamlEnd + 1);
  const rubric = header.some((line) => /^rubric:\s*["']?минус ошибка["']?\s*$/i.test(line));
  const content = [];
  const regions = [];
  let topic = false, found = false, task = false;
  let section;
  let fence = "";
  for (let i = yamlEnd + 1; i < lines.length; i++) {
    const line = lines[i];
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    const inCode = Boolean(fence || marker);
    if (fence) {
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = "";
    } else if (marker) {
      fence = marker[1];
    } else {
      const heading = /^ {0,3}(#{1,3})\s+(.+?)\s*$/.exec(line);
      if (heading) {
        const title = heading[2].toLowerCase();
        if (heading[1] === "#") topic = /^минус ошибка(?:$|[\s.:—–-])/.test(title);
        if (heading[1].length < 3) {
          section = void 0;
          task = false;
          if (heading[1] === "##") {
            if (title === "\u043C\u0438\u043D\u0443\u0441 \u043E\u0448\u0438\u0431\u043A\u0430" || title === "\u0443\u0441\u043B\u043E\u0432\u0438\u044F" && (topic || rubric)) {
              section = "conditions";
              found = true;
              content.push("## \u041C\u0438\u043D\u0443\u0441 \u043E\u0448\u0438\u0431\u043A\u0430");
            } else if (title === "\u043E\u0442\u0432\u0435\u0442\u044B \u043D\u0430 \u043C\u0438\u043D\u0443\u0441 \u043E\u0448\u0438\u0431\u043A\u0443") section = "answers";
          }
          continue;
        }
        task = Boolean(section);
      }
      if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) continue;
    }
    if (!task || !section) continue;
    if (section === "conditions") content.push(line);
    if (line.trim() || inCode) regions.push({
      from: i,
      to: i,
      kind: section === "answers" ? "answer" : inCode ? "code" : "condition"
    });
  }
  return found ? { markdown: [...header, ...content].join("\n"), regions } : null;
}

// src/note.ts
var MAX_IMAGE = 8 * 1024 * 1024;
async function prepareNote(app, file, api, minusError = false) {
  const markdown = await app.vault.read(file);
  const errorNote = minusErrorNote(markdown);
  if (minusError || errorNote) {
    const parsed2 = await api.parse(errorNote?.markdown ?? markdown, {}, true);
    const meta = app.metadataCache.getFileCache(file)?.frontmatter;
    parsed2.telegram.channel ??= meta?.channel;
    parsed2.telegram.date ??= meta?.publish_date;
    return { markdown, parsed: parsed2, warnings: [] };
  }
  const recognized = recognizeNote(markdown);
  if (recognized.quizzes.length) {
    const tasks = recognized.quizzes.map((quiz, index) => ({
      ...quiz,
      external_id: quizIdentity(quiz.question, index),
      image: null
    }));
    const frontmatter = app.metadataCache.getFileCache(file)?.frontmatter ?? {};
    const telegram = { channel: frontmatter.channel, date: String(frontmatter.publish_date ?? ""), ...frontmatter.telegram };
    if (!telegram.date) delete telegram.date;
    return { markdown, parsed: { tasks, telegram, errors: recognized.errors, warnings: [] }, warnings: [
      `\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043E \u0432\u043E\u043F\u0440\u043E\u0441\u043E\u0432: ${tasks.length}. \u0422\u0417, \u0446\u0438\u0442\u0430\u0442\u044B-\u043F\u043E\u0434\u0441\u043A\u0430\u0437\u043A\u0438 \u0438 \u0447\u0435\u043A\u043B\u0438\u0441\u0442\u044B \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u044B. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0441\u043E\u0441\u0442\u0430\u0432 \u043D\u0438\u0436\u0435.`
    ] };
  }
  const attachments = /* @__PURE__ */ Object.create(null);
  const images = /* @__PURE__ */ new Map();
  const identifiers = /* @__PURE__ */ new Map();
  const cache = app.metadataCache.getFileCache(file);
  const warnings = [];
  if (!cache) warnings.push("Obsidian \u0435\u0449\u0451 \u0438\u043D\u0434\u0435\u043A\u0441\u0438\u0440\u0443\u0435\u0442 \u0437\u0430\u043C\u0435\u0442\u043A\u0443. \u0415\u0441\u043B\u0438 \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E, \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0443.");
  for (const embed of cache?.embeds ?? []) {
    const keys = attachmentKeys(embed.link);
    if (!keys.length) continue;
    const image = keys.slice().reverse().map((key) => app.metadataCache.getFirstLinkpathDest(key, file.path)).find((candidate) => candidate instanceof import_obsidian2.TFile);
    if (!image || !/^(png|jpe?g|webp)$/i.test(image.extension)) continue;
    let identifier = identifiers.get(image.path);
    if (!identifier) {
      identifier = (images.size + 1).toString(16).padStart(64, "0");
      images.set(identifier, image);
      identifiers.set(image.path, identifier);
    }
    for (const key of keys) attachments[key] = identifier;
  }
  const parsed = await api.parse(markdown, attachments);
  if (parsed.errors.length) return { markdown, parsed, warnings };
  const uploaded = /* @__PURE__ */ new Map();
  for (const task of parsed.tasks) {
    const identifier = task.image;
    if (!identifier) continue;
    let digest = uploaded.get(identifier);
    if (!digest) {
      const image = images.get(identifier);
      if (!image) throw new Error(`\u0414\u043B\u044F \u0437\u0430\u0434\u0430\u043D\u0438\u044F \xAB${task.title}\xBB \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435.`);
      if (image.stat.size > MAX_IMAGE) throw new Error(`\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${image.name}\xBB \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 8 \u041C\u0411.`);
      const bytes = await app.vault.readBinary(image);
      if (bytes.byteLength > MAX_IMAGE) throw new Error(`\u0412\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \xAB${image.name}\xBB \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0435\u0442 8 \u041C\u0411.`);
      digest = await api.upload(bytes, image.extension);
      uploaded.set(identifier, digest);
    }
    task.image = digest;
  }
  return { markdown, parsed, warnings };
}

// src/dialogs.ts
function action(parent, text, callback, primary = false) {
  const button = parent.createEl("button", { text, cls: primary ? "mod-cta" : void 0 });
  button.type = "button";
  button.addEventListener("click", () => void callback());
  return button;
}
function failure(parent, error) {
  const element = parent.createDiv({ cls: "otp-error", attr: { role: "alert" } });
  element.setText(errorText(error));
}
function labeled(parent, text) {
  const label = parent.createEl("label", { cls: "otp-field" });
  label.createSpan({ text });
  return label;
}
function quizFields(card, task, changed, includePreamble = false) {
  const controls = {};
  const fields = [
    ["question", "Вопрос викторины", 255, "quiz"],
    ["explanation", "Пояснение к правильному ответу", 200, "explanation"]
  ];
  if (includePreamble) fields.unshift(["preamble", task.code ? "Текст перед опросом" : "Отдельный пост перед вопросом", 4096, "post"]);
  for (const [key, label, limit, color] of fields) {
    const field = labeled(card, label);
    field.addClass(`otp-source-${color}`);
    const input = field.createEl("textarea", { attr: { rows: key === "preamble" && task.preamble ? "5" : "3" } });
    controls[key] = input;
    input.value = task[key] ?? "";
    const counter = field.createSpan();
    const update = () => {
      const length = Array.from(input.value.trim()).length;
      counter.setText(`${length} / ${limit}`);
      counter.toggleClass("otp-error", length > limit);
    };
    input.addEventListener("input", () => {
      if (key === "question" && task.title === task.question) task.title = input.value.trim();
      task[key] = input.value.trim();
      update();
      changed();
    });
    update();
  }
  const options = card.createDiv("otp-options");
  controls.options = options;
  const group = `busya-correct-${Math.random()}`;
  const drawOptions = () => {
    options.empty();
    options.createEl("p", { text: "Варианты ответа · отметьте правильный" });
    const rows = task.options.map((value, i) => ({ value, correct: i === task.correct_index }));
    const commit = () => {
      task.options = rows.map(row => row.value);
      task.correct_index = rows.findIndex(row => row.correct);
      drawOptions();
      changed();
    };
    rows.forEach((row, i) => {
      const line = options.createDiv("otp-option");
      const radio = line.createEl("input", { type: "radio", attr: { "aria-label": `Правильный вариант ${i + 1}` } });
      radio.name = group;
      radio.checked = row.correct;
      radio.onchange = () => {
        rows.forEach(item => item.correct = item === row);
        task.correct_index = i;
        changed();
      };
      const input = line.createEl("input", { type: "text", value: row.value, attr: { "aria-label": `Вариант ${i + 1}` } });
      input.oninput = () => {
        task.options[i] = row.value = input.value.trim();
        changed();
      };
      for (const [glyph, delta] of [["↑", -1], ["↓", 1]]) {
        const move = action(line, glyph, () => {
          [rows[i], rows[i + delta]] = [rows[i + delta], rows[i]];
          commit();
        });
        move.setAttribute("aria-label", delta < 0 ? "Переместить выше" : "Переместить ниже");
        move.disabled = !rows[i + delta];
      }
      const remove = action(line, "×", () => { rows.splice(i, 1); commit(); });
      remove.setAttribute("aria-label", `Удалить вариант ${i + 1}`);
    });
    action(options, "Добавить вариант", () => {
      rows.push({ value: "", correct: false });
      commit();
      options.querySelectorAll('input[type="text"]')[rows.length - 1]?.focus();
    }).disabled = rows.length >= 12;
  };
  drawOptions();
  return controls;
}
function confirm(app, message, deleting = false, labels) {
  return new Promise((resolve) => {
    class Confirmation extends import_obsidian3.Modal {
      confirmed = false;
      onOpen() {
        this.setTitle(labels?.title ?? (deleting ? "Удалить из отложки?" : "Подтверждение постановки"));
        this.contentEl.createEl("p", { text: message });
        const controls = this.contentEl.createDiv("otp-controls");
        action(controls, "\u041E\u0442\u043C\u0435\u043D\u0430", () => this.close());
        action(controls, labels?.accept ?? (deleting ? "Удалить" : "Поставить в отложку"), () => {
          this.confirmed = true;
          this.close();
        }, true);
      }
      onClose() {
        resolve(this.confirmed);
      }
    }
    new Confirmation(app).open();
  });
}
class PublicationModal extends import_obsidian3.Modal {
  constructor(plugin, file, minusError, channel) {
    super(plugin.app);
    this.plugin = plugin;
    this.file = file;
    this.sourceMode = minusError;
    this.preferredChannel = channel;
    this.api = plugin.api();
    this.defaults = {...plugin.data.settings};
    this.images = [];
    this.generation = 0;
    this.originalTasks = [];
    this.panelTasks = [];
  }
  onOpen() {
    this.active = true;
    this.setTitle(`Telegram · ${this.file.basename}`);
    this.modalEl.addClass("otp-publication-modal");
    this.contentEl.addClass("otp-dialog", "otp-publisher");
    this.modifyEvent = this.app.vault.on("modify", file => {
      if (this.active && file === this.file && !this.finished) this.reloadSource();
    });
    void this.load(++this.generation);
  }
  reloadSource() {
    if (this.sending) {
      this.reloadPending = true;
      return;
    }
    const generation = ++this.generation;
    clearTimeout(this.timer);
    clearTimeout(this.sourceTimer);
    this.ready = null;
    if (this.sendButton) this.sendButton.disabled = true;
    this.sourceTimer = setTimeout(() => void this.load(generation), 350);
  }
  onClose() {
    if (this.modifyEvent) this.app.vault.offref(this.modifyEvent);
    this.active = false;
    this.generation++;
    clearTimeout(this.sourceTimer);
    clearTimeout(this.timer);
    this.releaseImages();
    this.contentEl.empty();
  }
  releaseImages() {
    for (const image of this.images) URL.revokeObjectURL(image);
    this.images = [];
  }
  async load(generation) {
    const settings = this.captureSettings?.();
    this.modalEl.removeClass("otp-publication-progress-mode");
    this.releaseImages();
    this.contentEl.empty();
    const columns = this.contentEl.createDiv("otp-publication-columns");
    const body = columns.createDiv("otp-publication-scroll");
    this.preview = columns.createDiv("otp-publication-preview");
    this.body = body;
    const footer = this.contentEl.createDiv("otp-publication-footer");
    this.summary = footer.createDiv({cls: "otp-muted", attr: {"aria-live": "polite"}});
    this.summary.setText("Проверяю подключение…");
    this.sendButton = action(footer, "Поставить в отложку", () => this.ready?.(), true);
    this.sendButton.disabled = true;
    body.createEl("p", { text: this.file.path, cls: "otp-muted" });
    body.createEl("p", { text: `Сервер предпросмотра: ${this.api.base}. Для разбора и предпросмотра плагин может передать ему текст заметки и вложения.`, cls: "otp-muted" });
    const loading = body.createEl("p", { text: "\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u044E \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u0438 \u0437\u0430\u043C\u0435\u0442\u043A\u0443\u2026" });
    try {
      const channels = await this.api.channels();
      if (!channels.length) {
        const status = await this.api.status();
        throw new Error(status.status === "authorized" ? "\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0445 \u043A\u0430\u043D\u0430\u043B\u043E\u0432. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0451\u043D\u043D\u044B\u0435 ID \u043A\u0430\u043D\u0430\u043B\u043E\u0432 \u0438 \u043F\u0440\u0430\u0432\u0430 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430." : "Worker \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u044E Telegram. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0435\u0433\u043E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0432 Portainer.");
      }
      if (!this.active || generation !== this.generation) return;
      const { parsed, markdown, warnings } = await prepareNote(this.app, this.file, this.api, this.sourceMode);
      if (!this.active || generation !== this.generation) return;
      for (const text of [...warnings, ...parsed.warnings.map(issueText)]) {
        body.createEl("p", { cls: "otp-muted", text });
      }
      if (parsed.errors.length) {
        failure(body, new Error(parsed.errors.map(issueText).join("\n")));
        return;
      }
      const fresh = parsed.tasks;
      const merged = structuredClone(fresh);
      const conflicts = [];
      const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
      let ambiguous = false;
      for (const [index, original] of this.originalTasks.entries()) {
        const panel = this.panelTasks[index];
        if (same(panel, original)) continue;
        const matches = fresh.filter(task => task.external_id === original.external_id);
        let target = matches.length === 1 ? matches[0] : null;
        if (!target && original.question) {
          const byQuestion = fresh.filter(task => task.question === original.question);
          if (byQuestion.length === 1) target = byQuestion[0];
        }
        // A renamed question changes its generated ID. Match it by position only
        // when every other task is still in place and the task type agrees.
        if (!target && fresh.length === this.originalTasks.length &&
            ("question" in fresh[index]) === ("question" in original) &&
            this.originalTasks.every((item, i) => i === index || item.external_id === fresh[i].external_id)) {
          target = fresh[index];
        }
        if (!target) {
          ambiguous = true;
          break;
        }
        const position = fresh.indexOf(target);
        const local = {...panel, external_id: target.external_id};
        if (same({...original, external_id: target.external_id}, target) || same(local, target)) merged[position] = local;
        else conflicts.push({position, local, target});
      }
      const render = (tasks) => {
        if (generation !== this.generation) return;
        this.originalTasks = structuredClone(fresh);
        this.panelTasks = tasks;
        this.minusError = tasks.some(task => "blocks" in task);
        this.form(channels, parsed.telegram, tasks, markdown, settings);
      };
      if (ambiguous) {
        const box = body.createDiv("otp-card");
        box.createEl("p", {text: "Состав заданий изменился. Выберите, какую подборку использовать для публикации."});
        action(box, "Из заметки", () => { box.remove(); render(structuredClone(fresh)); });
        action(box, "Из панели", () => {
          box.remove();
          // Keep the previous baseline when the note changed structurally.
          this.minusError = this.panelTasks.some(task => "blocks" in task);
          this.form(channels, parsed.telegram, this.panelTasks, markdown, settings);
        });
      } else if (conflicts.length) {
        let remaining = conflicts.length;
        for (const {position, local, target} of conflicts) {
          const box = body.createDiv("otp-card");
          box.createEl("strong", {text: `Задание ${position + 1} изменено в заметке и в панели`});
          for (const [label, task] of [["Из заметки", target], ["Из панели", local]]) {
            const details = box.createEl("details");
            details.createEl("summary", {text: label});
            details.createEl("pre", {text: [task.question ?? task.title, task.preamble, ...(task.options ?? []).map((v,i) => i === task.correct_index ? v + " ✓" : v), task.explanation, ...(task.blocks ?? []).map(v => typeof v === "string" ? v : JSON.stringify(v.rows)), task.code?.source].filter(Boolean).join("\n")});
            action(box, "Использовать " + label.toLowerCase(), () => {
              merged[position] = structuredClone(task);
              box.remove();
              if (--remaining === 0) render(merged);
            });
          }
        }
      } else render(merged);
    } catch (error) {
      if (this.active && generation === this.generation) {
        failure(body, error);
        action(body, "Повторить", () => this.reloadSource());
      }
    } finally {
      loading.remove();
    }
  }
  form(channels, meta, tasks, markdown, settings = {}) {
    const fields = [];
    const drafts = this.body.createEl("details");
    drafts.open = tasks.some((task) => "question" in task && (task.question.length > 255 || task.explanation.length > 200));
    drafts.createEl("summary", { text: `\u0421\u043E\u0441\u0442\u0430\u0432 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438 \xB7 ${tasks.length} \u0437\u0430\u0434\u0430\u043D\u0438\u0439 \xB7 \u043D\u0430\u0436\u043C\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C` });
    drafts.createEl("p", { text: this.minusError ? "\u0421\u0438\u043D\u0438\u0439 \u2014 \u0443\u0441\u043B\u043E\u0432\u0438\u0435, \u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u044B\u0439 \u2014 \u043A\u043E\u0434 \u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435. \u0417\u0435\u043B\u0451\u043D\u044B\u043C \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0435 \u043E\u0442\u043C\u0435\u0447\u0435\u043D\u044B \u043E\u0442\u0432\u0435\u0442\u044B \u0434\u043B\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438." : "\u0421\u0438\u043D\u0438\u0439 \u2014 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0441\u0442; \u0444\u0438\u043E\u043B\u0435\u0442\u043E\u0432\u044B\u0439 \u2014 \u0432\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0430; \u0437\u0435\u043B\u0451\u043D\u044B\u0439 \u2014 \u043F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0435. \u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0437\u0434\u0435\u0441\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u044D\u0442\u043E\u0439 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438.", cls: "otp-muted" });
    for (const [index, task] of tasks.entries()) {
      if ("blocks" in task) {
        const card2 = drafts.createEl("details", { cls: "otp-card" });
        card2.createEl("summary", { text: task.title });
        task.blocks.forEach((block, i) => {
          if (typeof block !== "string") {
            const table = card2.createEl("table");
            for (const row of block.rows) {
              const tr = table.createEl("tr");
              for (const cell of row) tr.createEl("td", { text: cell });
            }
            return;
          }
          const input = labeled(card2, i === 0 ? "\u0420\u0443\u0431\u0440\u0438\u043A\u0430" : i === 1 ? "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0432 \u043F\u043E\u0434\u043F\u0438\u0441\u0438" : "\u0423\u0441\u043B\u043E\u0432\u0438\u0435").createEl("textarea", { cls: "otp-source-condition" });
          input.value = block;
          input.addEventListener("input", () => {
            task.blocks[i] = input.value.trim();
          });
        });
        const code = labeled(card2, "\u041A\u043E\u0434 \u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435").createEl("textarea", { cls: "otp-source-code", attr: { rows: "8" } });
        code.value = task.code.source;
        code.addEventListener("input", () => {
          task.code.source = code.value;
        });
        continue;
      }
      const card = drafts.createEl("details", { cls: "otp-card" });
      card.open = task.question.length > 255 || task.explanation.length > 200 || task.correct_index < 0;
      card.createEl("summary", { text: `\u0412\u043E\u043F\u0440\u043E\u0441 ${index + 1} \xB7 ${task.question.slice(0, 70)}${task.question.length > 70 ? "\u2026" : ""}` });
      fields[index] = { card, controls: quizFields(card, task, () => update(), true) };
    }
    const form = this.body.createDiv("otp-fields");
    this.body.prepend(form);
    const channel = labeled(form, "Канал").createEl("select");
    channel.createEl("option", {value: "", text: "Выберите канал"});
    for (const item of channels) channel.createEl("option", {value: String(item.id), text: channelName(item)});
    const preferred = this.preferredChannel ?? meta.channel ?? this.defaults.channel;
    const selected = channelFor(channels, preferred);
    channel.value = selected ? String(selected.id) : "";
    const advanced = this.body.createEl("details");
    form.after(advanced);
    advanced.createEl("summary", {text: "Дополнительно"});
    const extra = advanced.createDiv("otp-fields");
    const timezone = labeled(extra, "Часовой пояс").createEl("input", {
      value: typeof meta.timezone === "string" ? meta.timezone : this.defaults.timezone,
      type: "text"
    });
    let initial = localFields("UTC");
    try {
      initial = localFields(timezone.value);
    } catch {
    }
    const date = labeled(form, "\u0414\u0430\u0442\u0430").createEl("input", {
      type: "date",
      value: typeof meta.date === "string" ? meta.date : initial.date
    });
    const start = labeled(form, "\u041D\u0430\u0447\u0430\u043B\u043E").createEl("input", {
      type: "time",
      value: typeof meta.start === "string" ? meta.start : initial.start
    });
    const interval = labeled(extra, "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B, \u043C\u0438\u043D").createEl("input", {
      type: "number",
      value: String(meta.interval ?? this.defaults.interval),
      attr: { min: "1", step: "1" }
    });
    const delay = this.minusError ? void 0 : labeled(extra, "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u043F\u043E\u0441\u043B\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0438\u043B\u0438 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F, \u043C\u0438\u043D").createEl("input", {
      type: "number",
      value: String(meta.quiz_delay ?? this.defaults.delay),
      attr: { min: "1", step: "1" }
    });
    const codeAsImage = tasks.some((task) => "question" in task && task.code) ? labeled(extra, "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043A\u043E\u0434 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u043E\u0439").createEl("input", { type: "checkbox" }) : void 0;
    if (codeAsImage) codeAsImage.checked = true;
    const themeField = labeled(extra, "\u0422\u0435\u043C\u0430 PNG");
    const theme = themeField.createEl("select");
    for (const [value, text] of Object.entries(themeNames)) {
      theme.createEl("option", { value, text });
    }
    theme.value = typeof meta.theme === "string" ? meta.theme : this.minusError ? "minus-error" : this.defaults.theme;
    const captionField = !this.minusError && tasks.some((task) => task.code || task.image) ? labeled(extra, "\u041F\u043E\u0434\u043F\u0438\u0441\u0438 \u043A \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F\u043C") : void 0;
    const caption = captionField?.createEl("select");
    caption?.createEl("option", { value: "below", text: "\u041F\u043E\u0434 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435\u043C" });
    caption?.createEl("option", { value: "above", text: "\u041D\u0430\u0434 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435\u043C" });
    if (caption && tasks.some((task) => "question" in task && task.code && task.preamble)) caption.value = "above";
    const showMediaFields = () => {
      themeField.hidden = !this.minusError && !codeAsImage?.checked;
      if (captionField) captionField.hidden = codeAsImage?.checked === false && !tasks.some((task) => task.image);
    };
    const imageBelow = this.minusError ? labeled(extra, "Картинка под текстом").createEl("input", {type: "checkbox"}) : void 0;
    const inputs = {channel, timezone, date, start, interval, delay, codeAsImage, theme, caption, imageBelow};
    for (const [name, input] of Object.entries(inputs)) {
      if (!input || settings[name] === undefined) continue;
      if (input.type === "checkbox") input.checked = settings[name];
      else input.value = settings[name];
    }
    advanced.open = settings.advanced ?? false;
    this.captureSettings = () => ({
      ...Object.fromEntries(Object.entries(inputs).filter(([, input]) => input).map(([name, input]) =>
        [name, input.type === "checkbox" ? input.checked : input.value])),
      advanced: advanced.open
    });
    const zoneHint = start.parentElement.createSpan({cls: "otp-muted"});
    this.preview.empty();
    this.preview.createEl("h3", {text: "Предпросмотр"});
    if (!this.defaults.images) this.preview.createEl("p", {text: "Предпросмотр изображений выключен в настройках Busya: PNG не создаются, код показан текстом.", cls: "otp-muted"});
    const result = this.preview.createDiv();
    let revision = 0;
    const generation = this.generation;
    const refresh = async (version) => {
      const current = () => this.active && !this.finished && generation === this.generation && version === revision;
      result.empty();
      this.releaseImages();
      const target = channels.find((item) => String(item.id) === channel.value);
      if (!target) {
        result.createEl("p", {text: "Выберите канал для предпросмотра.", cls: "otp-muted"});
        return;
      }
      if (!date.value || !start.value || !theme.value || !Number.isInteger(interval.valueAsNumber) || interval.valueAsNumber < 1 || delay && (!Number.isInteger(delay.valueAsNumber) || delay.valueAsNumber < 1)) {
        failure(result, new Error("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043A\u0430\u043D\u0430\u043B \u0438 \u0437\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u0434\u0430\u0442\u0443, \u0432\u0440\u0435\u043C\u044F, \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B\u044B \u0438 \u0442\u0435\u043C\u0443."));
        return;
      }
      const problems = [];
      for (const [i, task] of tasks.entries()) {
        if (!fields[i]) continue;
        const {card, controls} = fields[i];
        const issue = (name, message) => {
          drafts.open = card.open = true;
          controls[name].setAttribute("aria-invalid", "true");
          problems.push(`Вопрос ${i + 1}: ${message}.`);
        };
        Object.values(controls).forEach(el => el.removeAttribute("aria-invalid"));
        validateQuiz(task, issue);
        if ((task.preamble?.length ?? 0) > 4096) issue("preamble", "текст длиннее 4096 символов");
        if (task.code) {
          const caption = task.preamble || task.title;
          if (codeAsImage?.checked === false && caption.length + 2 + task.code.source.trimEnd().length > 4096) issue("preamble", "текст с кодом длиннее 4096 символов");
          if (codeAsImage?.checked !== false && caption.length > 1024) issue("preamble", "подпись длиннее 1024 символов");
        }
      }
      if (problems.length) {
        failure(result, new Error(problems.join("\n")));
        return;
      }
      const captionAbove = imageBelow?.checked || (!captionField?.hidden && caption?.value === "above");
      const batch = {
        source_file: this.file.path,
        tasks: structuredClone(tasks),
        channel_id: target.id,
        timezone: timezone.value.trim(),
        date: date.value,
        start: start.value,
        interval: interval.valueAsNumber,
        quiz_delay: delay?.valueAsNumber ?? 1,
        theme: theme.value,
        ...(captionAbove ? { caption_above: true } : {}),
        ...codeAsImage?.checked === false ? { code_as_image: false } : {}
      };
      const loading = result.createEl("p", { text: "\u041F\u0440\u043E\u0432\u0435\u0440\u044F\u044E \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435\u2026" });
      try {
        const preview = await this.api.preview(batch, this.defaults.images);
        if (!current()) return;
        loading.remove();
        await this.showPreview(result, target, batch, preview, markdown, current);
        if (!current()) return;
        this.ready = () => this.submit(batch, markdown, preview.messages.length, current);
        this.sendButton.disabled = false;
        this.summary.setText(`${channelName(target)} · сообщений ${preview.messages.length} · ${formatTime(preview.first_at, batch.timezone)} — ${formatTime(preview.last_at, batch.timezone)}`);
      } catch (error) {
        if (current()) {
          failure(result, error);
          action(result, "Повторить", update);
        }
      } finally { loading.remove(); }
    };
    const update = () => {
      if (generation !== this.generation || this.finished || this.sending) return;
      this.ready = null;
      this.sendButton.disabled = true;
      zoneHint.setText(timezone.value);
      this.summary.setText([channel.selectedOptions[0]?.textContent, date.value, start.value, timezone.value].filter(Boolean).join(" · "));
      const version = ++revision;
      clearTimeout(this.timer);
      result.empty();
      this.releaseImages();
      showMediaFields();
      this.timer = setTimeout(() => void refresh(version), 400);
    };
    for (const section of [drafts, form, advanced]) {
      section.addEventListener("input", update);
      section.addEventListener("change", update);
    }
    update();
  }
  async showPreview(parent, channel, batch, preview, markdown, current) {
    const time = (value) => formatTime(value, batch.timezone);
    parent.createEl("p", {
      text: `${channelName(channel)} \xB7 \u0437\u0430\u0434\u0430\u043D\u0438\u0439 ${batch.tasks.length} \xB7 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 ${preview.messages.length}`
    });
    parent.createEl("p", { cls: "otp-muted", text: `${time(preview.first_at)} \u2014 ${time(preview.last_at)} \xB7 ${batch.timezone}` });
    const imageJobs = [];
    for (const [position, task] of batch.tasks.entries()) {
      const card = parent.createDiv("otp-card");
      const messages = preview.messages.filter((message) => message.position === position);
      if (!task.code && !messages.some((message) => message.kind === "photo" || message.kind === "rich")) {
        card.createEl("h4", { text: `${position + 1}. ${task.title}` });
      }
      for (const message of messages) {
        card.createDiv({ cls: "otp-muted", text: `${time(message.scheduled_at)} \xB7 ${kindName(message.kind)}` });
        if (message.kind === "text" && "question" in task) {
          card.createEl("p", { text: task.code ? task.preamble || task.title : task.preamble, cls: "otp-source-post otp-caption" });
          if (task.code) card.createEl("pre").createEl("code", { text: task.code.source.trimEnd() });
        }
        if (message.kind !== "photo" && message.kind !== "rich") continue;
        if (batch.caption_above) this.showCaption(card, task);
        if (message.image_url) {
          imageJobs.push({ path: message.image_url, target: card.createDiv("otp-image") });
        } else if (task.code) {
          card.createEl("pre", { text: task.code.source });
        }
        if (!batch.caption_above) this.showCaption(card, task);
      }
      if ("blocks" in task) continue;
      if (task.code || task.question !== task.title) card.createEl("p", { text: task.question });
      const options = card.createEl("ol");
      for (const [index, option] of task.options.entries()) {
        options.createEl("li", {
          text: index === task.correct_index ? `${option} \u2713` : option,
          cls: index === task.correct_index ? "otp-correct" : void 0
        });
      }
      card.createEl("p", { text: `\u041F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0435 \u2014 ${task.explanation}` });
    }
    for (const { path, target } of imageJobs) {
      const src = await this.api.image(path);
      if (!current()) {
        URL.revokeObjectURL(src);
        return;
      }
      this.images.push(src);
      target.createEl("img", { attr: { src, alt: "\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435 \u0437\u0430\u0434\u0430\u043D\u0438\u044F" } });
    }
  }
  showCaption(card, task) {
    const blocks = "blocks" in task ? task.blocks : [task.preamble || task.title];
    for (const block of blocks) {
      if (typeof block === "string") {
        card.createEl("p", { text: block, cls: "otp-caption" });
        continue;
      }
      const table = card.createEl("table", { cls: "otp-table" });
      for (const [index, cells] of block.rows.entries()) {
        const row = table.createEl("tr");
        for (const text of cells) row.createEl(index === 0 ? "th" : "td", { text });
      }
    }
  }
  async trackPublication(api, id, batch, total, receipt, generation) {
    const current = () => this.active && this.finished && generation === this.generation;
    try {
      const messages = await api.messages(id);
      if (!current()) return;
      const confirmed = messages.filter(item => ["scheduled", "published"].includes(item.status)).length;
      const complete = total > 0 && confirmed === total && messages.length === total && !messages.some(item => item.warning);
      const working = messages.some(item => ["pending", "ready", "rendering", "scheduling", "verifying", "retryable_error"].includes(item.status));
      const checking = messages.some(item => item.status === "verifying") || confirmed === total;
      const waiting = messages.some(item => item.status === "retryable_error");
      const title = complete ? "Telegram подтвердил подборку"
        : !working ? "Проверьте статус подборки"
        : checking ? "Проверяем сообщения в Telegram…"
        : waiting ? "Ждём повторной попытки…" : "Ставим сообщения в отложку…";
      receipt.update({
        step: checking || !working ? 3 : 2, complete, problem: !working && !complete, confirmed, title,
      });
      receipt.details.empty();
      for (const message of messages) {
        const task = batch.tasks.find(item => item.external_id === message.task_id);
        const row = receipt.details.createDiv("otp-progress-message");
        row.createSpan({ text: `${kindName(message.kind)} · ${task?.title ?? message.task_id}` });
        row.createSpan({ text: states[message.status] ?? message.status, cls: "otp-muted" });
        if (message.warning || message.last_error) row.createEl("p", {
          text: [message.warning, message.last_error].filter(Boolean).join(" · "), cls: "otp-error",
        });
      }
      if (working) this.timer = setTimeout(() => void this.trackPublication(api, id, batch, total, receipt, generation), 2000);
    } catch (error) {
      if (!current()) return;
      receipt.update({ title: "Не удалось обновить статус", problem: true });
      receipt.details.empty();
      failure(receipt.details, error);
      const retry = action(receipt.details, "Повторить проверку", () => {
        retry.disabled = true;
        void this.trackPublication(api, id, batch, total, receipt, generation);
      });
    }
  }
  publicationReceipt(total) {
    const panel = this.body.createDiv("otp-publication-progress");
    const heading = panel.createDiv("otp-progress-heading");
    const icon = heading.createSpan({ cls: "otp-progress-icon", attr: { "aria-hidden": "true" } });
    const title = heading.createEl("h3", { attr: { role: "status" } });
    const steps = panel.createEl("ol", { cls: "otp-progress-steps" });
    const items = ["Проверка заметки", "Передача серверу", "Постановка сообщений", "Проверка в Telegram"]
      .map(text => steps.createEl("li", { text }));
    const bar = panel.createEl("progress", { attr: { max: String(total || 1), value: "0", "aria-label": "Подтверждение сообщений" } });
    const details = panel.createDiv("otp-progress-messages");
    const update = ({ step, complete = false, problem = false, confirmed, title: text }) => {
      if (title.textContent !== text) title.setText(text);
      heading.toggleClass("is-confirmed", complete);
      heading.toggleClass("has-failure", problem);
      const symbol = complete ? "check-circle-2" : problem ? "circle-alert" : "loader-circle";
      if (icon.dataset.icon !== symbol) {
        setIcon(icon, symbol);
        icon.dataset.icon = symbol;
      }
      if (step !== undefined) items.forEach((item, index) => {
        item.toggleClass("is-done", complete || index < step);
        item.toggleClass("is-active", !complete && index === step);
      });
      if (confirmed !== undefined) {
        bar.value = confirmed;
        const count = `Подтверждено ${confirmed} из ${total} сообщений`;
        if (this.summary.textContent !== count) this.summary.setText(count);
      }
    };
    return { details, update };
  }
  async submit(batch, markdown, total, current) {
    if (this.sending || !current()) return;
    const api = this.api;
    const generation = this.generation;
    this.sending = true;
    this.sendButton.disabled = true;
    this.modalEl.addClass("otp-publication-progress-mode");
    this.body.empty();
    this.preview.empty();
    this.releaseImages();
    const receipt = this.publicationReceipt(total);
    receipt.update({ step: 0, confirmed: 0, title: "Проверяем заметку…" });
    const controls = this.body.createDiv("otp-controls");
    let saved;
    let requestStarted = false;
    try {
      const file = this.file;
      const disk = await this.app.vault.read(file);
      if (!current()) return;
      const editors = this.app.workspace.getLeavesOfType("markdown").filter(leaf => leaf.view.file === file);
      if (file.path !== batch.source_file || disk !== markdown || editors.some(leaf => leaf.view.editor && leaf.view.editor.getValue() !== markdown)) {
        this.reloadPending = true;
        return;
      }
      receipt.update({ step: 1, title: "Передаём подборку серверу…" });
      requestStarted = true;
      saved = await api.create(batch);
      const entry = { id: saved.id, path: batch.source_file, server: api.base };
      await this.plugin.remember(saved, api.base).catch(error => {
        if (current()) failure(controls, error);
      });
      if (saved.status === "draft") await api.schedule(saved.id);
      if (!current()) return;
      this.finished = true;
      receipt.update({ step: 2, title: "Ставим сообщения в отложку…" });
      action(controls, "Открыть отложку", () => {
        this.close();
        this.plugin.queue(batch.channel_id);
      });
      action(controls, "Статус подборки", () => new StatusDialog(this.app, api, [entry]).open());
      this.sendButton.remove();
      void this.trackPublication(api, saved.id, batch, total, receipt, generation);
    } catch (error) {
      if (!current()) return;
      failure(receipt.details, error);
      if (saved) {
        this.finished = true;
        receipt.update({ step: 2, title: "Подборка сохранена. Проверьте постановку", problem: true });
        action(controls, "Статус подборки", () => new StatusDialog(this.app, api, [{id: saved.id, path: batch.source_file, server: api.base}]).open());
        this.sendButton.remove();
      } else {
        receipt.update({ step: requestStarted ? 1 : 0, title: requestStarted ? "Сервер не подтвердил приём" : "Не удалось проверить заметку", problem: true });
        this.sendButton.setText("Повторить отправку");
      }
    } finally {
      this.sending = false;
      if (this.active && generation === this.generation) {
        this.sendButton.disabled = this.finished || !this.ready;
        if (this.reloadPending && !this.finished) this.reloadSource();
        this.reloadPending = false;
      }
    }
  }
};
var StatusDialog = class extends import_obsidian3.Modal {
  constructor(app, api, batches) {
    super(app);
    this.api = api;
    this.batches = batches;
  }
  api;
  batches;
  active = false;
  timer;
  generation = 0;
  onOpen() {
    this.active = true;
    this.setTitle("\u0421\u0442\u0430\u0442\u0443\u0441 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439");
    this.modalEl.addClass("otp-modal");
    this.contentEl.addClass("otp-dialog");
    const controls = this.contentEl.createDiv("otp-controls");
    const list = controls.createEl("select", { attr: { "aria-label": "\u041F\u043E\u0434\u0431\u043E\u0440\u043A\u0430" } });
    for (const batch of this.batches) list.createEl("option", { value: batch.id, text: `${batch.path} \xB7 ${batch.id.slice(0, 8)}` });
    const panel = this.contentEl.createDiv();
    const refresh = () => {
      window.clearTimeout(this.timer);
      void this.render(panel, list.value, ++this.generation, refresh);
    };
    action(controls, "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C", refresh);
    list.addEventListener("change", refresh);
    refresh();
  }
  onClose() {
    this.active = false;
    window.clearTimeout(this.timer);
    this.contentEl.empty();
  }
  async render(panel, id, generation, refresh) {
    panel.empty();
    panel.createEl("p", { text: "\u0427\u0438\u0442\u0430\u044E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0438\u2026" });
    const current = () => this.active && this.generation === generation;
    try {
      const [batch, messages] = await Promise.all([this.api.batch(id), this.api.messages(id)]);
      if (!current()) return;
      panel.empty();
      panel.createEl("p", { text: `${states[batch.status] ?? batch.status} \xB7 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E ${messages.filter((item) => ["scheduled", "published"].includes(item.status)).length} \u0438\u0437 ${messages.length}` });
      for (const message of messages) {
        const card = panel.createDiv("otp-card");
        const task = batch.payload.tasks?.find((item) => item.external_id === message.task_id);
        card.createEl("strong", { text: task?.title ?? batch.payload.text ?? message.task_id });
        card.createDiv({ text: `${formatTime(message.scheduled_at, batch.payload.timezone)} \xB7 ${kindName(message.kind)} \xB7 ${states[message.status] ?? message.status}` });
        if (message.telegram_scheduled_id !== null) card.createDiv({ text: `ID \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0432 Telegram ${message.telegram_scheduled_id}`, cls: "otp-muted" });
        if (message.warning) card.createDiv({ text: message.warning, cls: "otp-muted" });
        if (message.last_error) card.createDiv({ text: message.last_error, cls: "otp-error" });
      }
      const controls = panel.createDiv("otp-controls");
      if (batch.status === "draft") {
        const button = action(controls, "\u041F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0439 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A", async () => {
          const first = messages[0];
          if (!await confirm(this.app, `\u041A\u0430\u043D\u0430\u043B ${batch.payload.channel_id}. \u0421\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439: ${messages.length}.` + (first ? ` \u041F\u0435\u0440\u0432\u0430\u044F \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044F: ${formatTime(first.scheduled_at, batch.payload.timezone)}.` : ""))) return;
          if (!current()) return;
          button.disabled = true;
          try {
            await this.api.schedule(id);
            if (current()) refresh();
          } catch (error) {
            if (current()) failure(panel, error);
          } finally {
            button.disabled = false;
          }
        }, true);
        action(controls, "Перенести черновик", () => {
          const app = this.app;
          const api = this.api;
          class DraftTimeModal extends import_obsidian3.Modal {
            onOpen() {
              this.setTitle("Перенести черновик");
              const body = this.contentEl;
              body.createEl("p", { text: `Часовой пояс: ${batch.payload.timezone}` });
              const date = labeled(body, "Дата").createEl("input", { type: "date", value: batch.payload.date });
              const start = labeled(body, "Время").createEl("input", { type: "time", value: batch.payload.start.slice(0, 5) });
              const errors = body.createDiv();
              const save = action(body, "Сохранить время", async () => {
                errors.empty();
                if (!date.value || !start.value) {
                  failure(errors, new Error("Выберите дату и время."));
                  return;
                }
                save.disabled = true;
                try {
                  await api.rescheduleDraft(id, { date: date.value, start: start.value });
                  this.close();
                  if (current()) refresh();
                } catch (error) {
                  failure(errors, error);
                } finally {
                  save.disabled = false;
                }
              }, true);
            }
          }
          new DraftTimeModal(app).open();
        });
        action(controls, "Отменить черновик", async () => {
          if (!await confirm(this.app, "Черновик будет отменён, и его время освободится. Его можно создать заново.", true,
            { title: "Отменить черновик?", accept: "Отменить черновик" })) return;
          if (!current()) return;
          try {
            await this.api.cancelDraft(id);
            if (current()) refresh();
          } catch (error) {
            if (current()) failure(panel, error);
          }
        });
      } else if (["scheduled", "partial", "blocked"].includes(batch.status)) {
        const button = action(controls, "\u0421\u0432\u0435\u0440\u0438\u0442\u044C \u0441 Telegram", async () => {
          button.disabled = true;
          try {
            await this.api.reconcile(id);
            if (current()) {
              new import_obsidian3.Notice("\u0421\u0432\u0435\u0440\u043A\u0430 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u0430 \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u044C.");
              this.timer = window.setTimeout(refresh, 2500);
            }
          } catch (error) {
            if (current()) failure(panel, error);
          } finally {
            button.disabled = false;
          }
        });
      } else if (["queued", "processing"].includes(batch.status)) {
        this.timer = window.setTimeout(refresh, 3e3);
      }
    } catch (error) {
      if (!current()) return;
      panel.empty();
      failure(panel, error);
    }
  }
};
const QUEUE_VIEW = "busya-telegram-queue";
class QueueView extends import_obsidian3.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.connect = () => plugin.api();
    this.defaults = plugin.data.settings;
    this.generation = 0;
    this.pollCount = 0;
  }
  getViewType() { return QUEUE_VIEW; }
  getDisplayText() { return "Отложка Telegram"; }
  getIcon() { return "calendar-clock"; }
  async onOpen() {
    this.active = true;
    this.contentEl.addClass("otp-dialog", "otp-queue", "otp-queue-window");
    void this.loadQueue();
  }
  async onClose() {
    this.active = false;
    this.generation++;
    window.clearTimeout(this.timer);
    this.contentEl.empty();
  }
  async loadQueue(channelId) {
    window.clearTimeout(this.timer);
    this.contentEl.empty();
    const panel = this.contentEl.createDiv();
    panel.setText("\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0430\u044E\u0441\u044C \u043A \u0441\u0435\u0440\u0432\u0435\u0440\u0443\u2026");
    const generation = ++this.generation;
    try {
      this.api = this.connect();
      const channels = await this.api.channels();
      if (!this.active || this.generation !== generation) return;
      if (!channels.length) throw new Error("\u0421\u0435\u0440\u0432\u0435\u0440 \u043F\u043E\u043A\u0430 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u043D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E\u0433\u043E \u043A\u0430\u043D\u0430\u043B\u0430.");
      const controls = this.contentEl.createDiv("otp-controls");
      this.contentEl.insertBefore(controls, panel);
      const select = controls.createEl("select", { attr: { "aria-label": "\u041A\u0430\u043D\u0430\u043B" } });
      for (const channel of channels) select.createEl("option", { value: String(channel.id), text: channelName(channel) });
      const preferred = channelFor(channels, channelId ?? this.channel ?? this.defaults.channel);
      if (preferred) select.value = String(preferred.id);
      const tabs = controls.createEl("select", { attr: { "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B" } });
      tabs.createEl("option", { value: "scheduled", text: "\u0412 \u043E\u0442\u043B\u043E\u0436\u043A\u0435" });
      tabs.createEl("option", { value: "published", text: "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0435 \u0432\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u044B" });
      const compose = this.contentEl.createDiv("otp-controls");
      this.contentEl.insertBefore(compose, panel);
      const newPost = action(compose, "\u041D\u043E\u0432\u044B\u0439 \u043F\u043E\u0441\u0442", () => {
        const channel = channelFor(channels, select.value);
        if (!channel) return;
        this.composePost(channel, async () => {
          if (!this.active || select.value !== String(channel.id)) return;
          tabs.value = "scheduled";
          await refresh();
        });
      }, true);
      newPost.disabled = true;
      action(compose, "Мои подборки", () => this.plugin.status());
      const refresh = async (sync = false, background = false) => {
        window.clearTimeout(this.timer);
        const generation2 = ++this.generation;
        const current = () => this.active && this.generation === generation2;
        const channel = Number(select.value);
        this.channel = channel;
        const selected = () => this.active && select.isConnected && Number(select.value) === channel;
        if (!background) {
          panel.empty();
          panel.createEl("p", { text: "\u0427\u0438\u0442\u0430\u044E \u0434\u0430\u043D\u043D\u044B\u0435 Telegram\u2026" });
        }
        try {
          if (sync) await this.api.refreshQueue(channel);
          const queue = await this.api.queue(channel);
          if (!current()) return;
          panel.empty();
          newPost.disabled = queue.post_submissions === void 0;
          if (newPost.disabled) newPost.title = "\u0414\u043B\u044F \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0445 \u043F\u043E\u0441\u0442\u043E\u0432 \u043D\u0443\u0436\u0435\u043D \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D\u043D\u044B\u0439 \u0441\u0435\u0440\u0432\u0435\u0440.";
          else newPost.removeAttribute("title");
          const time = (value) => formatTime(value, this.defaults.timezone);
          panel.createEl("p", { cls: "otp-muted", text: `\u0421\u043D\u0438\u043C\u043E\u043A Telegram \u043E\u0442 ${time(queue.checked_at)} \xB7 ${this.defaults.timezone}` });
          const submissions = queue.batch_submissions ?? queue.post_submissions;
          const waiting = queue.refresh_requested || queue.replacing || queue.messages.some((item) => item.delete_requested) || submissions?.some((item) => !["draft", "blocked", "uncertain"].includes(item.status));
          if (waiting) {
            this.pollCount = background ? this.pollCount + 1 : 0;
            const paused = this.pollCount >= 40;
            panel.createEl("p", { text: paused
              ? "Telegram долго не подтверждает. Нажмите «Сверить с Telegram» или откройте отложку позже."
              : "\u0416\u0434\u0443 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u043E\u0442 Telegram\u2026" });
            if (!paused) this.timer = window.setTimeout(() => void refresh(false, true), 2500);
          } else this.pollCount = 0;
          if (tabs.value === "published") {
            this.showPublished(panel, queue, time, channels.find(item => item.id === channel), () => {
              if (!selected()) return;
              tabs.value = "scheduled";
              return refresh();
            });
          } else {
            this.showScheduled(panel, queue, time, channel, selected, () => refresh());
          }
        } catch (error) {
          if (!current()) return;
          panel.empty();
          failure(panel, error);
        }
      };
      action(controls, "\u0421\u0432\u0435\u0440\u0438\u0442\u044C \u0441 Telegram", () => refresh(true));
      select.addEventListener("change", () => void refresh());
      tabs.addEventListener("change", () => void refresh());
      await refresh();
    } catch (error) {
      if (!this.active || this.generation !== generation) return;
      panel.empty();
      failure(panel, error);
      action(panel, "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C\u0441\u044F \u0441\u043D\u043E\u0432\u0430", () => this.loadQueue());
    }
  }
  composePost(channel, refresh) {
    const api = this.api;
    const timezone = this.defaults.timezone;
    class PostEditor extends import_obsidian3.Modal {
      onOpen() {
        this.setTitle("\u041D\u043E\u0432\u044B\u0439 \u043F\u043E\u0441\u0442");
        const body = this.contentEl;
        this.modalEl.addClass("otp-modal");
        body.addClass("otp-dialog");
        body.createEl("p", { text: `${channelName(channel)} \xB7 ${timezone}`, cls: "otp-muted" });
        const text = labeled(body, "\u0422\u0435\u043A\u0441\u0442 \u043F\u043E\u0441\u0442\u0430").createEl("textarea", { attr: { rows: "7", maxlength: "4096" } });
        const fields = body.createDiv("otp-fields");
        const date = labeled(fields, "\u0414\u0430\u0442\u0430").createEl("input", { type: "date" });
        const start = labeled(fields, "\u0412\u0440\u0435\u043C\u044F").createEl("input", { type: "time" });
        const initial = localFields(timezone);
        date.value = initial.date;
        start.value = initial.start;
        const errors = body.createDiv();
        const submit = action(body.createDiv("otp-controls"), "\u041F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0432 \u043E\u0442\u043B\u043E\u0436\u043A\u0443", async () => {
          errors.empty();
          if (!text.value.trim() || !date.value || !start.value) {
            failure(errors, new Error("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442, \u0434\u0430\u0442\u0443 \u0438 \u0432\u0440\u0435\u043C\u044F \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438."));
            return;
          }
          submit.disabled = true;
          try {
            await api.schedulePost({ channel_id: channel.id, timezone, date: date.value, start: start.value, text: text.value.trim() });
            this.close();
            await refresh();
          } catch (error) {
            failure(errors, error);
          } finally {
            submit.disabled = false;
          }
        }, true);
        text.focus();
      }
      onClose() {
        this.contentEl.empty();
      }
    }
    new PostEditor(this.app).open();
  }
  showPublished(panel, queue, time, channel, refresh) {
    if (queue.published === void 0) {
      panel.createEl("p", { text: "\u0414\u043B\u044F \u0441\u043F\u0438\u0441\u043A\u0430 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439 \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0435\u0440\u0432\u0435\u0440." });
      return;
    }
    panel.createEl("p", { cls: "otp-muted", text: "\u0412\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u044B \u0441\u0440\u0435\u0434\u0438 100 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u043A\u0430\u043D\u0430\u043B\u0430." });
    if (!queue.published.length) panel.createEl("p", { text: "\u041D\u0435\u0434\u0430\u0432\u043D\u0438\u0445 \u043E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u0432\u0438\u043A\u0442\u043E\u0440\u0438\u043D \u043D\u0435\u0442." });
    for (const item of queue.published) {
      const card = panel.createDiv("otp-card");
      card.createEl("strong", { text: item.text ?? "\u0412\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0430" });
      card.createDiv({ text: `${time(item.scheduled_at)} \xB7 ID ${item.id}`, cls: "otp-muted" });
      if (item.quiz && channel) action(card.createDiv("otp-controls"), "Исправить и запланировать копию", () => {
        const api = this.api;
        const timezone = this.defaults.timezone;
        this.openPollEditor({
          title: "Исправленная копия викторины",
          description: `${channelName(channel)} · ${timezone}. Исходный опрос и голоса останутся в Telegram.`,
          task: { ...item.quiz, question: item.text ?? "" }, timezone,
          save: async (fields, timing) => {
            const batch = await api.create({
              ...timing, timezone, channel_id: channel.id,
              source_file: `Telegram/${channel.id}/${item.id}`, tasks: [{
                ...fields, title: fields.question, external_id: `telegram-${item.id}`,
              }],
            });
            if (batch.status === "draft") await api.schedule(batch.id);
          }, refresh,
        });
      });
    }
  }
  showScheduled(panel, queue, time, channel, current, refresh) {
    const groups = /* @__PURE__ */ new Map();
    for (const item of [...queue.messages].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))) {
      const key = item.batch_id ? `${item.batch_id}:${item.position}` : String(item.id);
      const group = groups.get(key) ?? [];
      group.push(item);
      groups.set(key, group);
    }
    const submissions = queue.batch_submissions ?? queue.post_submissions ?? [];
    if (!groups.size && !submissions.length) panel.createEl("p", { text: "\u041E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u044B\u0445 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u043D\u0435\u0442." });
    for (const post of submissions) {
      const card = panel.createDiv("otp-card");
      card.createDiv({ text: post.text, cls: "otp-post-text" });
      card.createDiv({ text: `${time(post.scheduled_at)} · ${kindName(post.kind ?? "text")} · ${states[post.status] ?? post.status}`, cls: "otp-muted" });
      if (post.error) failure(card, new Error(post.error));
      if (post.batch_id) action(card.createDiv("otp-controls"), "Статус подборки", () => {
        new StatusDialog(this.app, this.api, [{ id: post.batch_id, path: post.source_file ?? "Текстовый пост" }]).open();
      });
    }
    for (const items of groups.values()) {
      const task = items.find((item) => item.kind === "poll") ?? items[0];
      const card = panel.createDiv("otp-card");
      card.createDiv({ text: task.text || kindName(task.kind), cls: "otp-post-text" });
      for (const item of items) {
        card.createDiv({ text: `${time(item.scheduled_at)} \xB7 ${kindName(item.kind)} \xB7 ID ${item.id}`, cls: "otp-muted" });
        if (item.error) failure(card, new Error(item.error));
      }
      if (!task.managed_id) continue;
      const managedId = task.managed_id;
      const controls = card.createDiv("otp-controls");
      if (task.kind === "poll" && task.batch_id && task.position != null && queue.replacing !== void 0) {
        const edit = action(controls, "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0432\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0443", async () => {
          const batchId = task.batch_id;
          const position = task.position;
          if (!batchId || position == null) return;
          edit.disabled = true;
          try {
            const batch = await this.api.batch(batchId);
            const quiz = batch.payload.tasks[position];
            if (current() && quiz && "question" in quiz) this.editPoll(channel, managedId, task, quiz, time, refresh);
          } catch (error) {
            if (current()) failure(card, error);
          } finally {
            edit.disabled = false;
          }
        });
        edit.disabled = items.some((item) => item.delete_requested);
      }
      const remove = action(controls, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0438\u0437 \u043E\u0442\u043B\u043E\u0436\u043A\u0438", async () => {
        const prompt = task.kind === "text" || task.kind === "rich" ? "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u044D\u0442\u043E\u0442 \u043F\u043E\u0441\u0442 \u0438\u0437 \u043E\u0442\u043B\u043E\u0436\u043A\u0438 \u043A\u0430\u043D\u0430\u043B\u0430?" : "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0438\u0437 \u043E\u0442\u043B\u043E\u0436\u043A\u0438 \u043A\u0430\u043D\u0430\u043B\u0430 \u0432\u043C\u0435\u0441\u0442\u0435 \u0441 \u043E\u0442\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0439 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u043E\u0439?";
        if (!await confirm(this.app, prompt, true) || !current()) return;
        remove.disabled = true;
        try {
          await this.api.removeTask(channel, managedId);
          if (current()) await refresh();
        } catch (error) {
          if (current()) failure(card, error);
        } finally {
          remove.disabled = false;
        }
      });
      remove.disabled = items.some((item) => item.delete_requested);
    }
  }
  editPoll(channel, managedId, message, task, time, refresh) {
    const api = this.api;
    this.openPollEditor({
      title: "Изменить отложенную викторину",
      description: `Новый опрос займёт место старого: ${time(message.scheduled_at)}. Заметка и остальные сообщения подборки не изменятся.`,
      task, save: fields => api.replacePoll(channel, managedId, message.id, fields), refresh,
    });
  }
  openPollEditor({ title, description, task, timezone, save, refresh }) {
    const queue = this;
    const draft = structuredClone(task);
    class PollEditor extends import_obsidian3.Modal {
      onOpen() {
        this.setTitle(title);
        this.modalEl.addClass("otp-publication-modal");
        this.contentEl.addClass("otp-dialog", "otp-publisher", "otp-poll-editor");
        const columns = this.contentEl.createDiv("otp-publication-columns");
        const body = columns.createDiv("otp-publication-scroll");
        const preview = columns.createDiv("otp-publication-preview");
        const footer = this.contentEl.createDiv("otp-publication-footer");
        body.createEl("p", { text: description });
        let date, start;
        if (timezone) {
          const initial = localFields(timezone);
          const timing = body.createDiv("otp-fields");
          date = labeled(timing, "Дата").createEl("input", { type: "date", value: initial.date });
          start = labeled(timing, "Время").createEl("input", { type: "time", value: initial.start });
        }
        const renderPreview = () => {
          preview.empty();
          preview.createEl("h3", { text: "Предпросмотр" });
          const card = preview.createDiv("otp-card");
          card.createEl("strong", { text: draft.question || "Вопрос викторины" });
          const options = card.createEl("ol");
          draft.options.forEach((option, i) => options.createEl("li", {
            text: i === draft.correct_index ? `${option} ✓` : option,
            cls: i === draft.correct_index ? "otp-correct" : undefined,
          }));
          card.createEl("p", { text: draft.explanation || "Пояснение к правильному ответу" });
        };
        quizFields(body.createDiv("otp-card"), draft, renderPreview);
        renderPreview();
        const feedback = footer.createDiv({ attr: { "aria-live": "polite" } });
        const button = action(footer, timezone ? "Запланировать копию" : "Подтвердить замену", async () => {
          feedback.empty();
          const problems = [];
          validateQuiz(draft, (_, message) => problems.push(message));
          if (timezone && (!date.value || !start.value)) problems.push("Укажите дату и время.");
          if (problems.length) {
            failure(feedback, new Error(problems.join("\n")));
            return;
          }
          button.disabled = true;
          body.inert = true;
          try {
            await save({ question: draft.question, options: [...draft.options],
              correct_index: draft.correct_index, explanation: draft.explanation },
              timezone ? { date: date.value, start: start.value } : undefined);
            this.close();
            if (queue.active) await refresh();
          } catch (error) {
            failure(feedback, error);
          } finally {
            button.disabled = false;
            body.inert = false;
          }
        }, true);
      }
      onClose() { this.contentEl.empty(); }
    }
    new PollEditor(this.app).open();
  }
};

// src/highlight.ts
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
var labels = {
  post: "\u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u043E\u0441\u0442",
  quiz: "\u0412\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0430",
  explanation: "\u041F\u043E\u044F\u0441\u043D\u0435\u043D\u0438\u0435 \u043A \u043E\u0442\u0432\u0435\u0442\u0443",
  condition: "\u0423\u0441\u043B\u043E\u0432\u0438\u0435 \u0437\u0430\u0434\u0430\u0447\u0438",
  code: "\u041A\u043E\u0434 \u043D\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0435",
  answer: "\u041E\u0442\u0432\u0435\u0442 \u0434\u043B\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E\u0439 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438"
};
var publicationHighlight = import_view.ViewPlugin.fromClass(class {
  decorations;
  constructor(view) {
    this.decorations = this.build(view);
  }
  update(update) {
    if (update.docChanged) this.decorations = this.build(update.view);
  }
  build(view) {
    const builder = new import_state.RangeSetBuilder();
    const markdown = view.state.doc.toString();
    const result = minusErrorNote(markdown) ?? recognizeNote(markdown);
    if (!("quizzes" in result) || result.quizzes.length) {
      for (const region of result.regions.sort((a, b) => a.from - b.from)) {
        builder.add(
          view.state.doc.line(region.from + 1).from,
          view.state.doc.line(region.from + 1).from,
          import_view.Decoration.line({ attributes: { class: `otp-source-${region.kind}`, title: labels[region.kind] } })
        );
      }
    }
    return builder.finish();
  }
}, { decorations: (value) => value.decorations });

// src/main.ts
var SECRET_ID = "obsidian-telegram-publisher-api";
var DEFAULTS = {
  tokenSecretId: SECRET_ID,
  loginSecretId: "busya-telegram-login",
  url: "http://127.0.0.1:8000",
  mobileUrl: "",
  channel: "",
  timezone: "Europe/Moscow",
  interval: 8,
  delay: 1,
  theme: "sand",
  images: true
};
var TelegramPublisher = class extends import_obsidian4.Plugin {
  data = { settings: { ...DEFAULTS }, batches: [] };
  lastNote = null;
  saveQueue = Promise.resolve();
  async onload() {
    const saved = this.store.publisher;
    this.data = { settings: { ...DEFAULTS, ...saved?.settings }, batches: saved?.batches ?? [] };
    if (!Array.isArray(this.data.settings.tokenServers)) {
      try { this.data.settings.tokenServers = this.trustedServers(); } catch { this.data.settings.tokenServers = []; }
    }
    this.lastNote = this.app.workspace.getActiveFile();
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      if (file?.extension === "md") this.lastNote = file;
    }));
    const publishLabel = "Запланировать публикацию…";
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file, source) => {
      if (source !== "more-options" || !(file instanceof import_obsidian4.TFile) || file.extension !== "md") return;
      menu.addItem(item => item.setTitle(publishLabel).setIcon("send").onClick(() => this.plan(false, undefined, file)));
    }));
    this.registerEditorExtension(publicationHighlight);
    this.registerView(QUEUE_VIEW, leaf => new QueueView(leaf, this));

    this.addRibbonIcon("calendar-clock", "\u041E\u0442\u043B\u043E\u0436\u043A\u0430 Telegram", () => void this.queue());
    this.addCommand({ id: "schedule-note", name: publishLabel, callback: () => this.plan() });
    this.addCommand({ id: "schedule-minus-error", name: "Telegram: \u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \xAB\u041C\u0438\u043D\u0443\u0441 \u043E\u0448\u0438\u0431\u043A\u0430\xBB", callback: () => this.plan(true) });
    this.addCommand({ id: "batch-status", name: "Telegram: \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0442\u0430\u0442\u0443\u0441 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0439", callback: () => this.status() });
    this.addCommand({ id: "channel-queue", name: "Telegram: \u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043E\u0442\u043B\u043E\u0436\u043A\u0443 \u043A\u0430\u043D\u0430\u043B\u0430", callback: () => this.queue() });
  }
  trustedServers() {
    const { url, mobileUrl } = this.data.settings;
    const list = [backendUrl(url)];
    if (mobileUrl.trim()) list.push(backendUrl(mobileUrl));
    return list;
  }
  serverBase() {
    const base = connectionUrl(this.data.settings.url, this.data.settings.mobileUrl, import_obsidian4.Platform.isMobile);
    const settings = this.data.settings;
    if (!Array.isArray(settings.tokenServers)) settings.tokenServers = this.trustedServers();
    if (!settings.tokenServers.includes(base)) {
      throw new Error("Адрес сервера изменился. Проверьте адрес и нажмите «Подтвердить адреса» в настройках Busya → Telegram.");
    }
    return base;
  }
  api() {
    const id = this.data.settings.tokenSecretId;
    const token = id && this.app.secretStorage.getSecret(id)?.trim();
    if (!token) {
      throw new Error("Выберите секрет Obsidian с токеном API в настройках Busya → Telegram.");
    }
    return new PublisherApi(this.serverBase(), token);
  }
  loginApi() {
    const id = this.data.settings.loginSecretId;
    const token = id && this.app.secretStorage.getSecret(id)?.trim();
    if (!token) {
      throw new Error("Выберите секрет Obsidian с TELEGRAM_LOGIN_TOKEN в настройках Busya → Telegram.");
    }
    return new PublisherApi(this.serverBase(), token);
  }
  persist() {
    this.saveQueue = this.saveQueue.catch(() => void 0).then(() => this.saveSection("publisher", this.data));
    return this.saveQueue;
  }
  async remember(batch, server) {
    const entry = { id: batch.id, path: batch.payload.source_file, server };
    this.data.batches = [entry, ...this.data.batches.filter((item) => item.id !== batch.id || item.server !== server)].slice(0, 100);
    await this.persist();
  }
  async plan(minusError = false, channel, source) {
    const file = source ?? this.app.workspace.getActiveFile() ?? this.lastNote;
    if (!(file instanceof import_obsidian4.TFile) || file.extension !== "md") {
      new import_obsidian4.Notice(minusError ? "\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0437\u0430\u043C\u0435\u0442\u043A\u0443 \u0441 \u0440\u0430\u0437\u0434\u0435\u043B\u043E\u043C \xAB\u041C\u0438\u043D\u0443\u0441 \u043E\u0448\u0438\u0431\u043A\u0430\xBB." : "\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 Markdown-\u0437\u0430\u043C\u0435\u0442\u043A\u0443 \u0441 \u0432\u0438\u043A\u0442\u043E\u0440\u0438\u043D\u0430\u043C\u0438.");
      return;
    }
    try {
      if (this.publicationModal?.sending) return;
      this.publicationModal?.close();
      this.publicationModal = new PublicationModal(this, file, minusError, channel);
      this.publicationModal.open();
    } catch (error) {
      new import_obsidian4.Notice(errorText(error));
    }
  }
  status() {
    try {
      const api = this.api();
      const path = this.app.workspace.getActiveFile()?.path;
      const batches = this.data.batches.filter((batch) => batch.server === api.base);
      if (!batches.length) {
        new import_obsidian4.Notice("\u041D\u0430 \u044D\u0442\u043E\u043C \u0441\u0435\u0440\u0432\u0435\u0440\u0435 \u0435\u0449\u0451 \u043D\u0435\u0442 \u043F\u043E\u0434\u0431\u043E\u0440\u043E\u043A, \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0445 \u0438\u0437 \u044D\u0442\u043E\u0433\u043E \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430 Obsidian.");
        return;
      }
      const ordered = [...batches.filter((batch) => batch.path === path), ...batches.filter((batch) => batch.path !== path)];
      new StatusDialog(this.app, api, ordered).open();
    } catch (error) {
      new import_obsidian4.Notice(errorText(error));
    }
  }
  async queue(channel) {
    const workspace = this.app.workspace;
    let opened;
    try {
      let leaf = workspace.getLeavesOfType(QUEUE_VIEW)[0];
      if (!leaf) {
        leaf = opened = workspace.getLeaf(import_obsidian4.Platform.isMobile ? "tab" : "window");
        await leaf.setViewState({ type: QUEUE_VIEW, active: true });
      }
      await workspace.revealLeaf(leaf);
      workspace.setActiveLeaf(leaf, { focus: true });
      leaf.view.containerEl.ownerDocument.defaultView?.focus();
      if (channel != null && leaf.view instanceof QueueView && channel !== leaf.view.channel) {
        await leaf.view.loadQueue(channel);
      }
    } catch (error) {
      opened?.detach();
      new import_obsidian4.Notice(errorText(error));
    }
  }
  onunload() {
    this.app.workspace.detachLeavesOfType(QUEUE_VIEW);
    this.publicationModal?.close();
    this.authQrModal?.close();
  }
};
class TelegramAuthQrModal extends import_obsidian4.Modal {
  constructor(publisher, api) {
    super(publisher.app);
    this.api = api;
  }

  onOpen() {
    this.titleEl.setText("Вход в Telegram по QR");
    this.contentEl.createEl("p", {text: "На телефоне откройте Telegram → Настройки → Устройства → Подключить устройство."});
    this.statusEl = this.contentEl.createEl("p", {attr: {role: "status"}});
    this.imageEl = this.contentEl.createEl("img", {cls: "busya-auth-qr", attr: {alt: "QR-код для входа в Telegram"}});
    this.imageEl.hidden = true;
    this.form = this.contentEl.createEl("form", {cls: "busya-login-form"});
    this.form.hidden = true;
    this.passwordEl = this.form.createEl("input", {type: "password", attr: {
      "aria-label": "Пароль двухэтапной аутентификации", placeholder: "Пароль 2FA", autocomplete: "off", required: "", maxlength: "1024"
    }});
    this.form.createEl("button", {type: "submit", text: "Подтвердить"});
    this.form.addEventListener("submit", event => {
      event.preventDefault();
      const password = this.passwordEl.value;
      this.passwordEl.value = "";
      this.form.hidden = true;
      this.statusEl.setText("Проверяем пароль…");
      void this.update(() => this.api.telegramLoginPassword(this.attempt, password));
    });
    this.retry = this.contentEl.createEl("button", {text: "Начать заново"});
    this.retry.addEventListener("click", () => void this.start());
    void this.start();
  }

  async start() {
    this.retry.hidden = true;
    this.statusEl.setText("Запрашиваем QR у сервера…");
    if (this.attempt) await this.api.cancelTelegramLogin(this.attempt).catch(() => {});
    if (!this.closed) await this.update(() => this.api.startTelegramLogin());
  }

  async update(request) {
    try {
      const login = await request();
      if (this.closed) {
        await this.api.cancelTelegramLogin(login.id).catch(() => {});
        return;
      }
      this.attempt = login.id;
      this.imageEl.hidden = login.status !== "scan";
      if (login.status === "scan") {
        const src = `data:image/png;base64,${login.png}`;
        if (this.imageEl.getAttribute("src") !== src) this.imageEl.src = src;
      } else {
        this.imageEl.removeAttribute("src");
      }
      const messages = {
        starting: "Запрашиваем QR у сервера…",
        scan: "Отсканируйте QR-код телефоном.",
        checking_password: "Проверяем пароль…",
        authorized: "Telegram авторизован. Worker подхватит сессию автоматически.",
        cancelled: "Вход отменён."
      };
      this.statusEl.setText(login.detail ?? messages[login.status] ?? "Вход не завершился.");
      this.form.hidden = login.status !== "password";
      if (login.status === "password") {
        this.passwordEl.focus();
      } else if (["starting", "scan", "checking_password"].includes(login.status)) {
        this.timer = window.setTimeout(() => void this.update(() => this.api.telegramLoginStatus(this.attempt)), 1500);
      } else {
        this.retry.hidden = login.status === "authorized";
      }
    } catch (error) {
      if (this.closed) return;
      this.imageEl.hidden = true;
      this.imageEl.removeAttribute("src");
      this.statusEl.setText(errorText(error));
      this.retry.hidden = false;
    }
  }

  onClose() {
    this.closed = true;
    window.clearTimeout(this.timer);
    if (this.attempt) void this.api.cancelTelegramLogin(this.attempt).catch(() => {});
    this.passwordEl.value = "";
    this.contentEl.empty();
  }
}
var PublisherSettings = class extends import_obsidian4.PluginSettingTab {
  constructor(publisher) {
    super(publisher.app, publisher);
    this.publisher = publisher;
  }
  publisher;
  display() {
    const root = this.containerEl;
    root.empty();
    const settings = this.publisher.data.settings;
    const persist = () => void this.publisher.persist().catch((error) => new import_obsidian4.Notice(errorText(error)));
    new import_obsidian4.Setting(root).setName("Отложка Telegram")
      .addButton(button => button.setButtonText("Открыть").onClick(() => this.publisher.queue()));
    new import_obsidian4.Setting(root).setName("\u0410\u0434\u0440\u0435\u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430").setDesc("HTTPS-\u0430\u0434\u0440\u0435\u0441 \u0438\u043B\u0438 http://127.0.0.1:8000 \u0447\u0435\u0440\u0435\u0437 SSH-\u0442\u0443\u043D\u043D\u0435\u043B\u044C.").addText((text) => {
      text.setValue(settings.url);
      text.inputEl.addEventListener("change", () => {
        try {
          settings.url = backendUrl(text.getValue());
          persist();
        } catch (error) {
          new import_obsidian4.Notice(errorText(error));
          text.setValue(settings.url);
        }
      });
    });
    new import_obsidian4.Setting(root).setName("\u0421\u0435\u0440\u0432\u0435\u0440 \u0434\u043B\u044F \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430").setDesc("\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0439 \u0441 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430 HTTPS-\u0430\u0434\u0440\u0435\u0441. \u0415\u0441\u043B\u0438 \u043F\u0443\u0441\u0442\u043E, \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F \u043E\u0441\u043D\u043E\u0432\u043D\u043E\u0439 \u0430\u0434\u0440\u0435\u0441. localhost \u0438 SSH-\u0442\u0443\u043D\u043D\u0435\u043B\u044C \u043A\u043E\u043C\u043F\u044C\u044E\u0442\u0435\u0440\u0430 \u043D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435 \u043D\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442.").addText((text) => {
      text.setPlaceholder("https://publisher.example.com").setValue(settings.mobileUrl);
      text.inputEl.type = "url";
      text.inputEl.autocapitalize = "off";
      text.inputEl.spellcheck = false;
      text.inputEl.addEventListener("change", () => {
        try {
          settings.mobileUrl = text.getValue().trim() ? connectionUrl(text.getValue(), "", true) : "";
          persist();
        } catch (error) {
          new import_obsidian4.Notice(errorText(error));
          text.setValue(settings.mobileUrl);
        }
      });
    });
    new import_obsidian4.Setting(root).setName("Токен API")
      .setDesc("Выберите или создайте секрет Obsidian с токеном BACKEND_API_TOKEN.")
      .addComponent(element => new import_obsidian4.SecretComponent(this.app, element)
        .setValue(settings.tokenSecretId)
        .onChange(value => {
          settings.tokenSecretId = value ?? "";
          persist();
        }));
    new import_obsidian4.Setting(root).setName("Доверенные адреса сервера")
      .setDesc("Если вы изменили адрес сервера, подтвердите, что на него можно отправлять токен API.")
      .addButton(button => button.setButtonText("Подтвердить адреса").onClick(async () => {
        try {
          settings.tokenServers = this.publisher.trustedServers();
          await this.publisher.persist();
          new import_obsidian4.Notice("Адреса сервера подтверждены.");
        } catch (error) {
          new import_obsidian4.Notice(errorText(error));
        }
      }));
    new import_obsidian4.Setting(root).setName("Токен входа в Telegram")
      .setDesc("Выберите секрет Obsidian со значением TELEGRAM_LOGIN_TOKEN.")
      .addComponent(element => new import_obsidian4.SecretComponent(this.app, element)
        .setValue(settings.loginSecretId)
        .onChange(value => {
          settings.loginSecretId = value ?? "";
          persist();
        }));
    new import_obsidian4.Setting(root).setName("Вход в Telegram по QR")
      .addButton(button => button.setButtonText("Войти по QR").onClick(() => {
        try {
          const modal = new TelegramAuthQrModal(this.publisher, this.publisher.loginApi());
          this.publisher.authQrModal = modal;
          modal.open();
        } catch (error) {
          new import_obsidian4.Notice(errorText(error));
        }
      }));
    new import_obsidian4.Setting(root).setName("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F").addButton((button) => button.setButtonText("\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C").onClick(async () => {
      button.setDisabled(true);
      try {
        const api = this.publisher.api();
        const [channels, status] = await Promise.all([api.channels(), api.status()]);
        const messages = {
          authorized: "Telegram \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u043E\u0432\u0430\u043D",
          unavailable: "Telegram \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D",
          worker_unavailable: "Worker \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u043B \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435",
          flood_wait: "Telegram \u043F\u0440\u043E\u0441\u0438\u0442 \u043F\u043E\u0434\u043E\u0436\u0434\u0430\u0442\u044C"
        };
        new import_obsidian4.Notice(`API \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. ${messages[status.status] ?? status.status}. \u041A\u0430\u043D\u0430\u043B\u043E\u0432: ${channels.length}.`, 7e3);
      } catch (error) {
        new import_obsidian4.Notice(errorText(error), 7e3);
      } finally {
        button.setDisabled(false);
      }
    }));
    new import_obsidian4.Setting(root).setName("\u041A\u0430\u043D\u0430\u043B \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E").setDesc("\u0427\u0438\u0441\u043B\u043E\u0432\u043E\u0439 ID \u0438\u043B\u0438 @username.").addText((text) => text.setValue(settings.channel).onChange((value) => {
      settings.channel = value.trim();
      persist();
    }));
    new import_obsidian4.Setting(root).setName("\u0427\u0430\u0441\u043E\u0432\u043E\u0439 \u043F\u043E\u044F\u0441").setDesc("\u041D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, Europe/Moscow.").addText((text) => {
      text.setValue(settings.timezone);
      text.inputEl.addEventListener("change", () => {
        const zone = text.getValue().trim();
        try {
          localFields(zone);
          settings.timezone = zone;
          persist();
        } catch {
          new import_obsidian4.Notice("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0447\u0430\u0441\u043E\u0432\u043E\u0439 \u043F\u043E\u044F\u0441 IANA.");
          text.setValue(settings.timezone);
        }
      });
    });
    for (const [key, label] of [["interval", "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B \u043C\u0435\u0436\u0434\u0443 \u0437\u0430\u0434\u0430\u043D\u0438\u044F\u043C\u0438, \u043C\u0438\u043D"], ["delay", "\u0417\u0430\u0434\u0435\u0440\u0436\u043A\u0430 \u043F\u043E\u0441\u043B\u0435 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F, \u043C\u0438\u043D"]]) {
      new import_obsidian4.Setting(root).setName(label).addText((text) => {
        text.inputEl.type = "number";
        text.setValue(String(settings[key]));
        text.inputEl.addEventListener("change", () => {
          const number = text.inputEl.valueAsNumber;
          if (!Number.isInteger(number) || number < 1 || number > 1440) {
            new import_obsidian4.Notice("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0446\u0435\u043B\u043E\u0435 \u0447\u0438\u0441\u043B\u043E \u043C\u0438\u043D\u0443\u0442 \u043E\u0442 1 \u0434\u043E 1440.");
            text.setValue(String(settings[key]));
            return;
          }
          settings[key] = number;
          persist();
        });
      });
    }
    new import_obsidian4.Setting(root).setName("\u0422\u0435\u043C\u0430 PNG").addDropdown((dropdown) => dropdown.addOptions(themeNames).setValue(settings.theme).onChange((value) => {
      settings.theme = value;
      persist();
    }));
    new import_obsidian4.Setting(root).setName("\u0418\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u0432 \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0435").addToggle((toggle) => toggle.setValue(settings.images).onChange((value) => {
      settings.images = value;
      persist();
    }));
  }
};

'use strict';

const { ItemView, Modal, Notice, Plugin, PluginSettingTab, SecretComponent, Setting, getFrontMatterInfo, parseYaml, requestUrl, setIcon } = require('obsidian');

const VIEW = 'busya-forecast';
const API = 'https://busya.gelsemium.xyz/api/payroll/';
const PAGE_SIZE = 100;
const TZ = 'Europe/Moscow';
const DEFAULT_WEEKLY_SHIFT_HOURS = 18;
const ESTIMATED_SHIFT_HOURS = 3;
const ZERO = { shifts: 0, publications: 0, shift_amount: 0, publication_amount: 0, design_amount: 0, adjustments: 0, total: 0 };
const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 2
});
const decimal = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const postDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const moscowDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: TZ });

function currentMonth(now = new Date()) {
  const parts = moscowDate.formatToParts(now);
  return parts.find(part => part.type === 'year').value + '-' + parts.find(part => part.type === 'month').value;
}

function previousMonths(month) {
  const [year, number] = month.split('-').map(Number);
  return [1, 2, 3].map(offset => new Date(Date.UTC(year, number - 1 - offset, 1)).toISOString().slice(0, 7));
}

function complete(period) {
  return period.status === 'closed' || (Boolean(period.calculated_at) && period.errors === '[]');
}

function normalizedName(value) {
  return String(value).normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
}

function validWeeklyShiftHours(value) {
  return Number.isFinite(value) && value >= 0 && value <= 7 * 24;
}

function calculateShifts(month, actual, history, weeklyShiftHours) {
  const [year, number] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const plannedHours = days * weeklyShiftHours / 7;
  const remainingHours = Math.max(0, plannedHours - actual.shiftHours);
  const samples = history.some(item => item.shiftHours > 0) ? history : [actual];
  const hours = samples.reduce((sum, item) => sum + item.shiftHours, 0);
  const shiftAmount = samples.reduce((sum, item) => sum + item.shift_amount, 0);
  const hourlyRate = hours ? shiftAmount / hours : null;
  const projectedAmount = hourlyRate === null && remainingHours > 0
    ? null
    : Math.round(remainingHours * (hourlyRate ?? 0));

  return { plannedHours, hourlyRate, remainingHours, projectedAmount,
    estimatedHours: actual.estimatedHours || (remainingHours > 0 && samples.some(item => item.estimatedHours)) };
}

async function get(token, path) {
  let response;
  try {
    response = await requestUrl({
      url: API + path,
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token },
      throw: false
    });
  } catch {
    throw new Error('Не удалось подключиться к Busya. Проверь соединение и попробуй ещё раз.');
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error('Busya отклонила доступ. Проверь токен зарплатного API и права его владельца.');
  }
  if (response.status !== 200) {
    const error = new Error('Busya вернула ошибку ' + response.status + '.');
    error.status = response.status;
    throw error;
  }
  try {
    return response.json;
  } catch {
    throw new Error('Busya вернула неожиданный ответ.');
  }
}

async function rows(token, path, stopAfter) {
  const items = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { items: page } = await get(token, path + '?limit=' + PAGE_SIZE + '&offset=' + offset);
    if (!Array.isArray(page)) throw new Error('Busya вернула неожиданный ответ.');
    items.push(...page);
    if (page.length < PAGE_SIZE || page.some(item => stopAfter?.(item))) return items;
  }
}

async function loadMonth(token, month, employee, period) {
  try {
    const forecast = await get(token, month + '/forecast?employee_id=' + encodeURIComponent(employee.id));
    if (!Array.isArray(forecast.items) || !Array.isArray(forecast.issues)) {
      throw new Error('Неожиданный ответ прогноза');
    }
    const planIssues = forecast.issues.filter(issue => !issue.startsWith('Дубликат публикации:'));
    return { current: forecast.period, actual: forecast.actual ?? ZERO, plan: forecast.items, planIssues };
  } catch (error) {
    const entries = await rows(token, month + '/summary', entry => entry.user_id === employee.id);
    const planError = error.status === 404
      ? 'Для прогноза по постам нужно обновить Busya.'
      : 'План публикаций недоступен. Попробуй обновить позже.';
    return { current: period, actual: entries.find(entry => entry.user_id === employee.id) ?? ZERO,
      plan: [], planIssues: [planError], planUnavailable: true };
  }
}

function paidShiftHours(shift) {
  try {
    const detail = typeof shift.detail === 'string' ? JSON.parse(shift.detail) : shift.detail;
    const hours = detail.rate_unit === 'hour'
      ? Number(detail.quantity ?? NaN)
      : Number(detail.end) - Number(detail.start);
    return Number.isFinite(hours) && hours >= 0 && hours <= 24 ? hours : null;
  } catch {
    return null;
  }
}

async function withShiftHours(token, month, employee, summary) {
  if (!summary.shifts) return { ...summary, shiftHours: 0 };
  const estimate = { ...summary, shiftHours: summary.shifts * ESTIMATED_SHIFT_HOURS, estimatedHours: true };
  try {
    const shifts = (await rows(token, month + '/shifts')).filter(shift => shift.user_id === employee.id);
    if (shifts.length !== summary.shifts) return estimate;
    const hours = shifts.map(paidShiftHours);
    return {
      ...summary,
      shiftHours: hours.reduce((sum, value) => sum + (value ?? ESTIMATED_SHIFT_HOURS), 0),
      estimatedHours: hours.includes(null)
    };
  } catch {
    return estimate;
  }
}

async function loadForecast(token, employeeName, month, weeklyShiftHours) {
  const candidates = previousMonths(month);
  const [employees, periods] = await Promise.all([
    rows(token, month + '/employees'),
    rows(token, 'periods', period => period.month <= candidates.at(-1))
  ]);
  const matching = employees.filter(item => normalizedName(item.name) === normalizedName(employeeName));
  if (matching.length !== 1) throw new Error('Укажи однозначное имя из листа «Сотрудники» в настройках плагина.');
  const employee = matching[0];
  const period = periods.find(item => item.month === month);
  const historyMonths = candidates.filter(candidate => periods.some(item => item.month === candidate && complete(item)));
  const [data, history] = await Promise.all([
    loadMonth(token, month, employee, period).then(async data => ({
      ...data,
      actual: data.current?.status === 'closed'
        ? data.actual
        : await withShiftHours(token, month, employee, data.actual)
    })),
    Promise.all(historyMonths.map(async previous => {
      const entries = await rows(token, previous + '/summary', entry => entry.user_id === employee.id);
      return withShiftHours(token, previous, employee, entries.find(entry => entry.user_id === employee.id) ?? ZERO);
    }))
  ]);
  if (data.current?.status === 'closed') return data;
  return { ...data, weeklyShiftHours, ...calculateShifts(month, data.actual, history, weeklyShiftHours) };
}

function money(kopecks) {
  return rubles.format(Math.round(kopecks) / 100);
}

function labelMonth(month) {
  return monthLabel.formatToParts(new Date(month + '-01T00:00:00Z'))
    .filter(part => part.type !== 'literal').map(part => part.value).join(' ');
}

class ForecastView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.requestId = 0;
  }

  getViewType() { return VIEW; }
  getDisplayText() { return 'Прогноз дохода КП'; }
  getIcon() { return 'wallet'; }

  async onOpen() {
    void this.refresh();
  }

  async onClose() {
    this.requestId++;
    this.contentEl.empty();
  }

  async refresh() {
    const requestId = ++this.requestId;
    const root = this.contentEl;
    const month = currentMonth();
    root.empty();
    root.addClass('busya-income');
    root.classList.toggle('busya-income-sidebar', this.leaf.getRoot() === this.app.workspace.rightSplit);
    const header = root.createDiv({ cls: 'busya-income-header' });
    header.createEl('h2', { text: labelMonth(month) });
    const button = header.createEl('button', { cls: 'busya-income-refresh', attr: { type: 'button' } });
    setIcon(button.createSpan(), 'refresh-cw');
    button.createSpan({ text: 'Обновить' });
    button.addEventListener('click', () => void this.refresh());
    const content = root.createDiv();
    const { employeeName, secretId, weeklyShiftHours } = this.plugin.settings;
    const token = secretId && this.app.secretStorage.getSecret(secretId)?.trim();
    if (!employeeName || !token) {
      content.createEl('p', { text: 'В настройках «Прогноз дохода КП» укажи своё имя из бухгалтерии и выбери секрет с токеном Busya.' });
      return;
    }

    button.disabled = true;
    content.createEl('p', { text: 'Загружаю начисления и план публикаций…', attr: { role: 'status' } });
    try {
      const data = await loadForecast(token, employeeName, month, weeklyShiftHours);
      if (requestId !== this.requestId) return;
      content.empty();
      this.renderForecast(content, data);
    } catch (error) {
      if (requestId !== this.requestId) return;
      content.empty();
      content.createEl('p', { text: error instanceof Error ? error.message : 'Не удалось загрузить прогноз.', attr: { role: 'alert' } });
    } finally {
      button.disabled = false;
    }
  }

  renderForecast(content, data) {
    const { actual, current, weeklyShiftHours, plannedHours, hourlyRate, remainingHours,
      projectedAmount, estimatedHours, plan, planIssues, planUnavailable } = data;
    const closed = current?.status === 'closed';
    const unpriced = plan.filter(post => post.amount === null).length;
    const planAmount = plan.reduce((sum, post) => sum + (post.amount ?? 0), 0);
    const expectedAmount = (projectedAmount ?? 0) + planAmount;
    const partial = !closed && (projectedAmount === null || unpriced > 0 || planIssues.length > 0 || !complete(current ?? {}));
    const total = actual.total + (closed ? 0 : expectedAmount);

    const hero = content.createDiv({ cls: 'busya-income-hero' });
    hero.createDiv({ text: closed ? 'Итог за месяц' : partial ? 'Частичный прогноз' : 'К концу месяца',
      cls: 'busya-income-kicker' });
    hero.createDiv({ text: money(total), cls: 'busya-income-total' });
    if (!closed && !partial) {
      hero.createDiv({ text: 'Если выпустить все посты по плану', cls: 'busya-income-caption' });
    }

    const grid = content.createDiv({ cls: 'busya-income-grid' });
    const actualRows = [
      ['Смены', actual.shifts, actual.shift_amount],
      ['Публикации', actual.publications, actual.publication_amount],
      ['Допработы и корректировки', null, actual.adjustments]
    ];
    if (actual.design_amount) actualRows.push(['Дизайн', null, actual.design_amount]);
    this.renderPanel(grid, 'Начислено', actual.total, actualRows);

    if (!closed) {
      const planRows = [['Оставшиеся часы смен', remainingHours, projectedAmount],
        ['Публикации к начислению', planUnavailable ? null : plan.length, planUnavailable ? null : planAmount]];
      const panel = this.renderPanel(grid, 'Ожидается', expectedAmount, planRows);
      const rate = hourlyRate === null ? '' : ' · ' + money(hourlyRate) + ' в час';
      panel.createDiv({ text: decimal.format(weeklyShiftHours) + ' ч в неделю · ' + decimal.format(plannedHours) + ' ч за месяц' + rate,
        cls: 'busya-income-caption' });
      if (plan.length) this.renderPlan(content, plan);
      const notes = [...planIssues];
      if (estimatedHours) notes.push('Если длительность смены недоступна, для прогноза используется оценка 3 часа.');
      if (projectedAmount === null) notes.push('Пока нет начисленных часов смен для оценки оплаты за час.');
      if (unpriced) notes.push('Постов без рассчитанной суммы: ' + unpriced + '. Причины указаны в списке.');
      if (!complete(current ?? {})) notes.push('Busya ещё не завершила расчёт за текущий месяц.');
      if (notes.length) {
        const notice = content.createEl('ul', { cls: 'busya-income-notes' });
        notes.forEach(note => notice.createEl('li', { text: note }));
      }
    }
  }

  renderPanel(parent, label, total, rows) {
    const panel = parent.createEl('section', { cls: 'busya-income-panel' });
    const heading = panel.createDiv({ cls: 'busya-income-panel-heading' });
    heading.createEl('h3', { text: label });
    heading.createEl('strong', { text: money(total) });
    const list = panel.createEl('dl', { cls: 'busya-income-breakdown' });
    for (const [name, count, amount] of rows) {
      const term = list.createEl('dt', { text: name });
      if (count != null) term.createSpan({ text: decimal.format(count), cls: 'busya-income-count' });
      list.createEl('dd', { text: amount === null ? '—' : money(amount) });
    }
    return panel;
  }

  renderPlan(parent, plan) {
    const details = parent.createEl('details', { cls: 'busya-income-plan' });
    const summary = details.createEl('summary', { text: 'Публикации к начислению' });
    summary.createSpan({ text: String(plan.length), cls: 'busya-income-count' });
    const list = details.createEl('ul');
    for (const post of plan) {
      const row = list.createEl('li');
      const description = row.createDiv({ cls: 'busya-income-post' });
      description.createEl('strong', { text: post.title || post.category || 'Без темы' });
      const date = postDate.format(new Date(post.date + 'T00:00:00Z'));
      const info = [date, post.channel, post.category, post.posted ? 'Отмечен в КП' : 'Запланирован'];
      description.createDiv({ text: info.filter(Boolean).join(' · '), cls: 'busya-income-caption' });
      if (post.issue) description.createDiv({ text: post.issue, cls: 'busya-income-caption' });
      row.createSpan({ text: post.amount === null ? '—' : money(post.amount), cls: 'busya-income-post-amount' });
    }
  }
}

const KP_ORIGIN = new URL(API).origin;
const KP_SESSION_ID = 'busya-kp-session';
const KP_PROJECT = '06 Проекты/Информатик БУ';
const KP_BOARD = KP_PROJECT + '/Доска.md';
const KP_RUSSIAN_MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const KP_CHANNELS = {
  'ЕГЭ': {
    note: 'Канал ЕГЭ',
    background: 'Win95: рабочий стол / Paint / блокнот',
    voice: 'Голос БУ: без лишнего форматирования, полотен, пафоса и мимишности; стикеры только разрешённые; мемы — через старшего куратора.'
  },
  'ОГЭ': { note: 'Канал ОГЭ', background: 'бумажная текстура, логотип сверху, `@oge_s_mane` снизу' },
  'Разборы': { note: 'Канал разборов', background: 'светлый лист, логотип сверху, `inf shkolkovo` снизу' }
};

class KpSessionExpired extends Error {
  constructor() {
    super('Сессия КП истекла или доступ закрыт. Войди через Telegram ещё раз.');
  }
}

async function kpRequest(path, cookie, method = 'GET') {
  const headers = cookie ? { Cookie: cookie } : {};
  // На iOS встроенный браузер может подставить локальный Origin, который КП отклоняет.
  if (method === 'POST' && path === '/login/start') {
    headers.Origin = KP_ORIGIN;
    headers.Referer = KP_ORIGIN + '/login';
  }
  let response;
  try {
    response = await requestUrl({
      url: KP_ORIGIN + path, method, headers, throw: false
    });
  } catch {
    throw new Error('Не удалось подключиться к сайту КП.');
  }
  if (cookie?.startsWith('plan_session=') && [401, 403].includes(response.status)) throw new KpSessionExpired();
  if (response.status !== 200) throw new Error('Сайт КП ответил ошибкой ' + response.status + '.');
  return response;
}

function kpCookie(response, name) {
  const header = Object.entries(response.headers).find(([key]) => key.toLowerCase() === 'set-cookie')?.[1];
  return String(header ?? '').match(new RegExp('(?:^|[,;]\\s*)(' + name + '=[A-Za-z0-9_-]+)(?:;|,|$)'))?.[1];
}

function kpHtml(response) {
  return new DOMParser().parseFromString(response.text, 'text/html');
}

function kpMonths(first, last) {
  const valid = value => /^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/.test(value);
  if (!valid(first) || !valid(last) || first > last) throw new Error('Укажи период в формате ГГГГ-ММ.');
  const months = [];
  const cursor = new Date(first + '-01T00:00:00Z');
  while (cursor.toISOString().slice(0, 7) <= last) {
    months.push(cursor.toISOString().slice(0, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    if (cursor.getUTCFullYear() > 9999) break;
  }
  return months;
}

function kpDay(text, reference) {
  const match = text?.match(/\b(\d{1,2})\s+([а-яё]+)/i);
  if (!match) return '';
  const month = KP_RUSSIAN_MONTHS.indexOf(match[2].toLowerCase());
  if (month < 0) return '';
  const year = Number(reference.slice(0, 4));
  const day = Number(match[1]);
  const candidates = [year, year - 1, year + 1]
    .map(value => new Date(Date.UTC(value, month, day)))
    .filter(date => date.getUTCMonth() === month);
  const target = Date.parse(reference);
  candidates.sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  return candidates[0]?.toISOString().slice(0, 10) ?? '';
}

function kpCalendarPosts(html, month) {
  const filter = html.querySelector('select[name="who"]');
  if (!filter) throw new KpSessionExpired();
  if (filter.value !== 'me') {
    throw new Error('Укажи своё имя в настройках сайта КП, чтобы он показал «Мои посты».');
  }
  const posts = [];
  for (const day of html.querySelectorAll('.agenda .aday')) {
    const date = kpDay(day.querySelector('h3')?.textContent, month + '-15');
    const events = day.querySelectorAll('a.k-publish[data-post]');
    if (!events.length) continue;
    if (!date.startsWith(month + '-')) throw new Error('Не удалось прочитать дату публикации в календаре КП.');
    for (const event of events) {
      const id = event.dataset.post;
      if (/^[1-9]\d*$/.test(id)) posts.push({ id, date });
    }
  }
  return posts;
}

function kpParsePost(html, entry) {
  const { id, date } = entry;
  const post = html.querySelector('.post[data-post-id="' + id + '"]');
  if (!post) throw new Error('Не удалось прочитать карточку КП № ' + id + '.');
  if (![...post.querySelectorAll('.people div.me dt')]
    .some(term => term.textContent.trim() === 'Копирайтер') || post.querySelector('.post-tags .warn')) return null;
  const value = selector => post.querySelector(selector)?.textContent.trim() ?? '';
  const channel = value('.post-tags .tag');
  if (!Object.hasOwn(KP_CHANNELS, channel)) throw new Error('Неизвестный канал в карточке КП № ' + id + '.');
  const deadline = key => post.querySelector('input[name="' + key + '"]')?.value
    || kpDay(value('.deadlines .k-' + key + ' + .dl-date'), date);
  const sheet = post.querySelector('.post-head a.small')?.getAttribute('href') ?? '';
  const source = KP_ORIGIN + '/post/' + id;
  return {
    id, source, date, channel, topic: value('.post-head h2'), rubric: value('.post-tags .tag:nth-child(2)'),
    time: value('.post-when').match(/^.*?\d{1,2}\s+[а-яё]+,\s*(.+)$/i)?.[1] ?? '',
    designer: [...post.querySelectorAll('.people dt')].find(term => term.textContent.trim() === 'Дизайнер')
      ?.nextElementSibling?.textContent.trim() ?? '',
    brief: value('.tz-block .tz'),
    attachments: [...post.querySelectorAll('.tz-photos a')].map(link => link.getAttribute('href'))
      .filter(path => new RegExp('^/post/' + id + '/tz/[0-9]+$').test(path)),
    sheet: /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+\/edit#gid=\d+&range=[A-Z]+\d+$/i.test(sheet) ? sheet : '',
    deadlineTz: deadline('deadline_tz'),
    deadlineText: deadline('deadline_text'),
    checked: new Set([...post.querySelectorAll('input[data-check][checked]')].map(input => input.dataset.check))
  };
}

function kpTemplate(template) {
  const body = template.replace(/\r\n/g, '\n').replace(/^\s*<%\*[\s\S]*?-%>\s*/, '');
  const slots = new Set([
    'yamlTitle', 'tp.date.now("YYYY-MM-DD")', 'channel', 'rubric',
    'rateItem ? yaml(rateItem.name) : ""', 'rateItem?.rate ?? ""', 'CHANNEL_NOTE[channel]',
    'rubric ? " · [[" + rubric + "]]" : ""', 'BACKGROUND[channel]', 'VOICE[channel]',
    'hashtag ? "`" + hashtag + "`" : ""',
    'extra.map(t => "- [ ] " + t).join("\\n") + (extra.length ? "\\n" : "")'
  ]);
  if (!/^---\r?\n/.test(body) || !/^> \[!note\] ТЗ из таблицы\r?$/m.test(body)
    || /<%/.test(body.replace(/<%\s*([\s\S]*?)\s*%>/g, (tag, key) => slots.has(key) ? '' : tag))) {
    throw new Error('Формат шаблона поста изменился. Проверь шаблон, указанный в настройках доски.');
  }
  return body;
}

const KP_BRIEF = /^> \[!note\] ТЗ из таблицы(?:\r?\n>[^\r\n]*)*/m;

function kpBrief(post) {
  const details = [
    '**Тема в таблице:** ' + post.topic.replace(/\s+/g, ' '),
    '**Выход:** ' + [post.date, post.time].filter(Boolean).join(' '),
    '**Дизайн:** ' + post.designer.replace(/\s+/g, ' '),
    '[Карточка в КП](' + post.source + ')' + (post.sheet ? ' · [Ячейка в таблице](' + post.sheet + ')' : ''),
    '',
    post.brief || 'ТЗ в таблице не заполнено.',
    ...post.attachments.map((path, index) => '[Картинка ТЗ ' + (index + 1) + '](' + KP_ORIGIN + path + ')')
  ];
  return '> [!note] ТЗ из таблицы\n' + details.join('\n').split(/\r?\n/).map(line => '> ' + line).join('\n');
}

function kpTitle(vault, folder, post, file) {
  const clean = value => value.replace(/[\s\\/:*?"<>|\[\]#^\u0000-\u001f]+/g, ' ').trim().replace(/[. ]+$/, '');
  const rubric = clean(post.rubric) || 'Пост';
  const topic = clean(post.topic);
  const encoder = new TextEncoder();
  for (let index = 0; ; index++) {
    const suffix = index ? ' (' + post.date + ' · КП ' + post.id + (index > 1 ? ' · ' + (index - 1) : '') + ')' : '';
    // Keep the channel and collision suffix even for long Cyrillic filenames.
    const tail = ' — ' + post.channel + suffix;
    const budget = 255 - encoder.encode(tail + '.md').length;
    let prefix = '';
    let bytes = 0;
    for (const char of [rubric, topic].filter(Boolean).join(' — ')) {
      bytes += encoder.encode(char).length;
      if (bytes > budget) break;
      prefix += char;
    }
    const title = prefix.trimEnd() + tail;
    const existing = vault.getAbstractFileByPath(folder + '/' + title + '.md');
    if (!existing || existing === file) return title;
  }
}

function kpRubric(post) {
  return post.rubric.replace(/[\[\]#|^\r\n]/g, ' ').trim();
}

function kpRenderNote(template, post, title) {
  const channel = KP_CHANNELS[post.channel];
  const rubric = kpRubric(post);
  const extra = [];
  if (['Бустер инфы', 'Теория ОГЭ'].includes(rubric)) extra.push('Сверено с материалом вебинаров, противоречий нет');
  if (rubric === 'Про курс' && post.channel !== 'Разборы') extra.push('Есть ссылка на покупку курса');
  if (['Викторина', 'Минус ошибка'].includes(rubric)) extra.push('Учтён комментарий в ячейке таблицы (сколько заданий, перерывы, время ответов)');
  const hashtags = {
    'Советы': 'советы', 'ИТ-направления': 'ит_направления', 'Будь в теме': 'будь_в_теме',
    'Викторина': 'викторина', 'Минус ошибка': 'минус_ошибка', 'Бустер инфы': 'бустер_инфы',
    'Про курс': post.channel === 'ЕГЭ' ? 'ламповый_курс' : 'про_курс'
  };
  const hashtag = post.channel !== 'Разборы' && Object.hasOwn(hashtags, rubric) ? hashtags[rubric] : '';
  const substitutions = {
    'yamlTitle': JSON.stringify(title),
    'tp.date.now("YYYY-MM-DD")': new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date()),
    'channel': post.channel, 'rubric': rubric ? JSON.stringify(rubric) : '',
    'rateItem ? yaml(rateItem.name) : ""': '', 'rateItem?.rate ?? ""': '',
    'CHANNEL_NOTE[channel]': channel.note, 'rubric ? " · [[" + rubric + "]]" : ""': rubric ? ' · [[' + rubric + ']]' : '',
    'BACKGROUND[channel]': channel.background, 'VOICE[channel]': channel.voice ?? 'Голос Мани, можно красиво оформлять.',
    'hashtag ? "`" + hashtag + "`" : ""': hashtag ? '`#' + hashtag + '`' : '',
    'extra.map(t => "- [ ] " + t).join("\\n") + (extra.length ? "\\n" : "")': extra.map(item => '- [ ] ' + item + '\n').join('')
  };
  return template
    .replace(/<%\s*([\s\S]*?)\s*%>/g, (_tag, key) => substitutions[key])
    .replace(/^deadline_tz:[ \t]*$/m, 'deadline_tz: ' + post.deadlineTz)
    .replace(/^deadline_text:[ \t]*$/m, 'deadline_text: ' + post.deadlineText)
    .replace(/^publish_date:[ \t]*$/m, 'publish_date: ' + post.date + '\nkp_url: ' + JSON.stringify(post.source))
    .replace(KP_BRIEF, () => kpBrief(post));
}

async function kpUpdateNote(app, note, post, title) {
  const { file, fields } = note;
  const values = {
    title, kp_url: post.source, channel: post.channel, rubric: kpRubric(post),
    publish_date: post.date, deadline_tz: post.deadlineTz, deadline_text: post.deadlineText
  };
  const changes = Object.entries(values).filter(([key, value]) => {
    const old = fields[key];
    return (old instanceof Date ? old.toISOString().slice(0, 10) : old ?? '') !== value;
  });
  if (changes.length) {
    await app.fileManager.processFrontMatter(file, data => {
      for (const [key, value] of changes) data[key] = value || null;
    });
  }
  const brief = kpBrief(post);
  if (note.brief === brief) return changes.length > 0;
  await app.vault.process(file, raw => {
    const start = getFrontMatterInfo(raw).contentStart;
    const body = raw.slice(start);
    const nl = raw.includes('\r\n') ? '\r\n' : '\n';
    const block = brief.replace(/\n/g, nl);
    return raw.slice(0, start) + (KP_BRIEF.test(body)
      ? body.replace(KP_BRIEF, () => block) : block + nl + nl + body);
  });
  return true;
}

function kpBoardSections(content) {
  const lines = content.split(/\r?\n/);
  const settings = lines.findIndex(line => /^%% kanban:settings\s*$/.test(line));
  const headings = [];
  for (let index = 0; index < (settings < 0 ? lines.length : settings); index++) {
    if (/^##\s/.test(lines[index])) headings.push(index);
  }
  const end = settings < 0 ? lines.length : settings;
  const sections = headings.map((start, index) => ({
    name: lines[start].slice(3).trim(), start, end: headings[index + 1] ?? end
  }));
  return { lines, sections };
}

const KP_QUEUE = /Бэклог|В\s+очереди/i;

function kpLane(sections, post) {
  const pattern = post.checked.has('posted_tg') ? /Опубликован/i
    : post.checked.has('text_checked') && (!post.deadlineTz || post.checked.has('design_checked')) ? /Готовы/i
    : [...post.checked].some(key => /^(?:tz_|text_|design_)/.test(key)) ? /ТЗ и дизайн/i : KP_QUEUE;
  return sections.find(section => pattern.test(section.name)) ?? sections.find(section => KP_QUEUE.test(section.name));
}

function kpLegacyMatch(note, post) {
  const { fields, topic } = note;
  if (fields.kp_url || fields.channel !== post.channel) return false;
  const date = fields.publish_date instanceof Date ? fields.publish_date.toISOString().slice(0, 10) : String(fields.publish_date);
  if (date !== post.date) return false;
  const titleKey = value => normalizedName(value).replace(/^(?:огэ|егэ|разборы)\s*[-—–]\s*/, '');
  const expected = titleKey(post.topic);
  if ([fields.title, note.file.basename].some(value => value && titleKey(value) === expected)) return true;
  return Boolean(topic && titleKey(topic) === expected
    && (!fields.rubric || !post.rubric || normalizedName(fields.rubric) === normalizedName(post.rubric)));
}

async function kpImport(app, posts) {
  const { vault, metadataCache } = app;
  const board = vault.getFileByPath(KP_BOARD);
  if (!board) throw new Error('В хранилище не найдена доска «Информатик БУ/Доска.md».');
  const currentBoard = await vault.read(board);
  let settings;
  try {
    const raw = currentBoard.match(/^%% kanban:settings\r?\n```[^\n]*\n([\s\S]*?)\r?\n```/m)?.[1];
    settings = JSON.parse(raw ?? '{}');
  } catch { throw new Error('Не удалось прочитать настройки Kanban в «Доска.md».'); }
  const folder = settings['new-note-folder'] || KP_PROJECT + '/Посты';
  const templateFile = vault.getFileByPath(settings['new-note-template'] || 'System/Templates/Пост Информатик БУ.md');
  if (!templateFile || !vault.getFolderByPath(folder)) {
    throw new Error('Проверь папку новых заметок и шаблон в настройках доски.');
  }
  if (!kpBoardSections(currentBoard).sections.some(section => KP_QUEUE.test(section.name))) {
    throw new Error('На доске нужна колонка «В очереди» или «Бэклог».');
  }
  const template = kpTemplate(await vault.read(templateFile));
  const notes = [];
  for (const file of vault.getMarkdownFiles()) {
    if (!file.path.startsWith(folder + '/')) continue;
    const raw = await vault.read(file);
    const info = getFrontMatterInfo(raw);
    let fields;
    try { fields = info.exists ? parseYaml(info.frontmatter) : null; } catch { continue; }
    if (!fields || typeof fields !== 'object') continue;
    const topic = raw.match(/^>\s*\*\*Тема в таблице:\*\*\s*(.+)$/m)?.[1];
    const brief = raw.slice(info.contentStart).match(KP_BRIEF)?.[0].replace(/\r\n/g, '\n');
    notes.push({ file, fields, topic, brief });
  }
  const bySource = new Map();
  for (const note of notes) {
    const url = note.fields.kp_url;
    if (url) bySource.set(url, bySource.has(url) ? null : note);
  }
  const matches = posts.map(post => bySource.has(post.source) ? [] : notes.filter(note => kpLegacyMatch(note, post)));
  const matchCount = new Map();
  for (const candidates of matches) {
    for (const note of candidates) matchCount.set(note.file.path, (matchCount.get(note.file.path) ?? 0) + 1);
  }
  let created = 0;
  let updated = 0;
  let added = 0;
  const ambiguous = [];
  const cards = [];
  // Obsidian may rewrite link targets on rename, but leave their display names intact.
  const resolve = target => metadataCache.getFirstLinkpathDest(target, board.path)
    ?? vault.getFileByPath(target.replace(/\.md$/, '') + '.md')
    ?? vault.getFileByPath(folder + '/' + target.replace(/\.md$/, '') + '.md');
  const links = /\[\[([^\]|#]+)(#[^\]|]*)?(?:\|([^\]]*))?\]\]/g;
  const previous = new Map();
  for (const [, target] of currentBoard.matchAll(links)) previous.set(target, resolve(target));
  for (const [index, post] of posts.entries()) {
    let note = bySource.get(post.source);
    const candidates = matches[index];
    if (note === null) {
      ambiguous.push(post.id);
      continue;
    }
    if (!note && candidates.length) {
      if (candidates.length !== 1 || matchCount.get(candidates[0].file.path) !== 1) {
        ambiguous.push(post.id);
        continue;
      }
      note = candidates[0];
    }
    let file = note?.file;
    const dir = file ? file.path.slice(0, file.path.lastIndexOf('/')) : folder;
    const title = kpTitle(vault, dir, post, file);
    const path = dir + '/' + title + '.md';
    const oldTitle = file?.basename;
    if (file) {
      const changed = await kpUpdateNote(app, note, post, title);
      const rename = file.path !== path;
      if (rename) await app.fileManager.renameFile(file, path);
      if (changed || rename) updated++;
    } else {
      file = await vault.create(path, kpRenderNote(template, post, title));
      created++;
    }
    cards.push({ file, post, oldTitle, date: post.deadlineText || post.deadlineTz || post.date });
  }
  const byFile = new Map(cards.map(card => [card.file, card]));
  await vault.process(board, current => {
    const { lines, sections } = kpBoardSections(current);
    if (!sections.some(section => KP_QUEUE.test(section.name))) throw new Error('Колонка «В очереди» или «Бэклог» исчезла с доски во время импорта.');
    const present = new Set();
    for (const section of sections) {
      for (let i = section.start + 1; i < section.end; i++) {
        const line = lines[i];
        if (!/^\s*-\s+\[[ xX]\]/.test(line)) continue;
        let date;
        lines[i] = line.replace(links, (link, target, anchor, alias) => {
          const file = previous.get(target) ?? resolve(target);
          const card = byFile.get(file);
          if (!card) return link;
          present.add(file.path);
          date ??= card.date;
          const label = alias && alias !== card.oldTitle ? alias : file.basename;
          return '[[' + file.path.slice(0, -3) + (anchor ?? '') + '|' + label + ']]';
        });
        if (date) lines[i] = lines[i].replace(/@\{\d{4}-\d{2}-\d{2}\}/, '@{' + date + '}');
      }
    }
    const additions = new Map();
    for (const { file, post, date } of cards) {
      if (present.has(file.path)) continue;
      present.add(file.path);
      const section = kpLane(sections, post);
      const link = '[[' + file.path.slice(0, -3) + '|' + file.basename + ']]';
      const card = '- [' + (/Опубликован/i.test(section.name) && post.checked.has('posted_tg') ? 'x' : ' ') + '] ' + link + ' @{' + date + '}';
      if (!additions.has(section)) additions.set(section, []);
      additions.get(section).push(card);
      added++;
    }
    for (const [section, list] of [...additions].sort((a, b) => b[0].start - a[0].start)) {
      let insert = section.end;
      while (insert > section.start + 1 && !lines[insert - 1].trim()) insert--;
      lines.splice(insert, 0, ...list);
    }
    return lines.join(current.includes('\r\n') ? '\r\n' : '\n');
  });
  return { created, updated, added, ambiguous };
}

class ContentPlanImportModal extends Modal {
  busy = false;

  setSession(cookie) {
    this.app.secretStorage.setSecret(KP_SESSION_ID, cookie || '');
    this.session = cookie;
  }

  async sessionPage(path) {
    const response = await kpRequest(path, this.session);
    const refreshed = kpCookie(response, 'plan_session');
    if (refreshed && refreshed !== this.session) this.setSession(refreshed);
    return kpHtml(response);
  }

  onOpen() {
    this.setTitle('Импорт постов из КП');
    const saved = this.app.secretStorage.getSecret(KP_SESSION_ID);
    this.session = /^plan_session=[A-Za-z0-9_-]+$/.test(saved) ? saved : null;
    this.nonce = null;
    this.first = currentMonth();
    this.last = this.first;
    this.contentEl.createEl('p', { text: 'Импортируются посты, где ты указан копирайтером. Выбери первый и последний месяц целиком.' });
    for (const [label, key] of [['С месяца', 'first'], ['По месяц', 'last']]) {
      new Setting(this.contentEl).setName(label).addText(field => field
        .setPlaceholder('ГГГГ-ММ').setValue(this[key]).onChange(value => { this[key] = value.trim(); }));
    }
    this.status = this.contentEl.createEl('p', { attr: { role: 'status' } });
    this.telegram = this.contentEl.createEl('a', { text: 'Открыть Telegram', attr: { hidden: '', target: '_blank', rel: 'noopener noreferrer' } });
    new Setting(this.contentEl)
      .addButton(button => {
        this.loginButton = button.onClick(() => this.run(async () => {
          if (this.session) {
            this.setSession(null);
            this.status.setText('Сохранённая сессия КП удалена с устройства.');
            return;
          }
          const response = await kpRequest('/login/start', undefined, 'POST');
          const nonce = kpCookie(response, 'plan_login');
          const url = new URL(response.json.url);
          if (!nonce || url.origin !== 'https://t.me' || !/^\/[A-Za-z0-9_]+$/.test(url.pathname)) {
            throw new Error('КП не вернул данные для входа.');
          }
          this.nonce = nonce;
          this.telegram.href = url.href;
          this.telegram.hidden = false;
          this.status.setText('Открой Telegram, подтверди вход в боте и нажми «Импортировать».');
        }));
      })
      .addButton(button => {
        this.importButton = button.setButtonText('Импортировать').setCta()
          .onClick(() => this.run(() => this.importPosts()));
      });
    this.updateButtons();
    if (this.session) this.status.setText('Вход в КП сохранён. Можно импортировать посты.');
  }

  updateButtons() {
    this.loginButton.setButtonText(this.session ? 'Забыть вход в КП' : 'Войти через Telegram').setDisabled(this.busy);
    this.importButton.setDisabled(this.busy || (!this.session && !this.nonce));
  }

  async run(action) {
    if (this.busy) return;
    this.busy = true;
    this.updateButtons();
    try { await action(); }
    catch (error) {
      if (error instanceof KpSessionExpired) this.setSession(null);
      this.status.setText(errorText(error));
    }
    finally {
      this.busy = false;
      this.updateButtons();
    }
  }

  async importPosts() {
    const months = kpMonths(this.first, this.last);
    if (!this.session) {
      const response = await kpRequest('/login/status', this.nonce);
      const state = response.json.status;
      if (state === 'waiting') throw new Error('Подтверди вход в боте Telegram и повтори импорт.');
      this.nonce = null;
      this.telegram.hidden = true;
      const session = state === 'ok' ? kpCookie(response, 'plan_session') : null;
      if (!session) throw new Error('Срок входа истёк или сайт отклонил вход. Нажми «Войти через Telegram» ещё раз.');
      this.setSession(session);
    }
    this.status.setText('Читаю календарь КП…');
    const entries = new Map();
    for (const month of months) {
      const path = '/calendar?who=me&deadlines=0&hide_past=0&view=list&month=' + month;
      const html = await this.sessionPage(path);
      for (const entry of kpCalendarPosts(html, month)) entries.set(entry.id, entry);
    }
    const posts = [];
    // Read every card before writing any notes. Each calendar entry can also belong to a designer.
    for (const [index, entry] of [...entries.values()].entries()) {
      this.status.setText('Читаю карточки КП · ' + (index + 1) + ' из ' + entries.size);
      const post = kpParsePost(await this.sessionPage('/post/' + entry.id + '?partial=1'), entry);
      if (post) posts.push(post);
    }
    if (!posts.length) {
      this.status.setText('За выбранный период КП не показал постов, где ты копирайтер.');
      return;
    }
    this.status.setText('Записываю заметки и карточки…');
    const { created, updated, added, ambiguous } = await kpImport(this.app, posts);
    this.status.setText('Постов в КП: ' + posts.length + '. Создано заметок: ' + created + '. Обновлено: ' + updated + '. Добавлено карточек: ' + added + '.'
      + (ambiguous.length ? ' Неоднозначные совпадения пропущены: ' + ambiguous.map(id => '№ ' + id).join(', ') + '.' : ''));
  }

  onClose() {
    this.contentEl.empty();
  }
}

class ForecastSettings extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    const header = containerEl.createDiv({cls: 'busya-header'});
    const logo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABAAAAAQACAYAAAB/HSuDAAAACXBIWXMAAA7EAAAOxAGVKw4bAAAgAElEQVR4nOzdd5gc1ZnH+1919+TRaCSNcs5ZGgkkIUogMkbkYIyJKoK9OJXXOOz15r3ru+v1OrRZr20cGoNzXNbexfY6AHZjMJiMRBKIIFBCoDB5puv+0SNZQl2hu6trunu+n+eRLeacrvNKM+qu89Y575EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEB0jKEOAACAoCzTPkZSvaQdqXTyuaGOBwAAoJKQAAAAlD3L/ECdZCQlnSvpGUl3SBol6ZZUOrltSIMDAACoEImhDgAAAH/GakkXSmqTNEHSWkmOpFmSrhrCwAAAACoGCQAAQCU4X9JoSbHB/64b/P8LhyYcAACAyhPz7wIAwJA7RrmT1k2WaX846mAAAAAqUXyoAwAAwItl2u+XdKNHlzNWTDuu45GX7783qpgAAAAqESsAAADlbkWAPh8teRQAAAAVjgQAAKDcfSRAn1EljwIAAKDCkQAAAJS1VDr5eoBubGkDAADwQQIAAFANeoY6AAAAgHJHAgAAUA1qhjoAAACAckcCAABQCfp92i+LJAoAAIAKlutMZQAAys2XJb3Xpe2ZVDr5wyiDwfBhmfZKSSMk7cg4euYb9yYzQx0TAACFIgEAAKgE7/Boa4ksCgwblmn/vaRTJY2RNFXSQMzQU5ZpX5BKJ3cMbXQAABSGLQAAgEqwyaNtQmRRYFiwTPuvJH1U0hpJ8yQ1Sxop6VhJPxvC0AAAKAoJAABAJbjJq9Ey7duiCgTDwkclNUiqVXa1pDH4KyGpfQjjAgCgKCQAAABlL5VOPijpeY8ub48qFlQ3y7TPk9Sq7IQ/l4Rl2l+NMCQAAEJDAgAAUCl+59FWb5n2zZFFgmp2mtwn/wedGkUgAACEjQQAAKBSJCQ5Hu1rogoEVW1+gD7jSx4FAAAlQAIAAFApLpP3k9mJUQWCqrY4QJ+4ZdqnlDwSAABCRgIAAFAp/JZl74wkClS7+gB9+iU1lToQAADCRgIAAFApvI4ClKQvRhIFqp1fokmS9kl6vNSBAAAQNhIAAIBqkJH07aEOAlVhIECf76XSya2lDgQAgLCRAAAAVIper8ZUOtkZVSCoaiN82p1UOvnBSCIBACBkJAAAAJXi/zzaDMu0b4gsElSzuE97VyRRAABQAiQAAAAVIZVO/pXcl2cbkj5rmfZNEYaE6vSmTzsJAABAxSIBAACoJBd7tDVJ+tuoAkHV+qNP+6hIogAAoARIAAAAKslWn/bmKIJAVXvepz3IKQEAAJQlEgAAgErS6tPO5AzFesdQBwAAQKmQAAAAVJK5khyP9o6oAkHVGu3TnokkCgAASoAEAACgkrxH3k/5fxlVIBi2vBJQAACUNRIAAIBKMsOn/awogkBV85vgvxFJFAAAlAAJAABAJXnKp73BMu0PRhIJqpXbUZMHLYwkCgAASoAEAACgklzt026k0snPRRIJqlXcp/2aSKIAAKAESAAAACpGKp18TuzBRmn1erQ5kr4fVSAAAISNBAAAoNJ4JgAs0/bbJgAUypD0u6EOAgCAQpEAAABUmh6f9nmRRIFq1eXTPjWSKAAAKAESAACASvOCT/veSKJAtXrep517JwBAxeJDDABQaR7zaOuU9KmoAkFV+vVQBwAAQKmQAAAAVJqHPNoykv7RMu1/jioYVJdUOvnxoY4BAIBSSQx1AAAqi2Xa0yVtkLRC0u9T6eRtQxwShp8Gj7ZmZYsEbpD0N9GEgyrkKFvwDwCAqkICAEAglmlfLOmryk6wYoO/brBM+xuSOlLpZPNQxodhZYu8J2iOpN9GFw6qiWXa7fKe/HMMJQCgYpEAAODKWmcn5OgCSWdIul7uN8VNlmk7yt4Y/z+pdPKTUcWI4SeVTn5rMPEUd+kSk7Q0wpBQXS4e6gCAoWKZ9mRJp0qa4jjOp2+99/M9lmm/U9KJqXTyRsu0/0XS1ZIOSNoh6fZUOvmVIQwZQJ5Y3gYgJ8u0xyhbDXuE8n+vcCR1S7ozlU5yM43QDe7x/7jcfzb7U+lkTYQhoUpYpv0+STd7dHFS6SQ1lFBVLPMDCcn4P0nHK/uA8PD3Vq97gC5JX5Ojj6TuTXaXMkYA4SABAOAolmk3S9ouqVHFv088LelhOc5VqXs/3190cMAgy7S7JNW7NDuSJqXSye0RhoQqYJn230n6R48umVQ66bb6BKg4lmk/ImmxsquqCvnMdyTtPdCZGfWDh71yZwDKARlsALk8JalJ4SQJ50u6TIbRa5n249bxdl0I1wQk98n/QQsiiQJVxZHzz/Le508NAFSNwUTqch391D8fhqTW5sZYl2XaU0MLDkBJUAMAwBEs094lqa0ElzYkLZGhVy3T7pd0TyqdfHsJxgEkaZek1qEOAhUoI7/HI6yeRMWzTHu2pD/IP5Gaj3pJP5a0KsRrAggZKwAAvNWYEl9/tKRxki6xTPuzJR4L1c3rSeyLyhapAvJixIwr5P2zRQIAFc0y7Tcl/Vql+bxfUYJrAggRH2IADrFM+wZJt3j1OefSt6m2rlY/vv2/wxgyI6lv8P//JOm0VDrZE8aFUf0s0+6RVOvS7Eh6OZVOTo8wJFSBwRooe+X9kGR6Kp18KaKQgFBYpv26skn4UuuXdFcqnTw9grEA5IkVAAAkSZZp10v6klcfI2Zo6swpGj9pnBI1oewgikmqk9QgaZ2kA5Zp/yCMC2NY8CoqaUgaH1UgqB6pdPKAfB6QMPlHpRnc6x/F5F/KbjE+zTJt/p0AZYgEAICD3pDPe0I89ufC1zd8aKPmLZ6jeCLUYtgJZbcGdFmm/Y4wL4yqlCmyHXDjlQDg5woVwzLtcZZp9yrcvf5BTbVMe8MQjAvAAwkAABqcbPveHCxesfCI/z71nJP0rpss3fix61VXH2px/3pJ37FM+zNhXhRVx++Iv99HEgWqykbTrvHpwjYlVATLtD+h7Puk3890YHMWztLYCW0yYoF3Ef/MMu1/Cmt8AMUjAQBAkv7Oq9EwDLWvWabjT1nj2uda+ypNnz0tzJgMSR8M84KoOmmf9t5IokBVuTWd7PPpUmeZ9qJIggEKZJn2ZZI+rhDrfU2YPF6nn3eKLrnmAv3FR67TjR+7PsgqQEPS31imzec5UCZIAADDmGXap1imPSDJ82Z2wuRxWnvSat/rbbjkDF1yzQUyjNDuNwzLtDOWaV8e1gVRPRzpBp8uZ0USCKqKZdoNPl0MSR+OIhagEJZpXyHp22FdLxaL6VhzhS688tyj2mbPnxnkM9+Q9DdhxQOgOCQAgOHtf+TzPmAYhi644ugPfTdjJ7Tp/MvPVk1tjULKAxiSvhXKlVBVBp/Ueh3XFrNM+4Ko4kHVeF+APpNLHgVQAMu0vy/pdoX05L+2rlZX/sU7tGrdMTnbTz3nJE2YEqjeamMY8QAoHgkAYJgaXMLqu3H/HdddnPe1J06ZoOv/8hqNnTC2kNByGlwJ8B+WaX8+tItiODhtqANAxfE6XULiCGWUKcu0fyvpEoX0M9rY3KjrPni1mkY0efY79ez1QVYB1FumTeIMKAMkAIBhKpVObpLPTUJdfa1GjWkteIyLrz5fN37ses1ZOLvgaxzGkPReSe+3TPvBMC6IqjDg0eYoe7IEkI/OAH0Kf2MESsAy7U9JOkHBJv8H/DoYhqFr3hts992IkSPUNn6M7yUlbbJM+18DXRRAyZAAAIaha9fZccu0/Qpd6VhzZSjjnX7eybr02otCudaglZZpnxjmBVGxnvdoM+RT3wLI4XfyP+ovqvPUgWAc/bWCTf4dSc1+nZYck99b58VXna9YzHda0SLpQ3ldGEDoSAAAw5DjqFc+T0abRjRp2bFLQhtzzNjRGtHie88RlCHpbsu091qmPSWsi6Ii7ZJ3HYD5UQWC6jC4OsprZYkk7YsiFiCId66xJUMvyOe+Pp6IP6cASYLps6dp3alr84rBiBmaMjPQCv8ay7S/kNfFAYSKBAAwzFimvUo+//ZjsZguK2Dvv58rb7xMiUSoK7JbJP0pzAui4vidQfWaZdpsA0C+/O6PfhdJFIAPy7Qfq08oI2mSX9+B/gHf/XjTZ0/VhkvOKCiWsy85M+gpQKzgA4YQCQBgGLFM+yFJv/DqU1OT0LtuslRbV1uSGG64aaMWLJunRE1oc7L7LNOeGNbFUHF+Ju/l2ksk+Z9hCRypt8h2oOQs0+6RtFTBi/559rv8XZdqwyVnFhXTuEmBiv+yggYYQiQAgOFluXyKV40eO1pGrLRFrk8+60Rd/q5Lgz4p8HOepFct0/YtaoTqk0onPyHpJY8ucWWPxALy8R2f9ppIogBysEz7Lsu0M5J8M/UB9uVLyh73N3JUS7Gh6ZQNgU4EOM4y7XcUPRiAgpAAAIYJy7RvU/bfvOsnc21drc67bEMk8TQ1N+rkDXmtAvTa5y1JTYNHBV5aRFioTJ/1aWeFCPL1VXm/55weVSDAQZZp/3hw4r9eAZ/6ZzJ+9SylGXOn67oPXl1kdFmto0cqnvDbmaWYpGQoAwLIGwkAYBiwTHulpCu9+hiGoes+eHWYS/N9zV8yVyecfnzQ7kFudgxJ3x0sDvjRwiNDhblL3pM1ntYiX/8i7/ectqgCASTJMu35ki5Q8OX+gdTW1eqsi8LNZy09ZnGQbmMt014X6sAAAiEBAAwP98rvpqG0q/5dLVm5SKeec5Licd8nBkEZyhYH/FfLtN8T1kVRvlLp5OOStnh0Ce2HC8PGVJ/20I40AfxYpj1d0iMK+Ekdi8UCb7ErRb2f49avUkvrCL9uMUnfC31wAL5IAABVbnASXOfXb/I03wLCJTNv8RyddNYJisVDfUsyJH3BMu2LwrwoytZrXo2WaTdFFQiqwmif9iFKmWKYelZSvV+nphFNWnn8CrUft1yO47drLrvy7/J3vT2M+I5yxbvfESQJwfYsYAiQAACqn28aPlGT0LnvOCuKWFzNWzxHq8yVqqv3zVXk64eWaS8L+6IoOys92gxJvsdfAYcZ6dPeE0kUGNYs0z5gmbajgNuY5i+dJ0kaGBjw7WsYRtir747SNMI372pYpn1ryQIAkBMJAKD6+d3Ihlb8p1gr17broqvOC/sUAkPSfWFeEGWp0aPNEUXbEK5XhjoAVC/LtOst0+6TFHjl0vxl8w/9/tH7H/Ps29TcqJPOOkFzF5U2Lzp9lt9OGknS/pIGAeAoJACAKmaZ9qOS/sqrT31DfeBjgqLQOnqkrn7P5Wps9prP5a1h8GYKVcgy7WPlvSTbkPThiMJBdfArnT43kigw7FjH2wlJuyQFqshbW1ereUvmqWnwM9Nv8i9JF1xxrhYMrhYopcUrFgZZBZDXcUAAilc+d/0AQmWZdrOk6fLZq3rFu8vv1LzGpgZd897Ldfp5p/hvYgwuYZm2QyKg+qTSyQcl+X1fW6OIBVWj16edkyUQOsu075Oh/QpYZHLl8Su05JjFam7JTrIff/AJ3+X/NTWJIAX6QjFm3Gg1NjX4dVtqmfacKOIBkEUCAKheB6vhu2pfs6wkFYDDMmfhrFI8pUhYpp3hhqPqPOjTHt35lqgGHT7tYSYnAVmm/YKk1QpQ7E/KTv4Pt+nhTerr9c6DxmIxnbxhfaEhFmTSVN86f4akhyMIBcAgEgBA9dotj6f/tbU1WnvS6gjDKYhx8oYTFeQ0o6BHHh3sLulZy7S/WGBcKD8/8mnn8w752O7Tvi+SKDAsWKb9fQVYsSdJsXjsqMm/JHV3edelTCQSGjuhTbMXzCw0zIIcf8qaIJ/PoVf/BeCOGyKgClmm/WNJno/2L7v+koiiKd7JZ/knAYIceZTDuy3TPqOQF6LsbPVp59g25MNvif+rkUSBqmeZ9h8kXaKA71Hta5Yf9bXnNm/xfE1NbY1uuGmjLrrqvEJCLNrEqRP8urBCC4gQCQCgylim/bCkC9zaDcPQslVLghTmKRvzl87T2y46PXCxwng8rhEjA+1xNCT9wjreZj9v5XtR3nUADMu0/z6qYFDxvNYts/wfobBM+zZJaxRw8p/zSbojHdh3wPN11//lNQVEF57z33m2X2FfwzLtz0QVDzDckQAAqohl2jdKWi6Pm4lZ82fIPOW46IIKyYw50/Xuj1yr5gCJi4GBAXV1dAW/uKFey7RvLiI8DDVHj0i636cXqz0QlNfh6I6kX0cVCKqTZdovSrpSeUz+p82ZdtTXH//TE8oMuB9acdn1l5RFwioe9/onJUl6Moo4AJAAAKrN5+RzM7H0mMURhVIaV73nnYH69ff353vp91mm/apl2pPzDgpDLnVvsj+VTp7g042j2xDUTo82Q9LRMzEgIMu0+5X9GQo0+R85qkUr1rZrzNjRR7X197l/1hmGoabmxrLY/hQgKT8+ijgAkAAAqoZl2lfJZ9//yFEjNXGK7168sjd9zrTARf8SNQlNmjYxaP+Jkv6pmNgw5PZ7tB199wzkkEonZ3k0G5LMqGJBdbFM+wF5rzA5QuuYVs1eONu13av+zfTZUwNvnSu1phGeWwAk6aYo4gBAAgCoJv/p1+Hyd709ijhKbsPFZ+iks04IsqRQ/X39amxqVOvokUEvf3FRwWGoeS39KIsnYagYXgeqPx5ZFKgKlmkvs0z7w5KODfqa+oY6zZrvXrX/kfsedX+xIZ118RlK1JRHfb2Lrz7f7x2YBC0QERIAQBWwTHutJM/N8XlMgCvCgqXz1DZ+TKC+z23eogP7O9Q0oinIzdBIy7T7LdM+YJm239FyKDOpdNLrJtKwTPuiyIJBpfPKMD4WWRSoeJZpH5D0oKRP+vU1DEO1dbVqG9+mRSsWufZ7+vFnlMm47/0vt1KVdfV1mrPAa2GNZJm2VyFXACEhAQBUh0/4dXjnDdXx9P9wF111nha1L1AsHpN8bnf6evtU31CnMePGyDAMv2MF48omVC6yTJsnfZXH7cmtIekdUQaCymSZ9kaPZkfSmxGFggo3WJy3UdmjJX3vu5tbmrXkmMWaNnuqa5+Xtrysjv0d4QUZkdPPO8VvO155LFcAqhwJAKDCWaZ9gyTP4mcBzuDN20P3PaqXX3hF3/zS9/SVz9yqX/30t6GPEcT6M9fpmLXtqq2t6ZFPEmDPrjc0dkKbWlpblEgkAm0hkLTEMu0vhxIsSs4y7SuU+zQAR1JGUqDzITHsPejT/ulIokBFs0x7oqQvKOD2o7r6Os1dPMe337439/n2afI+dq9sWaZ9yVDHAFQ7EgBA5fussllz1xuMCy4/J7TB9ux6Q9/4wrf1x3se1J0//j8d2HdA/X39enbTFqU+f7u2PvdSaGMFday5Utf95TV74vHYHq9+juPoyYc2afbCWVq6aqmWr1kWdIgbLNP+n+IjRSldfdz7DUn/IGltjuaMpBck/UeUMaEypdLJJ+SeUDRS6WTlPX5FpCzT3ifpVQWc/E+fM12LV7ov+T+ou6tHfb3+K+XPvWxDkGHL0ZqhDgCodiQAgMrn+Ri7McSnALfe/C19P/VjdR7olOM4ygwcudK6u6tHP//x/6mnuye0MfMwSTJ8iwI4jqOnHnv60H9Pnj4pyLUNSRss095UeHgotdvuu9mR1KncN9xxSSMldUcaFKqSZdq7hjoGlCfLtFst035Zeaw2apvQpjHjgtXA2/vGXjWN8Cz5oxEjR2jUmNagw+fU1dmtr33uNn33qz/U15O365ZPp/StL39Pd//i90Vdt6a2xq/LxqIGAOCLBABQ+Tz3oravXlr0AI898IS++plvqKuz64gjhxzn6COIHMfR15O3q7ent+hx89W+Zlmg4/46D3Qe+n1DU14JkoWWab+Sf2SISiqdXC73J7dtkr4dYTiobJ0ebW2WaX8pskhQ9gYn/g9I2i1pSpDXGIahtvFjNG2W+37/t3rz9TfVsb/Do/qfdMk15we+Xi63/HtKt978TfX29OqN199UT3ePBvoHtH/vAW1+9Gnd8u8p/ei2Owq69tgJbX5d2KYFlBgJAKDyPSCPve9LVy4u6uI//e7/6g93/VF9ffkV5/3a527TVz9za1Fj52v1CcfoLz56XaAkwEP3PqxNj2xWS+sINbc0y4gZMmKBVmpOtkz7+aKDxVAZa639AJ99CMIvizkvkihQ9izTPl/S68oe8ReouEwsHtOKte2aNntaXmM5GUeO4+R+DzOk2Qtmqr6hPq9rPvbgE7r15m/qti98W1/85Fc1MJC7jqrjOHIcRwMDA9r52i596d++pvvv8SuXcaTxk8b5danN64IA8sZNEFDBLNN+Q9I5ctljOHHK+IMV8gv22is7vI8a8tDX169vffn7RY1fiPaAe/u7O7u15annNW/JXLWvWa7mEc2BkgeSZlqmzV7yMmSZ9hr5HYAVM0ZFEw0q3Ms+7b+KJAqUtY2mXS/pB8rjntowDM2aN7Og8bq7unO+v9XU1ujGj16vM84/Na/r3XXn7/THex5Ud1ePOg54LXo5muM4eugPj+iH3/ivwK+Z71/k0LBM+7m8AgGQFxIAQIWyTPsTklrlMvk3DENnXnBaUWM8/8xW1ycBQe17c1/k2wGOW79KZ15wmhNkMr93z15J2b+vuYvnaPqc6UGHudEy7S8WHiVKxG/SZkj6TBSBoOJd5dMeqIAIqpdl2ncaUoeyR/wFkkgkNHfxXLWMasl7vJdfeEWZTCbnB1u+q/Sk7Gk+Tz3+jPr6+o/azpePXdt366nHngnUt3VMq2Ix3+nHLMu0vQsdACgYCQCgcn3YrcEwpLmLZquhqaGoAX7zs7uKev1Bt978rVCuk49Z82cYf/HR6+4L0vfJh/5c22/02FGaMHm8AuQOYpLeZZn2zQUHidCl0slXJV0njwruks6OLiJUqlQ6+Zgkr4qm+c+4UDUs075F0tuUx710XX2dlq1equaW/Oa2nR1d2vTwZu3evtu1TyLYsbZHeOT+R4ua+B/u0QcfD9x3ZLDkx2UFBwPAEwkAoAJZpv2IXPbJxeIxXXbdJTr1nJOKHsev0nBQAwMDuuPbPwvlWnlaM3HKhIyyR8C56unu0ZbNf97WP2n6JNXVB9pDGZP0nqIiROhS6eStkryWrhSXGcOwYJn2Gcoeseomv43WqBqWaZ8t6YZ8XlNXXxfomL9ctm19RT3dPZ6T9UuvvTiva2597iX1dIe3Ou+N1z3rER/h5A0nBtlud2VRAQFwRQIAqEzL3Rpqa2vVWuTxPwftfWOva1ssFtPcRXM0f8lc/wsZ0u6de0KJKU/GBVecEwuSyNj35l7tfHXnof+eMnNy0DFilml/obDwUAqWaU+WtMOl2ZF3cgA46MfyLui2JKpAUD4s0/6ypMAl8A1DGj95XMGT/8GreE7+G5sagj5VP2TTI5sD903UJHxXxTkZRy88+2Kg640a06rGpga/JMCxgQMEkBcSAECFsUzbs0pPd1e3du1wXyYYVOrz35TXysC5i2brtHNP0ilnr9fV773cvdigIRkyNDAwoO3bdubuU2JXv+edvmscHUfav+/Aof9uaW3RmPFjgg7BKoDycrwkt0J/hqQay7TzOv8Rw5LX039Jyq98OyqeZdq/UnZpeqD750QioWmzp2ny9MAJ5aM4jqMDh3025TJlRqBTB4/w0vPeJ9rWN9Tr3R++Vjd+7Hrd8KGNuua9V/he8+H7Hgk0dm1drWpqa/y2H+S/pwFAICQAgApimfaJ8ll2ahiGxo73PWfXV2+v99LAU85ef+j3Tc2Nal+1NHc82QyA4rGYMpkhefDaLyne0ur7dKR/oH/AOVgUUJKmz56muvq6QINYpn1PwREibL+R97+TOknvjigWVC6/Ncr7IokCQ84y7YmWae+RdIqkFvn9bBjSiNYRWrZ6qcaMC5xIzunxB5/wnCgbhnTqOetd23PZ+uyLntdsbmnWNe87MrHf0NTgW7yvO48tBceaK/26hFOcAHMT/N8AACAASURBVMBRSAAAlWWWV2M8Htcxx68oepDvfvWHygy4b5sfP2nsUV9bs35VdjmfkU1CGLHBX4ahmBFTTV2tGhqHZOt1XJKuePelfjcviQP7DhjPP/3CETdGi1cu0tgJbUH2Kw7N8gYcJZVOvi7vzzdD7C9F8d4Y6gBQeoNbirYqu6rI94OgprZGK9eu0NxFvsfd+err61d/X79nn5GjRuZ93V/8168921eZK3J+XtY3eCfEJ0+bGDiGuYtmezUbIgEAlAwJAKCyfNCrcfTYUVq1zjer7umVrdv05h73vf+SdIbL8YKTp09SXV2damprlIjHFY/FFYvHVFtXqzFjR+W9RzEkh27Yps/xX7HrOI62bd12xNemzpqqGXNn+CUBLrRMO2OZdp9l2n9baLAIjd/NY34HXmM46vZpp/ZHlbNM+58kvSSXoruHmzRtolYev0JLjw2vNMQLT7/g22fDJWfkfd2425a9QfNcavv4raSbOGVCXnH4fKbWXmN+gHkKUAL8wwIqhGXad0papgBPIIphxGKuSwNjsZjaxo9x3Y940lknaMacadkEQE2N6hvr1djYoPbVS7VizfIgZ/+W1NsuPE0XX32+4xfH7p2va/srR9aQG9XWqhVr271eFlP2e5OQ9I9FhorS6pX030MdBMqeXwKAJ5RVzDLtFyX9jQLeK49qGx16DH57/+PxeEErAEaMHOHa1tzS7PpZPcMnif7yC951Bd7KJwFQE5MR/GgBAIGRAAAqgLXqRkk6XT6T/5XeE9RAJk+bqNq63A87MpmM9ux6Q/UNubdXj2hp1ilnr9ex5gpNnTlZ02ZO0VkXn6H2Ncs0KY+lgSXiSHLGTRy7eeXads9jATMDGWfna7lX9Cdq/OqCSZIMy7Tvyz9EhMhrchaXdGlUgaBi+VV6/5dIokDkLNPeoWyRx8AJ996enlBjGOj3qZljSOMmHr0dL4jG5tw1UGOxmK668TLX191/zwOe1506M79ihM0tvif0NF9zPKsAgLDxjwqoBLW1n1b236vrpKapuVGz5s0IZTivm4pMJqNEwnsSvGj5Ap16zkla/7Z1Gj3WrRj7kOiSNGrVupW7bvzY9SdIcnu6YPT39Tuvvbz9qIZlq5YGqQcgSasLDxMh2O/RFpdU3F4ZDAc3+7RPiiQKRMYy7RsHT9oZF6R/Y1ODps2eqqXHLvF8ql6IR//4mGd7IpHQBVeck/d1d23frbr6WsVisWy9nsFfDY31uvjq811f972v/cjzZCApWygwH0GK7H7j3s97JuwB5I8EAFAZTlJ2stqXqzGRSOjyd4f3QPPEM473bK+pDfQUvNwYkholTZQ0VtI/pNJJr+yEsf2V7Tm3Q8yYOz3QeJZpO5ZpP2CZdvHHMiBfd8l7FYBhmTbnuMOP18+Qd3U2VBTLtP9e2aRP4FnsguUL1Da+TTW1NaHG8swTz/j2mbvQs4ieq97ePo2fOE6JmoTiibhisZjiibimzpyiNo+jb/ftdc+pGjFDTc2Nmjqj8OMO3Ww07Yq84QDKGQkAoMxZpj1X0lJlKxDnXJt/w00bfZ/K52NEi/uTDMMwlMlUfEI+JunUb/7LTzzXWDqOo0fue/Sor49qG6WW1sBPe46V9Jpl2tfmHSWK8W8B+ngW1cSwt1HeS8CH5FgThM8y7bdL+rjyOHs+nijdMfUd+71rlNbV1eqks04o6NqTp03UohULNX7SODU01Ku2rkbNLc2avcDzkCHF4+5/3ngsrlXrjsk7lrETfHPjhiH9Ke8LA/BEAgAofxcoW1gup9qQnzxIOuLs36PaYoZq6/yX7VWCxqaGmN9yfsdx9NKWl476+pxFc1xrIeSQkPQVy7QLu2ND3lLp5L2SOjy6GMru8QXc+BVVKWlBVkTDMu20pO8pQKX/g2KxmJatWlqymLw+lgzD0PmX57/0/3A1NQmtWX+sJs+YpKkzp8o85TjPAn99vX3q7el1be/v7y+oHsGyYxYH6cZKLSBkJACAMpdKJz8ljxvN+sZoH0JlMo46D1THCWpTZkz2PddYkl7fuSfn0YiLVizMPsEINg2ISbp7cEUHopFzy8xhij+oG9XsnZIqfrkT3FmmvVPS8cojmVPfUK/245YHrQWTt9de3q5Mxn3nieM4GjOu+BMHxo5v08lnnahTz1mvabO8i/f94NafuJ4OdFBdfeD8ySGj2kYF+Xs0LNNekffFAbgiAQBUuCnTo61D5TiOtjz9fKRjltLG91/pubRRyv6Ztz6zNWfb1FlT89l+YUjanE98KIrfNyb8DauoJkvFU/6qZZn2VmXrwQQSi8W0eOUiLVqxsHRBSdr+ytHFZw9XoryDq29+6Xva+8Y+zz4NjfVqbmku6PoJ/60UhiTv/QkA8kICAKhgdfV1Wv+2daFf97+/87+e7VueeiH0MYfSDR/a6FvEKZPJaMe2HTnblq1aqobGwNsB4pZpb8kvQhTo6L0bR6qxTHtqJJGgEo2TdwLAfU00ypZl2jdZpt0jKVA1Vym7Wqz9uOWBqtYXY9vWbb5P2qfNjm7n0ne+8gPt9yj+J2W3DG58/5UFjzFmnHvhwcP4V0UEEBgJAKDMWaa9262tdfTIkoy5c/suz/Z9b3rfEFQaI2boyr9wP/v4oNo69yWOC9sX5nME0izLtPcE7YyCvden3ZB0UxSBoCL9XN6nAHgfio6yY5n2hyR9Snns908k4ho3KdCpgEXrCLC9bsPFZ0QQifTwfY/m3Pr2Vue/8+yixjnr4jOC3Mt41XMBkCcSAED5c33k0NXZXZIB86hwXzXqG+qUqPFeMT6qzevUQGnh8gX5nAU9yjJt77WeKEoqnbxb/nu4F0URCypPKp18Q9ktO7mSAI4k6nlUEMu0xyh7OkjgRfSGYWjGvJmlC+ot+vvcT5Y0DENTSnDMnpuH7z/6BJy3qquv1YTJ44sap76hTu+84e1+tQC+U9QgAI5AAgAoY5ZpvyrJdWNd2/jiCwHlMtDveTqeurtLk3gYaktWeM8F33z9Te+1mZLmLp6TT3Go8ZZp3xe0MwrSLe+nuHdHFQgqj+NomXJPGA1JrRGHg+LcoDyP+VtyzOLIEuId+zs8P1uPO3m1c9q5J0cSy/33PKiebv8dLtfaV5c6lIPv3SRqgRCRAADKW85likbMUCwW05kXnFaSQSdOmeA9iXWkH912R0nGHkprT16t0R5P+Z9/+gVju0sdgMNNneldUfkt1limXVj1JARxpqR/V+4kQLckK9pwUEkMQx/3aPbOlKLc/H9+HZatXqrlq5dp+pzpWr56mW9tmDBte3GbZ6qyrr7O2P7qDt8kdLFeePZFPfHQJt9+YZ+C4FL74OAg1XH2MFAmSAAAZcoy7VWSWnK1jW4bHcoxQG5OOusExX0q8+7a4VqaoKJdeu1FngtEX33xVT1y36MaGHC/92+b0Kaps6YqFg/8FrvfMu0f5xUoAkmlk79PpZMfVXay/1Z1kqI9RgOV5nqPNu/S6Cgblml/Qz5L/2tqa5RIJBRPxEv6+eo6fo13smHqjMmaMGmc4VcksFibHtms3h7/p/+O4+hLn/qabv/P7yj96/sCrRgowoulvDgw3AQ+uwpA5H4q6eg7AkO61Lqw5IO/feOF+s5XfuDa7mQcvb5zz5DcKJWSYRiaPmuqXtzysmufTCajV7Zu03SPasxjJ7Rp7IQ2Pfvkczqw74BvZWdJF1qm/ZVUOnlDYZHDR64KjYakwMc3YFia4NHGU8kyZZn2yZIukXSnpM9Jmu3V3zCMfFduhW7/vgOubYYxWITWcTQwkAlydF7BGhoDF7OVk3F0YH+HHv/Tk3r8oSdVW1urDZecqQmTQy+a+K9hXxAYzlgBAJQhy7RnK3sE1VEmT4vmgeXIUTkXHxzh/nuqswj2hkvOVFNzo2efPTuDFfGfu3iOVqxtD3piA8vRS8Ay7b/2aDYs0z49smBQabyW+fMQpQwNVvr/laT3SPpv+Uz+peznXeuYoSvpsGfXG661dxI1Ca0/60S98OyL2rl9t7o6ukoWh+NITz/xbAGvc+RkHPV09+gn3/pv/e6X94YdWjrsCwLDGQkAoILEYjHNmj8jkrE2P/q0b59Xtr4aQSRD48Qz13m2O46j115+LfD1Zi2YFaRb3DJtxzLtrwe+MILwSgBIJF7g7hWPNmp3lBnLtG9RtubHwftb343qI0ePDPr+XDIvbnnRdZVYPJ592p/JZNTY1KARI0v3Y/elf/tq8RdxpCce3qRf/+yuvF52weXneDW/r5iQAByJBABQnn6o7PFlR9wROI6jvXui2Xa6qH2BYjHvt4iQawCVlRlzpumiq87r9yp09PqO10s1/MZSXXiY8ntSW5pqmqgGJ3m0+R0xiYhYpr3KMu19ytZsCPzJNG7SOM0e4sn/jm075GTct4j19fVp9rwZGjWm1bNIbaHu+Pb/6Bv/8S198ZMhTP4P8+ymLfrVT+8K3H/iVK/dNnqPZdps1wJCQgIAKDMbj7cTkpYoe1zRETcyjuMoHrywXPGxvP8Kz0q/Riyme35RvSvzxk8al/Dau9/b25fX9eYvnScjFuje1LBMu3TrPIcfvwIM3FjCjVfxsdJtxEZglmnPk3S/pBEKMPmvqa3J7vmfNVVTZkwueXx+dvsU1M0MZPTc5uc1YVLo++r1vz/8hV59+TV1lmBbgeM4enbTc/rml74bqP+D6Ye9mg1Jb4QRFwASAEDZMQwtlseN5dgJbZHFUldfp5nzZri29/X26YVnt0YWT9S6Ov1vijY9vDnw9ZpGNGnFce1Bv4f1lmlnLNP+cOAB4GaLT3vJj9ZCxfKa5FfxGqiKskkBvxcjRo7Q0mOXaMXawO/DJdfX2+/ZbhiGFrUvCH3c3/zP3XrlxdJv49u/94Bu/+J3fPu9uOUlvy7RnckIVDkSAED5seVxMxP1csXGJu+KwJ0dXfrRbXcEqhlQaRoaG7KVlz10d+U6Xc7b1FlT1dLqX2RR2Z+DT1mm/X95D4LDnSXvSX6zZdrTowoGFcVzmT/Hdw4ty7S/ooD3srFYTHMXzylxROFrHtEU+jWfeuwZPf3Es66FB4MKetRtx/5O3xVzY8b6nihUXLAADqGCLVB+rnZrGDkqUCX5UJ1w+vF64uFNntOnna/t0q7tu7V92w6dvOHE6IKLwHUfvFpf+cyt6u9zf0qzY9sOjZ88Pq/rzlk0Ww/d67nk8XCnWaa9N5VORv8DUAVS6eSLlmkfULZoW67kWkwSf7fI5ZfKJpDcRLYNwDLttZJaJS2XNFnSj1Lp5F1RjV9uLNNeI+laBXj6bxiG2o9bXvqg8rT3jb2+R8S+47qLQx+3ry+/7Ws1tTVafcKxmjR1gnp7+7TvjX2aNmuKGpsblbr5m+ru9E6ET5wyXrW13g/wJ0+fqM2PeT5I8NqOAyAPrAAAyo/rzczl73p7lHEcMneh7ylKchxHTz3+jO7++e8jiCgyvZK0/sx1qq2tceTyBKKhyfvIQDezFsxUoiZwHrbFMu3qW2YRnWd82sNfY4uKl0onN3g0Z1Lp5PlRxGGZ9r2SfqHssXb/LOndkr5vmfaSKMYvN5Zp75UU6Kw5I2Zo+ZplJY6oMH7L/0eMbFbN4MTZcRz15Vl3xs3SYxYH6jdx6gTd+LHrdf1fXqNlxy5W2/gxmjR1ghYsm6fGwaNyrfdfqRqfz7Gdr+3WQ394xKfPLr9wgu+3A+CJBABQRizTPvz4oiOMGTcm4mj+7LRzT9bEKZ4Veg/Z/NjTeu6p50scUaSceYvn6G0Xnb5f0lO5Ojy36Tn1dvfmfeHW0a2as3C2Ghq9t1kcZq5l2vst056R92DDnCNnnaQ/eHT5XVSxoGrsjWIQy7Q3SDpW2RUsCWVXHdRIGiPpk1HEUIZalP2s9LyPjcVial+z3PdEm6Eyakyr6woAwzB09tvfdsTX8kgYH5LJZJTJZI46acCtwO+qdSu1cm273v2R6/yO5jvk+g9tVCLhHlt/f78euu9R/de3fubaZ/6SeV4nC0WWbAOGA7YAAOVlsaS7Ja3TW5aWduw/EFkQ3V3d+tVP79Ku7bvV093ju0TxcCNGNqttCJMVITtUAODh+x5tUfb7k9Oe3Xs0IWCS5HCNzY1a2L5Amx7epO6uHr/uhrKTgPsk5T/YMHZr+vPdlml7/Z2lJQ3teWAoO4NPmt2Mskx7WyqdLHUp+Z8odwG0Hkl/ax1vJ1L3Jr0fJVc4y7RNSbdIWhSkv2EYahrRpHlL5pY2sCLFE3HFYjFlMkeWmqiprdHcRbM1akzroa95ncgjSQN9A4rXZG8bOvZ1SoOf27F4TPFEXLX1R9azmTl3hl56/mU5jnNofMdx9Kd7H9Hp552sWLATaw654aaN2vzY07rrzty51P6+Pi1YNs/19W3jx2jNiat0390P5GqOWabtSPpJKp28KK/AAByFBABQXjZLulA59pUuXhHovqdot/3nd9Sxv6Pg1+97c7++85UfKBaL6d0fuTbEyIbWmReeptTnb9fAQO6aYL09+a8AONyiFYv06P2PaWAgUJ2jcZZpv5hKJylclx+valrfjiwKVBK/Pf5RnATgVom0QdI/pe5NBntMW6Es0/4HSR9VwOM64/F42S75z+Wtk38pe8JOl8+++sN1d3QrM5BRTaYmW9jvsKR9ZiD79L+/rz+7CsCQ5EgLlsxVPB5TQ1ODuru6te/N/ers6NTCZfM1a/7Mgv4smx7JuUhOUjak3955jwxlj8TNpWlEkwzD8HroEKh6LgBv5bkmChimUunkh5Q9y/goXpnzsNz9898XNfk/XCaT0S3//vVQrlUOamprdP2HNrqeC7h7x+tFj7F8zTKNnzzeaxnkQYakqYM3xgjO6yDtlyzT/sfIIkGl8Cs8Fs4bZuG8ChRWvMFtcX+nbLLD852xoalBLa0tFTX59xJk5V13R7c69nZooH9AjuOot7s3Z2V/x3H+vAVg8P/axo3R2vWrNX/RXK0/Y50uvOJcXWpdpJVr2wuOed1pa707ONL99zzo2nz3z3/n9+fmKEAgBCQAgDJimfbjyu7rPIJhSC0jc+YFinbXnb/TN7/0Pf3s+3dq06Pu2ftCDGQyevxPT4Z6zaH0xEObPDfrP/bHx4seY/L0SZoyc0qQPauGpA9Zpr3bMu2FRQ+MmzT0kzmUH7+qa9dHEoW7qr2Ps0z7RkkfUsBVFguXL9CcRf4Fa8vJwx6F8abNmuLalslk1HWgq+hj/CSpobFePd096tzfqd6uXnXtd81z+xo/aZwaGr0XanR2uF8/QK0jjsQFQlC1HxxAJbGO/0CNZdoZSS4VnUuzyvTZTVv01OPPaP/e/Xr5hW3hD+DIt/JvJVl27BItal/QI5fTAPr7w9mGO3bCWM1dPEdN/uc/N0saLelPoQxc/bzW1M5KpZP/FlkkqBRehTn6U+nk3ZFFcrQ+SYHPEq0klml/WNJ5Cvjh19zi+15Zdl57Zbvn0+7F7bnzuk7GUV93X86tAwVz/rziIJPJqKfTtx6Nq/GTvI/EdRxH3/ry93K2nX/52X7f8XTBgQE4hAQAUA4M47vy+NhzHCe0yeVBAwMZ7d75el4F/grR19evV196raRjRGn9met+qeyS1Jx/cWFsBZCyeyHnL52nmfNmeHUzBn/VW6b921AGrm53eLQlLNMerhXV4e4nLl93NPQrRmKpdHLlEMdQKg8rWwzXl2EYmrek9Fvkwrb9le2ubV4V9bsOdKm/r9/lEygcAWvR5HTWxaf7rmDbvzd3UeN4PK543LPsBlsAgBCQAADKg+9TDq8bgkL8+md36ZH7Hwv1mkcZ/FNlSpxkiNjpNbU1/69cvmfbtm5TxqVQYCFGtY3SCP/tH4ak9ZZpu2+uhOR/bnh5lwzHUPhfl68bklos014VQQxub6B+BQorjmXaYwd/+y/yLtopwzAUi8U0bdbU0gdWAm89lu+gWCymGXOmHfG1vp4+dR3oUsfejpIn7Q/GVsjRtged/86zPdtHjx3lObaHJwqLCMDhSAAA5aHNq9EnI56Xl7du04Pph7TlqecDv2bM2NEaP2mcRowcoY3vv0LHrG3XtFlTFI+7v4UYhpSIx1VXX6cJk71qr1WWTCZT39fb5/oHHxgY0LYXQ9lOceguKODyVkPSMZZpvxnG4FXqCXk/N/twVIGgYnzHo81QdqJaMpZp75R7gjjENeBDzzLtpyW9Zpl2j6RV8kiM1zXUacGy+Wo/brnGjK+aY2clSfF4TFMP2//f09mj3u7eUBPLQfT3Fr7qcMKU8Z7HFu57Y59rm8/WBo5qBULAMYBAeTC9GmfMnebVHNirL7+mpx57Ws9tDj753/j+K48q6rP6xGMP/f7rydvV0330fkHDiKm+sUFrT1qV9+qFnq6eQ08BjJihgf4BxWIx1TcFOgWqpAIU5wv9Cc3EqRO1Y9vOoHs+R1qm3Snp6lQ6+cNQAykxy7QnpNLJ7W/9fVhS6eRvBycXOX+QHDkvhzkeqsIEn/YZpRrYMu16SWM9ujxdqrGjZJn2SEm/kHSwgp/nMu94PB7Zsbil8rxHAt6IxbRg8Ji8/t7+7HL/EBgxQw3NDerc1xmofzGfY91d3Z6v7yvsz+RI2lNoTAD+jAQAMMQs0z5ZHk86amprdMb5pxY9zsP3PaoHfv9Q4L19jU0NOuuSM3wr+l5rXyVJeurxZ7T5sae1e/vrisVjamxu1PJjl2jOQu+qzD2dPXLkyJBxxI2OYRiKxWOHji8ayAyoY2+HjJihmBFTvCaumrqh2Q4Yi8U8J+Nv7tmracUXoz7iZ2LWgll6btNzQV/bIOn7lml/IpVO/m3RkZSYZdrHS1op6SLLtLskPSbpbZZpT5Z0SiqdDHPZp+s3zpBxgaQfhDgWKp/fG+Z9JRzbLwH2yxKOHQnLtJ+SdHADv+9WuIbGBi1sX1DaoEpsoH9AHQfcJ+EtrX/e8lXMXvyjOMo7mdDX01fQ5+yu7bs92xubch+os3unZw0dQ9J0SZvyDgjAEUgAAEPvG3K58TnWXKFV644peoDt23bogd//SQMeSwgNw5DjOIrFDK1ad0zeZwEvWDrv0FOLoHp7el1vSBzHyX2eccbRgAbkDK7kPrhPMVFbo7qG2rzGL9QNN23ULZ9Oue5V7O/r18BAxnOLRL5aWkdo5OiR2rtnb9CXGJL+2jLtO1LpZNnWBrBMe4wkW9mCX6OUfcpzsrJPAWOSHpTLE/sCbZP7Xv/viQQAjnRA3k/hPVdvFcoy7WsljfTp9l+lGDsKlmlPkPScfPb5H2QYhmbMm6FRY1pLG1gEXt/5uvp6c58uGY/HteawFXa1dbVFLcU/nOM46u3Kb1//QP9AQQmAqTPdjzCUpHmL5+T8esxj24AkJ5VO3pl3MACOQg0AYAhZpn2eJNcKRmFM/iVpZGuL7+S/dfRI1TfU6503XJr35D+AQ3cwXQe61N3Rre6ObvV1+x2x7S4zkDmiSFF/b5869naoY2+HeroKP8IoiFgs1r92/WrPCoovPPNC6OPOXjBLI0e15PMSQ9JvQg8kXBlll1GPllSn7OqFemUT1DFJtZZpuxyPmb9UOjlP0mblrgVgWKYd4iM3VAHvR5nSAyUa1/dEilQ6eVeJxi4py7QvlPS8Ak7+44m42tcsr4rJvyS9vst9FfuCZfOOKGpoxEpzBHBQpRp/zNjROb8+2uXrB8OxTPuzJQkIGGZIAABDy/ZqLHCf3FEaXJbbHW7l2nZZH7jyiOWHIXpVUld/X78yAxkN9A/kfLoflv7efnUd6CrZ9SUltjz9wjKvDvv37i/JwLMXztasBTPzeUmzZdpfLkkwIUilk29IelLZCb9x2K+DDEmPWqb9zyEO+6DclxvHLNMufgMHqsWTym4DyLncJ5VOXlqicf0qv4Z7LmxELNP+D0k/VDbR5ysWi2ni1IklmYh6Fakrpd4e96fwY8dn6wF3d3Srp6un5MlsP3UNdQW9bt+b7kX+JOnZzVsKuq6k9xX6QgB/RgIAGFq/92q8/T+/Hcog3/iPb3m2t7SOcF2SF5JJjuM09HRGdzOTGciou6NbUnabQMACeoHt3nFor2LufQAlPKmpdXSr5i2Zq1iwLQaGpHdZpp0p40SA8Zb/f6uYpI9bpn1dSONd4tP+cEjjoPId3IoS9WzR683SUQX+jFqm/TlJ71HAe89ETULtxy3XuIleOzAKF8Vxerl4Hes6dkKb+nr7NNA/kC0AGNLy/0IFLRj4Vi2tLZ4Jlr0epwD4qLqjL4GhQAIAGEKpdPLvld1jmlNvT+FL5KXscTovPf+yujq7Pfvlu3c/H537O9WxtyNR6I1EMQb6s4UD+3r61LW/S31F/n0e7rAnUjnvcuKJUO5TXLMWzS3Nal+z3PNm8i0MSTdYpm2FEVjI/i1AH0PSf4Y0nt83pyTLYFCR6uUx+bdM+64Sjeu1PL47lU6uLtG4JbHxeLtO0gcUMJESi8W0bNXS0gY1BA7sO6A3X3c/qXV026i89+mXkuM4BSchvE7MyWQy6tjfkfPrAEqPBAAwhCzTPterPciRc162PvuifnnHbzyfdIyd0FaKPf/KDGTUsa/DtVDeUOjt7lXX/nC2BjQ1N3p3cA7738L5/gDMXTwnn58TQ9LXioqoBFLp5GZlK//7qR084rBYu/w6DB5NBtzr074u7AEt0/6+vJNQrknjcmSZ9kbD0F4FnPy3jGpR+3HLSxzV0HjmiWdd22bOnR5qkjoshcT0/NMveJ5gcGBfh/bvO/rHuLurx++ztXxuKIAKRgIAGFo/kNTs1jh+0riiLv7bO3/nWm1Ykq688TJdcs0FRY3hprertyw/qjOZTCj1B869bINne39/dEs3249bns8eWcMy7aHdWJpDKp08RtknhC/K+yenwTLtPxQ53GeUrUDuNo6jEkzsUHlS6eRnlK1h4ibU+yjL/ECdJL835TvCHLOULNPeLimlYrDU6wAAIABJREFUbIFPXyuPX+F7dGyl2rPrDc/2t110eklr4xQq4+T/VH7Pbvc/ayweU01tTc77m8amBnV0eOZ4Kyr5BZQrEgDA0HI9ty4Wi2n9mcWdMDXgMwkd0eKaeyhYb3evOvd1hnt+cch6u9yPHwxqREuz6gsskFQKK45rz2eXcq1l2t53o0MglU7enEonZ0iaI8lrHeway7TbihjnM5I+Ie+/Me/CGRg2UunkZLn/PBqWaf9reGN9vkfeRzQ7qXTyhrDGKyXLtH8haXzQ/kuOWVzCaIZeY7N73UPDMLT39b1DVpfAk6O8kvmO4+jBdO4SFYYhTZwyQbPmzchZI6Crs9trLEfZ0yMAFIkEADBELNNukscEZMqMSaqpK+5c+1g891bneCKuMy84rahr55IZyKivp688b2IOk8lk1NPZU/RJAY1N3tsAnnxoU6SFwxavWJRP7YFWy7Rf9+8WvVQ6+by8l+kbkn5e5DCfcPm6M3j9vM5bRPUa3A7idRi6z36gUJX3m+sgy7RflnRGkL6GYWja7KmqLfLzrtzVN9S7tjly9ED6obyv2XGgUw/c+5Ce3bxFr7z0qn72w5/rpz+4U4899KRq68P5+zQMI68SmF/97Ddc7wEcJ1vn4LiTcpew+P7Xf+QZigKeHgHAGwkAYOic7dX48tZtagxwfJ+Xsy46PefX4/G4Zs2fUdS1cxnqI4ui9uYbez3bvY57KoW6+jotX71MiRqvB4hHGG2ZdmajaXtNbiJnmfYTkib7dFtumbbn3aKP7T7thmXaG4u4PqrHS/KYAjlyPhbWQJZpf8prLGW3rpQ1y7S7JE0J0tcwDDU2N6ptfMELeirGlqc8Hl470muv+L0l/dkd3/sf3f7l7+pH37xDmx97Wvfd84B+/+s/qONAp7o6u7Tj1Z2qqatRvCaundvdc6lBjkJsGBH8PuSOb//Mc3Vdoiah405arYbG3MmQAPFU5/4QIGKB7xIBhM678rlT/DnFk6dPkmEYR2Xji13+7iYzUFkVfDMDGXUd6FJdQ13QI/WO5PMsbqhWQixeuViPP/h40O+HYUjdlml/OpVOfrTUsQX0eUlfkvdEKCHpQsu0/zKVTn62gDEulvRCjq8fPuYDBVwXAVmm/UlJu1Lp5L8f9rWHJM2UtFvSJGVPbOiVtEXSbZJul7RU2QnmMZIeTKWT3yxxqB3yWBFiyGiWFE51Uclvef+PQxqnJCzT3qzsyQmBJGoSml/CU2jKyd497gnjeCKuMePGBLrOD2//L3V2HPnj5jjOEQnn7dt26NEHHte8RXP0mzvv0dQZk2WefNxR1zJihpwB78+pzEAm0MqyPbvf0Guv7PDs09jUoITHteYsnK1HH3jc6xIp30AA+CIBAAydVyVNd2uMuyzfD8pxHPV09+achLpl34tRqqRCqWUGMurv7VdtQ/7LJePxmO+xRT3dPaqrj7ZWQDweU/ua5erp6tGTD28K8pKYpA9bpv1cKp28pcTh+Uqlk7dYpn2ppFN9uhrKJtLyTgCk0smtlmn3yr0Oh5NKJ5/M97rDWbaAnbFaUpv+f/buO0yO8zoT/ftVVceJmIjJGZkABiCRigAhkmJSTrYcZKllr+x1UNte+1577+7ad72Pfe3d9aq1vg6y5aZoK5CKlCVKlEQRItkgAAIgiJxzjpN7OlXtHzUzmNBdVR2nZ+b9PQ8fAlPpA9Dd1d+p850DnADwXwG8H/e/ayQAnAKwD8B7AVQASPhU/6pgKPApn+oPAlgNI7RWgfvBGBeAtQDWAHgfjJT7Xoyl5ftU/0eCocCHxn797wB8LxgKXMvhH+06gAaT7X8FIFftNc2WnmgJTf+PObpOzo3VFam0u399Uz2a2hrzOKLicfPqzZTbahfX4Mn3PWYZhL588Spe/eFrtjrr6LqOXTvewt7Q29ASCdy4ljwLwE6QOBKOwFtmvcrl689+2zLobVXkcMujG3H80ElERpNnEwZDgc9YDoSILDEAQDR7/hDA60jxlLOlwyoD2tyhfUew57W9WZ0jHdHR4uldnK5YNAZJlqDrOhwu+9nwdY11uHLBrEA4MNg3CNfi2SkW6PK40NbdigunL9rZXQD4e5/q/+1gKLA6z0OzFAwFHvep/iGY90MHAMWn+v8oGApkUojtFIBUlcfEJzb9pviXXX87J9Zczwaf6i8F8CyAPgC/AGNCLsN4LSX7XFMALB/7b/LPPulT/Z+0cUkBYHuSc39wrJ7FHRhLR/7ep/r7AdyDkSmgAfj9YCjwd7b+YDN9AYDZsa9neN5kxmtQJBN57s3PF+XrcayziO0oalXtogUz+QeAu7fuptxWU1dtOfk/ffws3vzZnrSyyjRNQzQShSRLePTpbbaPm85OJuIX/kfQVjChY0m75T6KQ0kVACjK1z7RXMQaAESz5xtI8UWvrqEWT6VYv2/X8UMnEUvxVD4cHs3q3NPFIjFbTyWKWSQcQXQ0itFh+3837//4M1Y9iwvaDjCZ6rpqdC3vtLucRABY5VP9/yHPw7IlGAqUArDThDqjqujBUGCV2XZFdiR8W367oIUci5lP9X/Wp/ov+lR/xKf6NQCDMJZS/CqMp/IOGN8r8vl3lurcVQB6xsYhAVgEoBPGpNQN4G98qv+FDK+5yGRbJBgK/HOG503G7IP0ZA6vkzM+1f8c0pj8d6/oQntPe/4GVITMuuKcPnYWgwPm3e3eCu3PeEmZltBw9J3jGR3rcDngSdG9IBKJ4oufew5/95f/ZLvrz9Z3b7HcZ3hwONWmuf0lg6iIMAOAaBb4VP+/AFicaruiZP/WNJvwlZZZPVRNTyxqZ442N6Tbh3k0RariOIdz9uvrVSyqQO/mtdi/M3lrpmkEgL/0qf5gMBRI/diqcFoBvA2jnViqF3XKpTQ2hJG6srSAkL8Hi4Kd851P9ZcDOA7zNPhiJwH42NiyjzMwsgU2ALgdDAWsHkWb9afLden6uwBqU2z7pxxfK1dsvT+8pV50L+9Kp0jpvOFwOBBJkSUXi8Usl9DFYtndY8+cOIerl65jw8Pr0NrRYusYSZaSdhK4ePYSQj/djf676bUtzDarkYhyZ+F9ChMVh+1mG7O92QNAn0nBoaoaswda6dF1fc4//Z8uPBi2Vfn49R/vtAwYlFWU5WpYWVu5bgWO7LdVE0AGcM6n+j8dDAWyqbSftWAocN2n+h8HYFYZSvap/hvBUMB2z/FJXgPwpMn2mZWz5jGf0RHiMRhPzffCeC28jLk9+Z/MAWDZpN83+FS/DiAWDAVSTebfBvBLKbaJsRoGh7MdmE/1nwGQ6gNDD4YCf5PtNXLJp/rfDeNeVmq1r9PlxLLVS/M+pmI1vWjfZJIsYVF18tIJO3fsxmmz7gGTJCv4O07XdYRHwti36x3bAYBk9/VvPvcibl2/nXY2wr//v3/N1n53TJZKwMg4IqIcYACAaHakfOKkKEpOnhqbZQB0LevM+vzj4tG5WfzPjKZpGBkYgbfcPL2/bnGN6ZcuAEXV29rldsFb6sXI0Iid3csBfMOn+s8HQ4GOPA/NVDAUOOJT/QmY37PqfKr/bjAUqErz9H8K8wDAIp/q3xYMBV5L87xzgk/1lwH4GwBbYPyb12BhLg90jNUROAejNsRfBEOBg2PbrKKBGwFkFQDwqf4fw+h+kOqDu2jSrHyqfxmMDhmWE38AKC0vxZJVPfkdVJGTJIFU9WI7upInMN24etPW5N/pdKBnVQ9qF9fgzs27OLQ3+UtR13Uk0liSpus6oqPRKVkA927fS2vyX7GoHO/52FO29//+118221zuU/2/GAwFvmL7hESU1EK8yRMVg5Sz8w3bHsTGbQ9mfQGHI3UQYcnK7qzPP87u2r+5ZvzLj5mlDyyBbFK8Kds2jvmwbPVSCCmtcbX7VP838jUeu4KhgANGUTczmaS2LLfYLgB806f6590Mxqf634KRCv8JAN0A6pDj7wWT3wPZvB+EEPmtLGCogtFa8OMADvhU/3cBIBgK/DeL43LRm/wxmP8Jd+fgGln7lOovgRHsMJ/8C0CSJFRUVSz4yb+u66hrrEu6TUgC6qPJk4zefG2P9ckFsOXxzahdXAMAqK6rMn2fhUfSq/8Ti8Qm7oOH9x9FIo1Wv62dLfjFz/wcKhaZNbaYyux+OmZWg9FE8wUzAIhmR8o79Juv7sJv/F/20uXM1NRX4eLZ5E96++72obLKdremBSseiyddAzllH5MlALIim1X0njXdy7tx+ujpdJ7kBPI5HruCoUDVWPG5lH+nPtV/LBgKJJ3Uf0r9rCIgggC2wUi1HoBJLY5JagCc8Kn+GIyaAbdhpMhHYKTHfwW6/mZw5+fnWjQs+0ijCSEJdC/vwvXL16FpOlo6miHJEs6dPI/wcBiyLE8EEB0OBUKSoCU06LoOWZHhcDoQi8bQtbwT9WMTqPBIGIf2HsFoeBRaQoMQAk6XE0ISGE1zcmM1fADv9an+zwP4Lxb7PprNhcYyD8w+J3QUyXvw2VBg2Kf6LT/TXG4XVvauKMSQit7hfUdSrvFXZBknjpzC0pUzgyTlFWWIReMIj6RePrA9SXX/NRtX48Cud5Lun0khwVgkhsvnr+CdPYdsHy+EwHs+ZpZYleo40wBAFMD30z4pEc3AAABRkcmw0O8M7/nYU/j7v/pi0hv2N597EU9/+Ans/OlufPRTH8zqOlrc/hOBuUbXZqZATrZrx1umxyuKYpW2PivKKkqxav1KHD1wzG7RwxdQPGvA78CYkKeyLNUGAbEbRv/48QlMOhkDAkbBNweMHvXjfgPAr0OIsE/1nwPwx8FQ4HtpnLdgfKr/z2FUyf8zABfyeS0hBNTHN0NRlBnt3uoaUtW4s+bxerBhLENqZDgMb4mRna8lNIwMh3Hn5h1cOH1xYl313dv30i7sOfmPAeB3xv4zk+1M1+p1ODrbtTjG+VS/aeeMcYos53soc4amaanX5gNoaEpeuiQeT5hOuFO1DqysqkD5onIM3BtIe6xJxxGL4+TR00iMBdzsBAEybfGo66bfJ0aCocCBjE5MRFMU3RdTooUul2njT3zgUbz8nVdm/DwaiSEWjeHOrbuIx+MZdx3QNT3j1kRzRSwSQyKeSNoKaXFznWlibmQ0UrSfsQ6nA2s2rMaR/UdT9VyebLFP9ccBfD4YCvx+AYZn5q8B/LnZDj7V/68AggB+H8BQMBT4+bFNuYhWTX+Djve8L4FRLf7FsZ7or8OY2H0xGAr8Qw6umzGf6v8ygPfDGOP4pDanOpa2o62rFQAwOjIKt9ed60vMMD75B4zJUGl5CUrLS9DW3Tplv52vvIlYNAbF4UDHknacPHwq10PJuDiZT/X/PzB/+h8OhgLmxUgKYKw45E0AlqljQgi02+j3vhDEY3HTIrmJeALllTNT5L/8Ty9YBq4kKfXT8nWb1+JnP3g96f354L7DWL3eVhwHAKA4FHi8HjicCkZHBYSePAhQWlaChubFqKmvxrJVS2yff7KyijIM9KV8O1X6VP+pYCiwsNeUEOVA0X45JZqvfKr/t8225zIA0Lk09XK5yxeuQtM0/OP/fBb1jbX48Cc+kPb5C7H+Px6P4/ihkxgeGsG5U+eRSGhQFBkdS9qxQV2f9+sDxtPFRCIBedpTrfbuNsvKy5HRCFxuVyGGmZGV61bg7PGzpl0jxsgAfs+n+n8XwH8NhgJ/mvfBJREMBf7Cp/ofg7FmOpVfwKSq7T7V/3N5H5hhPBjgAfDE2M8e9Kn+P7HRai4vxtLLpz9hzuxDRmCiE7cQgMPlRE1dNWobaqdUMS/E5D8dWx7bPOX3p4+egZaqIltmLAMAPtVfDeBZAI3BUGD92M++CODTFodWZz26LPhU//8LwA+jQKTl68Zb6l3Q1f6nGxocNn2t6bqOKxevoan1foLVobeP2spa6bAIsigOJWmLXrtdACZ7cHMvjpeV4J29hxAbC2hMvu9JkoQP/+L7J14hiXgC4aFw0sC5GfXRjXgh+O1UmwWA3FUwJlrAGAAgKrx3mW3UNA2RSBSuHFSPv3Tu8pQv7ZMd2ndk4tc3rt7C3//3L+I3/vBX0zp/Ptv/6bqOnTt24+zJ8zMm2IlEAscPncTZE+fw8U9/FLdu3Ma1yzewer1Zu+7sxEZjkEtmprVapUQW8+R/XOeyThzedwTRiHnRwzECwJ/4VP8fA/jXYCiQ3osmN47AeB+legRWTAVuBYxWcxqMieKXAPxZMBS4lY+LfWrLZyUhxGUA9Uj992A7ACBJAk6XC13LOlA7lrofj8XndC/3letW4NSR0xgN56RmgI6xJSE+1V8L4G8BrAEwCuPfoApG8Gzi79yn+s/CmFDbmdxf86n+e2PnGgKQALADxjKOWl1H6Nmdgby0YvGp/r+CkUVjK5/f4/Vw8j+N2VP6cRfOXpwSADiw56DJ3obK6krTNPsj+48mnfwDRlCisqoCQ4PDKC0rsbzWuGWrliA8HMbpE+cQi8Um6nW4PW48/cHHZ3yqaAkNI4Mj8JbZT2CprqtGeaVpFkDR1dQhmov4RiIqMJ/qb4fRaioluz1zrVy/fAPf+YqxHDmdVH1JkrBx24NYu3G16X66pmNk0FZLubQM9g/i21+1v4y6o6cdgI6b124jHo/DW+LFkx94DM4ctFMcJyQBb6l3xqfmP/7PZxFP0VpJkiSs3bQmZ2PIt/OnLuCueR/m6TQA3wmGAh/J05BS8qn+2zAmV1P+ReyuUZ0lOox2bjKAW8FQIKd1FXyq/6cwChxmvQBblmU0tjWgrbs14yVCc0E0GsObr+zKxWtGQ+EDTxqA8wD2ATgQDAVMl8akw6f6jwNYApvfE+faZ10h7d/5dsptQgj0blyDVWuNuqWv/vB1XDp/2fR8Qgg88vRW033M2gEqioJf/LWP4fTxs+jOoCVwPJ5AIh6HEAIOp8Mya9HlcUFx2v8MuXLhKr77tZdSbdaCoQALTBBliQEAolngU/0pv21KsoRf/wOrrFD7Xv/xTpw7dQHDg8NpHysrMpas6MbWx7dAkqWk7eOG+9M/72Rvhfbj+OGT0HV9yheJdL+QCzG1gKIkSfjlz/x86gPSJISA4lRmFAR87m+/mvLvVgiB3s1rczaGQojH4zi451A6h+gA3h5Pa843n+r/HwA+A6Mgn4IcTHbHTa5KXyAJABcB/FEwFHghmxONpfpXZTsgWZFRVVuFnhVdcOYgC2muuHT2MiKRCO7euoeRodwHNQskAeBfdR2ffnZnIOM1Dj7VH4bR5cIWSZKwesMDtp52L0RW2VVPvP9RLG40CgE+H/wmIhaZWDWLa7BqnXXdyR0vvZZym8PpwNIV3Vi3Kf/3J0mW0loKsOOHr+PYOydSbWYAgCgH5m9Yn6hI+VS/acp0rlPGt757C/rvDWQUAEjEEzh97CzaOltQt3hq5W4hRNZpwN/52vcx0He/UnE2T+GmH6ppGl55aQfu3LqHRCKBlvZmPJyi37K98+uIR+OQHfKUWgCp2jsB9tI/i42iKCivLJ/y72JBAFjnU/2HgqHAA/kal0/1/wmA/4T79628tFhUFAWJRAKNrQ3oWdmN/TvfxmD/ECRZgrfEi8H+jOu9JSPD6Gv9NZ/q9wVDgafTPYFP9X8SwBeRZSDE5XahoWUx2nvasjnNnNXS2Wz8YqyB5K5X9+RqiUAhyQA+KQR+xaf6RwH8aTAU+Kt0TuBT/d+Azcm/EAIutxMr2O7PlMPpSBkAEEJMTP4BIyPFip3JP2BMvLVE8jiQJMYy2gpAS2hpLRsaGjD9rmJrnRoRmWMAgKjw/pfZRk8eCmi99+eewhc/95zdNd5TaJpmBA+mBQB0XU+5xtCO73/z5XQmmRm5eun6RFDh7MlzuHDmAra9+2G0tDdldD5d15GIJiB77s+1vCWelFX0c1xorGC6V3Th6sWruH75RjqHrfSp/m8HQ4EP5WocPtVfBuDvAPwcjPZ7k6U9+Xe5ndj86Ca8/vIbEwEjIQSEZKSy9qzsRlXN1Hp567b0AjD6zzscDly9eA3nTp2fUv8iB8sOBICnxjotPBsMBWytARprO9ie7sWcLice2roeDqcDmqZDSpLZs9BteteGuRoEAO4Xovz/fKr/vcFQYGaz+NRs9YUVQqCyutKyEN1CNxoeNQ2+T856O/z2UcvPkcmdL6woioJoIvk93+lyZlypPxOxSMxWAODw/qO4d6fPbJczORsU0QLGAABRAflUfwuAUrN9VqxJ2cY8K7/6u7+C737tJdy9dRej4YjtCYsQAhWLKqx3TMO3vvxdDGWQkZCumcUDNex4+XU8+YHHZmQ02BWPxeFwOSaWQ9ionj8nNbY2wuFwGIUk7REAPuBT/b8ZDAX+Ntvr+1T/eQCNmDnxT5vL7cLKdStQXlkGwKgK33e3D9V19guse7zGF+/Wrha0dDTj+pXr6L83iJJSL7xlXhzZd3Qi4JNFQECGURXeNAAw1tbv48hgzbnH68bG7Rsmfs/Jf2qb3rUBB986nG5djGIiAGzxqf5zuq73PLvz80nTlXyq/z0A/jOAh2DjNeX2utHR0w5PGpPRher0UfP56uRJ8anjZ81PJoAVvcttX9vldqUM+g8ODOHQ/iN4YF3+CudOZrdg8O7X9lo9qPhETgZEtMBxHQ1RAfW2bmoEYNoG8D0feypv11+6qgdrN67GQN8g7ty0/lIrhICsyCgp8WY8YZ7szq272LfrAG5ey0sBdNsunbuMVVmkrerQoTgU3L19D4f3H025n+JQUN9Un3J7sSspK0E8lkhnTbQA8HRv66ZPH7i0+3OZXPNTW/xyb+umGIzWdVndo2RFRnlFGZb3LkdZxf24myQZ6fyZEkKgrKIMNfXVqFhUDm+JB23drRCSgMvlRM3imokWkJmcvrd109He1k2tva2b1h64tHvKC2ys0N/7kMbkX5ZlrFq/EktWdqO1K/0WYAtZfVMdEokEhvqHirm4pBkJQLkQ4td7WzftOHBp97XJG32q/xiA3wHQDBtZNYoiY9X6VXDksMDqfHb98g3TTDCP143lY50T9u86YPoakyQJPSu7bV+7oWUxLp29NGN53ORrt3UW7vNgev2cZN56fZ/V+yxx4NLulBUCicieubdAlWhuM3/sXYCHceHBMM6ePG9rX0mSULe4JqNKwckISeD86QvpHSMEJrIkhfF7SZKyWl8fiUTxna/Z7zIw3XiP5pOHT5vuNx/SY1s6m9Gzsjudv28JQJtP9e9P5zqf2uL3+FT/d4SYqJKfMZfbhWWrl2LrEyp6N69Nq9VVNtq6WrF87TK097Shd/NarN24Gt5Sr2WV7CSeB/ADAC/4VP/LAOBT/b/lU/0xGO0PbZ/Q5XFh65Mqquuq5nTrvtnUtawT2556GE1tjZn8W0JIxmeW8VkmJj7DZFmG2+NGSZkXZRVlWPrAEjS2NsDhdMDldqKtuxXq45vRsaQdS1b1ZHx9GO/JxQDe8qn+r4//0Kf6DwJYBpuvJyEEVm8w7wxDU1mts3d7jCV/mqZB13O7ZMzIREq9/cKZSzm9ntVY7O1oucevZDkUIgKXABAV2hNmGytznGo/3ejwKDRdS2vt/mPPbM/JtS+du4zr126m9RTN43Vj2eqlcHnccLtdKb8cnD56BpfPX0lrPAN9g3ju77+K2voaPP2hd6d17Hg64+H9R1Lu09TWOFJWkUYD5CJWVlGGtZvW4J09B6ElNAgh7NQ3eMCn+ncFQ4GUlRc/tfmzQkjiXwB8FEDW1S+FENiw7cGiSU2urK7Ehm0PAgCGBoaw9w3bMZFJIS+826f6jwJYinSC9gJYu3ENSssLE/xYCHpWdqOtuxVXL15DJBzBYP8gYrH4RKaHEAJOtxNtXS1obE3do91MQ8tiLFnVM+Vnbd2tAIwlTaPhCPrv9iORSGSSkSAAfNin+qMwgmxpRVFrFteke70Fr7K6AoMDgylT4MeD67FoDLKiQDO5N5eNLWFKh+lrpICrfyTZ3ktNWA+KmctEOcAAAFFhmS7gG85j+6nRkVEk4gnbVcyFEBkXy5tu547dOG21vnHytSWBziUd9ytzW+he0YXIaAS3b9xJ+0vxrRu38bXgN/ELn/7oRCtCO+cYGRpBzKQDQH1T/WUYfbTnjTUbVuPimYsY6BtANGIZAFAAbPCp/ivBUGDGC8mn+v89gP8IY51/xukcsiwbdSqqyvHAg6syPU3elZaXomNJO86fujDx+preujIFAYvPjWTWblyDyqr8BhQXIqfLOaVTQjQSxe0bd1DbUAtHnjMshBB44EFjzfbkqupXLlzFqSPm2UiTSMjg/dba2cIAQAYun7uScvLfu2E1lqwwUvqPHjxhGpgXQqB305q0r5+qtakQAuUV6QcUMjWeNWfFRmB5zvboJComDAAQFVaH2Ua7hXLSoWs6IuHIxA34B9/+seUxsiJjyyMb0ZGjlmBnT523vW99Uz2Wr1ma9jVWjrVGMtq2DdqZWE2IRqJ44Uvfxsc//RHoug49YX3wt/7lu6bbTx89s6R7RZf9QcwRrV3G08j+ewM4c8yyILMA0OBT/ZcALAuGAsM+1f8RAF+AscZ/fJ+0ebwebNz+UCaHzpq27la0dbciGonizs27OHn4FIxuhrmjKAoefmJLTs9JqTldTjS2NhT8upOXczS1NaKprdG073s2KhZVTJn8O11OuD0uDPTltCXmvDPQN2A6oT3w1iGsXLsckiTh6qVrKfcDALcnswSpZJN/AIAARsMZ1SiZbX842wMgmg8YACAqrB0APoQUkx49x5MBABgZvB8w/943fohRi8Jkv/Ibv5DT6588ejplL+LJhBB45OmtWV9vvG3bsXdO4Oa1m7aDKuGRML76xW/g5z5pr4udVReD8EjY1nnmqopF5XB5XIhYf4kUMAqMDfhU/0UAVQDKM71u59KOOV/IzulyoqFlMa5dupazSZTL7YSsKBNLDmjhWbV+JQ7vS71M1a5HAAAgAElEQVQsKRN1jXVobm+CEEarTCGMGhtkLW7x1FvXdex6bS/WPLgKd2+bF+VNp/jfOLOn7pKQEI1E4XQ7ER1Nvz1wJuLROBSn+bSjtLwEg/1DKbfruv7lXI+LaCFiEUCiAtK1xN/A7JFfjuf/oyNTe1hb9Ne1vU7PrnOnL+Dq5eu29n0oxxOX5WuWYumqJRPt+uwYDY/i+9982XK/c6fOWy4TmFx1fr5q62pNpyiZBKNnfUaTfyEJNLQsnvOT/8nWbenFlsc3p/UaTcZT4kFNfQ0n/wtcTX01tj+zDY2tDVl/lkuyhM2PbkTXsg54vG6UVZTC7XFNTP4TNoK6C56NNLTKReW4df2W6a5rNq5GVW1V2pfv7xtIuW28hkShJv8AbH3OjQyZBs51IcQf5GxARAsYMwCICujZN/9G96n+GwCS5oxWVud2ze7kJ+9XLl61nLSWlua2YNjenW/behJeWV0Jbx4Kty1urseimkoc2nsEw4PDttb237l1F4lEArKcutbQ4QPHLc/T3tOezlDnpNLyUlTXV+NOBrUXbJ2/rAQPbl2f8/MWE6fTgUee2op39hxC352+tP8evaVeTvxpiiWrerBkVQ/2v3kAA/dSTwJTcbld2Lj9IdPOH6MFynASksjL0rhC8Hit72k9y7sQnhaon66qZlFGn69VNYtMtxe6raWd61nUABAAPgjgz3M0JKIFixkARAXkU/01MNoxJfXIk9mnwI8bGRyZklFw8/pty2Oe+uDjObv+i89/33LyL4SAp8SDtRvz11rK5XbhwYfXYfmapbD7sPqrX/yG6dgdFmmMhayuPNtaO1tQu7g25+ftWNI+7yf/k63Z8AAeeXortj+zzdb+QgjUN9Vz8k8prdu8Fh6v0WbOzmefEAJt3a3Y/OhG67afmbUjTIusyFBMArHFzqobieJQ4HA6cOSdYyn3cXtcuH7lRq6HNqGYgit3bt61EyToL8RYiOY7BgCICus6TKaH9Y25mUiNDo1C1/QpN9Orl82LDNUurpnoSZytG9duWa5t3v7MtruPPL0VGx8pTCG3usY6dC2zV5RP0zR86yv/lvJpxBPvfdQ09d3pdGY0xrmquaMJ1fXVmfYon0IIgaraqonWZwuRnWwYl9uVUbFMWlg2bt+AprZGVCyqgJQkBVsIAUVR4HK70N7Tho4l7bbO63I7rYMEJmTFemKfiCdMO63MBXbuqWY1cqKRaMbx5Hf2HLTcZ3CgcIUcJ2fVhUfCMyb70ait5QjmxRKIyBYuASAqrLwH3TRNS1r512pS+tCWdTkbw4kjp+xE8qsAJFDAvr7NHU24dO7yRN9uM4l4Ai8+/3186BfeN2ObJEum7QKVPLcDK0ZtXa1o62rFlfNXcOPqzbSPlyQJazetRnllxvUB540NjzyEd/YcQv/d/qmvMQE4FAW1DbUZFQWjhalnZTf67/bj8vkr6L9rPEDVdB31TfUoKfVCUWSUlJWgpMz+EjBFUeB064hGolOeIk/+XNShJ61rI8kSvCUeDA3YW5Y1t6X+88XHghtmE19Ny7w08PCgecc8SZYK9nkrhJhSA8Dj9cxYamenWDCA/5X70REtPAvvWypREeu725917+54NPkTk4rKMly/ciPlF66auuqsrjvZ3Vu2g/QFz+/c/OhG7HxlF6IR66cNg/1D6L83gIpF978kjYZH8a0vf9d0rWK++4EXs6b2JvTfG8Bo2Hxd6ziH04GGlgZ0Lm3P78DmmDUbHsDoyCiOHzyBWCyO6roqlJSWoL6pbraHRnNQRVUFKrK8t0zndDqgjD3JlyQJuq5D03RIY5lAo6OjiMcSE/ccIQTcHhccTgd0XTfW99touTqXmVXiB4Dzpy8gGo2Z7nPt0nXUN6b/vjfNyBJAbX1N6u05Jikzn31Mr7NTWm4ZgBrVgbdyNyqihYtLAIiKiEUBHFucbmfSG/+Ghx/Exq0PJk3btJOOmY6ExZ8j190G0rXlsU22n9Lv331gyu+//tx3LNs7tXYt3PR1AFjRu9xWqzBZlqE+vpmT/xTcXjfWblqDh7auR+fSDk7+qehIkjRxTxFCQJYlCMl42uvxeuD2uKAoMiRJmpj8j++rKIpxL5h2uxKSyPk9abYoY3/eVN7ZdwS3b5jX52ntzLDzidnaAR148v2PZXbeNDhcDjicDmhxDeGh8ETWQzIViyqwZGW3WeAi/mwoYH7zJSJbGAAgKpBPbvFbvt9OHT2T9XWmr/2frL6hDk6XA5I09iVNCEiSQEmJN+mygUxZPf1dtW5lzq6VKfXxzbbWsF46fwWnj5+d+LVVyuqajasnvuQuZCvXrUiazSLE2OtOltC+pG0WRkZEheJwOuAt9aK0vGTG56LL5YTL7YI8+X4kS3A65s/np2Vau65bdguMRqyXrCWTKhsQMO8Q8JPvvYpvf/V7eOWlHQiPhBEeGcWu197CD779Y0RsZM5NH0MsGjOyQxIaIuGI6YOOG1dumt2XS3ybfmsBldglyp+Fm6dKVGBf2hnQfKo/CsCJZLF5AWzMQUXvkaHU6/4O7T+CeCwBCECCBF3oEBDQNA3hkVGUprEG1IxZZWEhCVTVmrcnKgQhBBbVLsKdG3cs930rtB/dyzqxf/c7pvtJsmTaPnCh6VzWibu37uHSuUsTrwnFoUBRZFTWLEJNfe6WnRDR3CIkAYekQJYlGOUC9InJnxxPIJwIW06Oi10sljy9fzwQqukaNN08SDAaziwAYJYBcO9OH44ePIEVq+8XEv3Bd36M2zduT/ydD/YP4uvPfWdKXYfnn/0mBAR0GN8dAOATv/7xlNeZETDXjSLFilOB0z2zLpEOmD2MEMFd//8cf0UQFQdmABAVVupH3zm7raW+60uyBKfLAUVRICsynA4HqmursGnbQzmb/APmSxkcRfR054H1K21lAcTjxpc4q8yG9m4+0Z7MaFVXi61PqGjvaUPt4hpU11ahe0U3lqzottUnm4jmN0mSJoKn4xNjxaGgtLwUTpfTWK41z5776roOSRKQhGR5769ZnNlafadJJpqu6xjoGwBg1B762Y/ewK3rt5MGXKZM4vWx34/9X9d1/Ms/fC2tcem6jlgkhtGRmffTX/zMx0wPTetCRJQSMwCICkjX9XPCZIHbT777Kh5//7uyuoYkCWgpCiutXr8K3hIvbt+8A1mR0bOsC02tDTlp3zbuy//4vOn2hubFObtWLmx45CHsenW36T66Drz+ypumhQOFEKisrsz18OYmAQgYX+RdLqMWQGtXi1H4qwD9w4lo7hNCwOFQJp4IJ+LxiQmqJAkoDge0hAZN0yYmo8aBKJqpYklpCaKRCCKjM+8d8XjC1udhpsH5aMS8uOCmbQ/h3p0+/NvXf5DR+cfpuo7n/uGr2LBlPZY9sMT2cYlYAolYArLjftacxVLEIvlXJZr7GAAgKiAhxDmz7ZcvXM36GmZr1EvLSrD2oQeyvkYq3/rKvyFhseaxo8gKvrk9LpRXlmGgz7wf8oUzF0y3t3a16pgnz6nGv5Sa1jsYm+RP30cIQIwVBhPCWF4yvr6Xk38iSoesyGNPyzXILpfx+SKMIoGTs7cmdxqw+iwvpOq6KpRXluPgW4eSbh/oHzA9fnIHmnREI1HTyXRHTxsO7juCA28dzOj8M+jAntA+HNh7CB/5pffbr4Mz7Zbw0+/9zGxv6VNbPis/u/PzLARIlCUuASAqLNNyvrnoAmAnpT1fai3WdBdT+v9k67b0mqZLAmP9mE0mxDev3Sya2a1R3HHm68DuBHy8mnfqHYzJvyRLKKsohafEM2mCLyAg4Ha74HI7JwIBRESZUBwKXC7j88TpcsLhdMz4fBv//LEq0lpobo/bdCJuNVyXx53Rda9dup5ym+JQsPqhB3I3+Z8kFo3hx9971fb+07s9nDtlHmjn5J8oNxgAICqs1GV5Adut6cw43LM3yb57u890sldS5i3gaNKz5fHNWR1fLEsbJEnA6XaipMyL8sqyidZbsizB4VCSFykce6omycZaXEWRU7ZqFMJYtyokIz13PE3X5XaNtQQzns4JSUys7SUiyoaQ7AcvHTm4j+ZK/70BHD94IuV2q4BF/92+jK47vr4/GQHgu1/9fkbntaJDR3/fAI4fPmlr/+ldEiwegqTXgoCIUuI3M6LC+rzZRo83s2j/ZPHo7AXIB/vNUy9zEeDIp0yfVEuSVDTr/x0uJ5xOx8SfxelywuN1w1vqhdPthNPlmHhaNtGST0gTKbWSEHC4HBPFt4x9xrMCZLjcLrg9Lrjdrilpnk6XA54SN9xeN1xuJ5/6E9Gs8JR4ZjxZni0OpwOJuPk92Sxrz2odf2qpP39jsXjamRKSbDOTSwfisTiOHUod9JgsWSFAE7ypEOUIAwBEBRQMBf4AKQrZSJKED/3y+7K+hixLs3KbvHrpGgDzJxr1jXWFGk5GmtoaMzqurLIsxyPJnMuVfPI9vizA6MvtgdvrhsfrhuJQ4HAaE36HQ4HL44YsG8EAt8cNh1OBJMmQFRmeErfRRcKhTAQHJpOk+5W8iYhmi1kr2kKqqa9GxaIK00l+19KOlNt0XZ/xlNyOoYGhtI9Jxu1x413veQTbnnoYjzy9Fduf2YZyi/udrusYGhjGT76/w/L8uqYjHpuUGGl+63D4VP/P2xk3EZljAICo8Gbc4oQQxmRMyf4JueJUJvrzFlJjS4PlU5fahtoCjSYzrV0tGU1eiyXl1G7hJVmW4RibxLvdLuPXijyxVGCcJAm4PW4jYOBxz2p9CSIiu8Yzl4pB1/JOLG6uT7qtc0k7Nj+yIeWxDqcjo2VUkdFI2sdMVlJWgu3PbMOmd22YaPs3bt2WXjhd5vcaXddx7fJ1XL96w/Ja0fD9zH7Z+h5TPBUeieYwfpsjKiCf6v9kqm0jw2H03e3PyXVmoxBSIp5ALJo6XXEuPBV2upwZHdfa1ZrjkWQmkwm6kITlF0wje6D4//2IiADA7XVBjBUglaTZ70By+8adpD9vbmsyPU7NoDaNWbtaM5Isob2nDduf2YaHtq433XfLY5st/051XcdOixa74/sNDwzjJ/+2w7KLEICdlickIksMABAVVgeSLAEY72H8oxdfmYUh5caZk6YdDmf9C1i+FNOfSzPvoUxEtCDIsmzUKvG6UVJWgtLyEpRXlhlZUgX+yI7H4ymD44f2HUl5nCRJ8JZ40r7e8YP2CvBN1tjagG1PPoz2njbbx7R2tVj+XQ4Pj9g7mQ7csJEtACBs74REZIYBAKLC+gAK8PXD5XHl+xIztHY0m27XNK1oUuVzRVZk1DUWx7KG8er/REQEKIoy0alkPFDr8brhcrkKupxJluSUWXn37vbhq//8jaTb7C7pmq6xtSGt/eub6rBkVU/a1+lY0o5tTz5sHgTXZ1b6T8VGMF3XLTopEZE9DAAQFdaKVBuEEHjmo0/m5CKKc2aBtnxze9xwuVMHHsYryc8XsixjzYbVaLJI4cwHIcRE6v54dX5PiSd5iz8iIprgGmuTqigyZNnogCJPq3IvBHIWqrdqYZgqOyAyGsE7ew6lfb07N5MvN0imtqEWy9csS/sa4yRJwranHjbd57bN8WzY+qDVLhFdm4X1jUTz0Px6HEdU/CIAkj6mdTgdKC0rydmFJEVCIlbYlHCzwkM6xloaFXkMQJIly7ZNQOELGkqSBEmemRKqJbSxta4FHQ4R0ZwlhIC31GvcmMY+O2PR2Nj6eQFJFhBCmmibOtifXVV9l9uJyGj6a/OvXLiKtu7WtOrTVFZV4tql66b7CElA13Ws7F2e9phmnMvk5qPrOq5cuoY6i/ulEAI1ddVmuyQA/Pcvvfn59FsiENEMzAAgKqznU23IpNWPGbfXnVH14Ezte/OA+Q6TvmgVM8XmMoVIOK3+xZkR91vruT2upOtBjSyA/A+FiGjemfTZabRI9cLtdcHldsHldkIaKyTocDomlhIIYV04dbqyirKMlx1MaZNnQ32TebtdSZZQUVmOVetWZjSe6V774Rum2+2s7VecCm5dv222iwzgM2kNjIhSYgCAqLCeQZIigICxRj7XrNry5dLoaAEmxAVQXVtla7+B/vx1IxJCQHEo8Ho9cHlccHtctgMTRESUmfElVeMT/3EerxveUi+8pZ6MMvXqm+qhJ7/1m3K5XUamQhp2vPSa6XZJkrB20xrU1Js+cbfNquuQ3eyJ7uWdVrvkZsBExAAAUYFVIsVzcE3TsPtnb+X0YrnOKjDT1Npoucb/zPGzBRpN5pas6rFcswkgZ2v/J3/ZFJLx5dPpdsLjdUNxGEWsChnIISKimWTZyMYa/5xOh8vtgiyld4wQAvF4ek//D5t0FRjndOa2WKxVZkMkar30IRaJGXVtzM/FAoBEOcIAAFFhmT7GPXLgeE4v5i5xF6zwXntXK2oX15j2i793u68gY8mWrpk/0VjcXJ/10xNZluFwOuApccNT4obb44LHa/za5XLOq4KJRETziXNsSUA6SsrTzxzQEprtJ+ixaAwDfeaZaUIS2PCIZbG9tFhmp9lMfHjzp3ussgnmxhcIojmAAQCiwjK9UzozbPtjxlvuLVgtgKc+8DhkJfUfcVF1ZUHGkY2dr7xput3hdKB2ceYFAIUQkBUZ3lIP3B7XxBp/h9MBRVEK2p6KiIjSJyty2suyqmoWpX0dSZZQVlFqa1+H04HFTfUpM9jKKsrwyFNb0x6DlUTComiuzTjJ8cMnrQIAuauSTLTA8ZsmUWGZLpTPV38bT6mnYE+UkxWqGzcXJrfeUvPvGPFY3HLN43RCCJSUeVFaXgKP142SUu+U3tRERDS3jH+WKzaXaFXXVaNnZXda98F1m9emNabOZR1Y2bvcWDomy5AVGZIswVPiwXq1N61z2WUVABA2IwA2ljsU/xcIojmCVaWICus/A/hlAGuRJC5u1kYvW7LD+DIQj8ZttbnLRDweN01XvHj2IhKJBLpXdOXl+rlQUVmOvrt9KaMxpeUlpi2ZpLF1orqmG4UdBSYm/MDcCIIQEZE1Y4ItAzbuqaXlJSgtL0FTW6NloT4AqFhUjpIMCg7W1NegcnslRoZGcO9OH4YGhrBs9dK0z2OXgDAtcGg3U8JGzSLePIlyhG8mogIKhgJ/DeAokiXFCeDDn3h/zq8ZCUcw3D+MeDSOyEgETnduCwBNpiiK6RcBXTf6GhezkvKSlMWa3B4Xelb2JN0mKzLKK8tQWlYyVjHag5IyL7wlhcu+ICKiwhIClmnumdwD1m5ak9mAYEy6yxeVo6mtESvXrchrIVnZYolhzzLL6v528aElUY4wAEBUQD7VvxrAx5NtExAZrRFMRUtoExP/ycJD4ZxdI5lf/nc/b/qUW9d1HNp7OK9jyEZdQy2q66qgOIz1+MYafSOFckXviqTHCCFQkqRVkxCWVY2JiGgOc7ldll0Bpm93WNT7Ka8sy3pcgP2n75mKRmKIxVKn7gsh0NC8OFeXYxcAohxhNI2osFpQoMDb6IhpuYGcuXT+Mo4ePIE161fhnb2HjH7HFmvki/2J+Ire5RjoG0AsGkdpeQlcbhfCI6NJ1/8LIeAtTV33gIiI5jen04GwyTKA6U/gG5oX49K5y0nvlUISWLclP+v1c+32jdum23VdRzhs77uIjdo6xf3FgWgOYQCAqICCocD3fao/gWTvvRzf2hRFQSway+1Jxxw/fBInDp/CyEh44ho/uvpTAMCNa7csj++/N4A7N++iuq4qL+PLhfLK8im/93jdiMfikGQjK0DTjPWKfMJPRLSwOZwOJOIJxOOJGRNZWZbhmrb0rnNZB9p6WnHswHH03emHrutQHAoURZ4zk38AuH75uuU+re3Nts4lhLFMkIjyjwEAosK7CiMTYMqU36r3fDrCg+GJCWqunD5+Fvt2HYDTZbSr6+8byPhcsWgMh/YehhACjzyd+7ZE+TI5nZITfyIiGuf2uqHrOhLxBKLRGCQhjEl9ijR8WZaxav1KxKIxDPQNTmSbzSUDfYOm2yVJwvVrN9Hc2mh5LhuTf950iXKEAQCiwtsDIwCgY1IQIJu0eF3TJ3r/DvcPZzm8qRLxBF58/vsYGjTOm8tOBbqu47WX38DK3hVFnQ1ARERkRQgBWZHhliRA2AsUO5yOOXn/O7DrHct9NE3Dz15+Aw3NixEeCeOpDzyesiChrMiIm9QTgEUbZSKyj9E0osL7wtj/p2YAZJH7Nv60P9ft/WLRGJ5/9psTk/980BIaDu8/gsF+8ycJRERExU4IMbFUbD6zevo/LpFI4PKFK7hz6y6+8s9fx0vf+lHS/STrhyD5WdNItADN708noiLjU/0NAIJIseL/pW+8nNF5NU1DJBzB6HBuA+Q/fPEniOc4qJCMruk4sOsgEon8X4uIiIgKT9d03Ll1F88/+y1oibFlisIImkRjlvP7/PUyJFpgGAAgKqBgKHANQMqS8RfPXk77nMP9w4iGozPa/WXj9PEz+PI/voB7d/oyPke6SxoSiQR2v7on4+sRERFRYaRK5bei6zoioxG88KVvGdkSQsKlC1eMRZHmclvYiGgBYwCAqPBeS7VB13WEh8O2TqLres7X+4/b88a+rJ7GN7U3YcMjD0KS0/uIicZi958KEBERUdHRdR1Ol9N6RxPRaAynT5yFw+XAjWs37RzCdYJEOcIAAFGBBUOBDwFI2TvnjVd2WZ4jHosjPGgvUJCurz/3nYzT/oUQaGprRM+KLni8Hmx78mFULCq3PnCcDgwODGV0bSIiIso/IQQ6lrRnnAUw7u09B7Hz1d12WxZfyepiRDSBXQCIZkfK9969O/csD46EI3bS5dJ25sQ5hEesAwuSJKGlsxnN7U1wOB2m+/ZuXos3frzTqrrvhMH+wfSCBkRERFRQNfXVWNm7AkcPHLN9f59uZGgEp46dQUtHs53dP5bRRYhoBmYAEM2OmlQb7KTAi+Q1BLO2J7TPch/FoWDbUw+jY0m75eR/3ENbH7RVE0BIAs3tTbbOSURERLOnqnYRNm3fgIqqCjicDjhdTpRXlmPrkyo2bLN3349Gojhz/KzVvnowFLias4ETLXDMACAqMJ/qf7fZdmHSOkjXdUTCEehpPv4XQli2GRwaHLaVhuctSVnDMCWX24nOZR04c+ys6X4Oh72AAhEREc0+xaGgd9OaGT/3lnrxyNNbseOllGWPprD4jsIWQUQ5xAwAosL7b2YbB01668YiMWhxLe30f0+px3Kt3s9+9Ib1iYSR0p+Jlo5mlFuk9ncsac/o3ERERFRcJEmynSlogQEAohxiAICo8NrNNsbjqdfSOd1Oyyf50wkhkEgkkLAo7Gen5V97d1va7f0mW7d5LbqWdUJKkuUgyxJqG2ozPjcREREVlyc/9DhKy0qyPU0kF2MhIgMDAESF9zUAGZXwDw+lf5iu64iMmN87Qz/dBU0zrz3gcDrQ3tOW9vWna+lsxtYnVTR3NKOsvBSKQ4HL7UJ9Uz2ULCsKExERUXHQNA1Dg8PYsP0hdC3vzOZUv5erMRERawAQFVwwFPD7VP8ZAIFk21M9Ydc13VaBwExcvmDeXUdIAurjm3N2PSEEuse+DGiahngsnnVPYSIiIio+WkJDS0czrpy/gtFwRg/zF+V6TEQLGTMAiGbHb6bakCw9PhFPYGRwJG+DSSTMlwe0drTk7dqSJHHyT0RENM9tetdGyHJGmX7uXI+FaCFjAIBodvSk2tDaObMfrlUKfyp21usrTgfqLNbe1zak7FpIREREZEt9U10mh/1TrsdBtJAxAEA0O5K+9xxOB5780OMzfp5u4T/AXus/AHB5nLh+5Wbq80gCpeWlaV+fiIiIaLKuZZnUAtCHcz4QogWMAQCi2ZF0Zq5pGi6duzzlZ5HM1svZDhqcPHLatADgourKjK5PRERENJlVS+LkxMacD4RoAWMAgKjAfKp/MYBYsm1aQsOrP3gdkdH7k/5ELE/tbwVQUlGCqxevme4WHhnNz/WJiIhowRFS2u2E7+ZjHEQLFQMARIW3HEDSin66rqOjpw0utwuAERDIJP3flrHTRiJR093Ymo+IiIhyxT32HccmPRgKvJ2vsRAtRAwAEBVYMBR4FcCfpdp+6uiZiV/ryVcK5Mxw/zDOnzpvuk9dQ0YFe4iIiIhmWFSTVlc/zaf6V+RrLEQLEQMARLMgGAr8NVLUAZic/p9hu5y0WCUYsAAgERER5UpVbRUkWbLTqUgHcBRAWikDRGSOAQCi2ZOyut/Na7cKNgirG/Ct64UbCxEREc1vNfXVqK6tslMLQANQAuDXPqV+lusRiXKEAQCiWeBT/d8F4E61/c0dewo2FpfFWjxFUQo0EiIiIloIVq5bYafGkABQDeBpAbEp/6MiWhj4zZ5odjxitjFqUZgvl+obanH+zMWU229eu4nOZR0FGw8RERHNf13LunDsneNmu0gAysf+e92n+gEgDuAKgH8D8L+DocCpfI+TaL5hAIBodsTNNq556AEARheAfOvvGzDdPhpOuVKBiIiIKCP1TXU4c+wMotGknZHHTV8n4ADQDuB3APyWT/VfAvACgEAwFLiSl4ESzTNcAkA0O0wX1h/adwQAEB4K530gdQ21M2+v0wwPDud9HERERLSw1DXVQ5Iyno5IANoA/AcAJ32q/5JP9Qd8qr8qZwMkmocYACCaHb+EFF0AAODW9dsYGRwpyEA2Pvwg1m9ca7rPyHD+AxFERES0sLR1t6BiUTkURYEkCQhx/780OQE0wMgMuOZT/ft8qr8l5wMmmgcYACCaBcFQYB9MAgA6dAirx/I5dP5s6hoAAFC7uKZAIyEiIqKFwuFwYNX6lehc2o7G1kZ0Lu1AaXlpugEACcayZhlGTqMTwDoAF3yqf9in+n839yMnmrsYACCaPSnvbi6X0057nJy5e+ue6faLZy8VaCRERES0kMiKjMa2RnSv6EJLZzOqahdBkqVMsgCmEwC8AP7ap/qPZCDQuPcAACAASURBVD9SovmBAQCi2ZOyut6n/b8Cd0nKLoE5Z3WTPXfifGEGQkRERAtaSVkJSspKchEAGCcArPCp/oM+1W/e+5hoAWAAgGj2zHoXDk3TcerYGeh6ytUIAABd13Hj6s0CjYqIiIgWquraKjQ018NT4oEk5SQTYNwDAMI+1b83VyckmosKl2NMRFP4VH8CKYJwT3/kCTS3NiKSpxZ8P/3Bz3D9yk0kEgnLyf+46rpqPPDgyryMh4iIiGi6a5eu48bVmxjqH4KmadC0nLVHPhwMBR7I1cmI5pJZfwJJtIBFASTN8z919DQWN9Tl5aL/+oXnM7qBlpR68zAaIiIiouQaWhajoWXxlJ/dvnEHF05fQCwaRzwWQzyeyOTUfKJBCxYDAESz5w0Aj6faKCsyEpnd1Cbseu0tnDlxDpqmYVF1JYYGhzOOntc312c1FiIiIqJs1dRXo6a+esrP9u18G4N9g+mcRvhU/+8EQ4H/ndPBEc0BrAFANHs+CiDpDP/M8XNZp7nt3LEbJ4+enkjzv3v7HqKRaMbn67/Tl9V4iIiIiPJh/ZZeLKqpTPewz/lUvw8AfKq/NvejIipODAAQzZ6Ksf8nnelLcnZvz9HwaFbHTxeLxXN6PiIiIqJcWbNhNbY/sw11jbaXUEoAvjhWk+mGT/V/K3+jIyoeDAAQzZ6tqTYIAXzvhR9mNOkeGhzG15/7Ni5fuJrV4CZX3ZUkCW3drVmdj4iIiCjfVqxdhnWb19rtHiBgzIcEgA/6VP+beR0cURFgFwCiWTKWbnYN9288MyyqrsT7Pva0rfPdunEbL7/4E2iavar+ZmRZRnVdla44FHHz6i20dDYzAEBERERzys5XdmWy/HF3MBTYlI/xEBUDebYHQLRQHbi0e6S3ddMfwyjGmTIYt3Ltcstz/fQHP8Pbuw/abuk3zuF0QEvMXIHg8rjQu3mtqK6rRmtXCyqrKpIcTURERFS8WjqbkYgnMNA3kM5hTb2tm7QDl3a/lq9xEc0mBgCIZlFv66bfwP1aADNIksCq3hWm53jhS9/C3dv2C/QJIVBaVoItj2+Gw+FAS0cT3F43SspK4HI7Ub6oHCvWLoes8OOBiIiI5raq2kXQNR399/rtHiIAbO9t3SQduLR7R/5GRjQ7uASAaBb5VP8pAN3Tfy6EMNbdd7Xg4Uc3pzz+xedfsn1Dc7ldaGxrQFsXU/mJiIhoYblx9SaOHTieziE6gKeDocDLeRoS0axQZnsARAvcQSQJAOi6DkWRsfXxLdBN1vTbTWmrqa/GqvUrMx4kERER0VxW31iH0vJS7Htjv91WywLA9wA48jsyosJiFwCi2eWHEWGeIRKJ4kcvvpLywGMHT1iu+RdCoLyybPLkP/sKgURERERzUEmpF72b19jtEAAAik/1387nmIgKjQEAolkUDAUuAxhEion5tSs3sH/XgRk/P3boBPa++bbl+WVFRn1T/eQfcdkPERERLVhlFWV4+Ikt6QQBqn2q/5v5HBNRITEAQDT7DgNImYt24sipKb+XJAnv7D1s/fRfEmhub0JTW2NOBklEREQ0H8iyjEee3prOIevyNRaiQmMAgGj2/TZM3ovxRAJXL183ItUCCEdGEYvGLE/atbQT7T1tuRwnERER0byx7amH7WYCtPlU/x/kezxEhcAAANEsC4YCprn8uqZjzxv74PK68LV//iZe+OdvWT7993jdaO5oyuk4iYiIiOYTSZLsPiwRAP4yz8MhKggGAIiKQ8Rs4+DAIEI/3YVoJGo5+VccCjZu35DTwRERERHNR23drahYVG5nV8mn+vvyPR6ifGMAgKg4mAYAdE3HicOnzHYxCODhd2/J1ZiIiIiI5r3ezWvhdDnt7Frxic2/w4LKNKcxAEBUHL4BwHRhfzwWT7lNkiUsWdWD7U9vy/W4iIiIiOa99WovJMl6aqRI0mABhkOUN4xgERUJn+p/HYCKDN6X25/ZFgPgyPmgiIiIiBaIi2cv4ezxc5b7JXRIz+0MmK/JJCpSzAAgKh6XkGFQTtM0Tv6JiIiIstDa2YKyijLL/WSBiE/1NxdgSEQ5xwAAUfH4vUwP3PXq7lyOg4iIiGhBWq/2QkiWz2McAD5TgOEQ5Zwy2wMgmq98qt8J4L0ARoOhwEs+1f+XAP5W03FJEvh9AKeCocCLkw45kum1LBoDEBEREZFNjzy1FTtees1qt98C8F8KMByinGINAKIc86n+TwP4TwDaMDPLRgOwE0a6/8jYPsMA3o8s3o/tPW12+9gSERERkYVjB47jxtWbZrtowVBALtR4iHKFAQCiLPi2+BUIfATAWRjpYF8AsALm760YgH4AFchB4b7SshI8uHV9tqchIiIiokn2vr4PQ4PDZru8KxgK7CjQcIhyggEAogz5VL8HwB4AXQDiAEoxC++p1s4WdC7rKPRliYiIiOa91374OjQt5VrLfgBbg6HAoQIOiSgrLAJIlAGf6n8QwB/AmPx7AJRhlgJqNYurZ+OyRERERPOeRZ2lcgA7xr4XEs0JLAJIlCaf6k+giIJn5ZXlsz0EIiIionmpuaMJl85eNtvlx8FQYG+hxkOULQYAiEz4VP+HAXwNxlr98RhwUSydEUKgpYMtaImIiIjypWtZJ+7cvIuRoZFkmwWABwo8JKKssHIlUQo+1V8G4G3cf58I5GHyL0kSFIcCb4kXzR1N8JR4MTQwmHRfIcTE/z1eN1Y9uDLXwyEiIiKiSYYHhzHYP5Rqc01v66adBy7tPlvIMRFlqiieZBIVE5/q/xyA98Fo0ZdxkGzVuhUYGQ5jcGAIpWUlqKpdhLKKMiQSCciycdrhwWHouo7S8tIZx18+dxm3rt+Gy+2Ct8yLu7fuIRKOQNd1OJwOPPDgSrg97kyHR0REREQ2RKMx7PrpbmialmqXGIBngqHATwo4LKKMMABANIlP9Q8D8GZzDqfLiaUP9KC6LvfF+SKjEQwNDKOiqhyKwhU8RERERIWw9439GBpImQUAGEtF3x8MBb5XoCERZYQzCCIAPtX/MIDXkEVQTAiBzmUdeV2X73K74HK78nZ+IiIiIpqppNRrFQAQAKoKNByijDEAQAueT/V/FcAzyHDyL8sS2rrb0NrVktuBEREREVFRqKiqwI2rN8120YKhwHOFGg9RphgAoAXNp/o/D+ADuF/h35TL7TLWf+k6JFlGY2sD2rpb8ztIIiIiIppVja0NOHXkNHQ95VdGLq2mOYEvVFqwfFs+64YQ/bjf4k9Kta8kSXj4iS2QpJS7EBEREdE8tnvHWwiPhM12ORkMBZYWajxEmeBshhYkn+pvghAjAJwwAmGm74XaxTWc/BMREREtYBu3PwSny2m2S49P9f+gUOMhygRnNLTg+FR/FMBl2MyAcbqcWL52WX4HRURERERFb8tjm8w2CwCmOxDNNtYAoAXDp/rXAdgDQLazf11DLarrqlHfVJffgRERERHR3CFgVj2qtHADIUofAwC0IPhU/z8B+DRsPvVvam9Cz4qu/A6KiIiIiOYe89LRzLCmosYXKM17PtXvAfArSKPoJSf/RERERDTd/p0HrHYRPtXvKMRYiDLBAAAtBH8Bo9K/LXWNTPknIiIiopkqqyvhcrvMdhEAfq9AwyFKGwMANK/5VP/LAD5rZ19JktDQ0oAVLPhHREREREm0dbfA4bR8rvTJQoyFKBOsAUDzlk/1vxvA47BI/Xd5XGhpb0JzR3NhBkZEREREc5Isy5AVy3rStYUYC1EmmAFA85JP9f82gB/Cxmu8d9NaTv6JiIiIyJaq2kVWu7gLMQ6iTDADgOYdn+r/eQCfh42if4ub6uH2mK7jIiIiIiKa0He7z2qX0UKMgygTDADQfPQVWEz+ZVnG1ifVAg2HiIiIiOYLTdOsdmGWNRUtvjhpXvGp/vOweF1z8k9EREREmZIk06+aOoAXCjQUorQxA4DmDZ/q/1MArWb7CEmguaOpMAMionnpxpUbuHjmEqLRGABAUWQ0tTehuf3+Z8vhfUegaTpKSr3wlnrhcrsgBLCoxnLdKBERFbnB/iGzzQLATws0FKK0MQBA88nvwyT1v6yiFOvVdQUcDhHNJ+HhMPa/eQCxsYn/uFg0htNHz+DGlRtY3LQYp4+dga7rAIC7t+5O2dfldmHzoxsLNmYiIpoVfwTgG7M9CKJkGACg+SRlNT9ZkTn5J6KMnTl+FlcuXIWWSL3uc7B/CIP9p03PExmN4LUfvg6X242V65ajtLw010MlIqI8E5ZlptFbgGEQZYQ1AGg+SRnQevjdWwo5DiKaR3a89Bounb1sOvlPh6bpCI+EsfeN/Th64DjCw+GcnJeIiApDki2nUJJP9ZcUYixE6WIAgOYFn+r/HFKk/wshIGyEaomIJouMRvGzH7yW12vcvHoTRw8cy+s1aPYNDQxjoG8Ao2F2BiOaD2obau3s9sf5HgdRJrgEgOY8n+pvAPBZJAkACCH49J+I0nL98g2cPXEO8VgMY0v582poYBhvvbYXtQ21aO9py/8FKe/67/UjEdcgSQI3rt7E0MAwopEodE1D75ZeeLzu2R4iEWWhe3kXLp+7YrWbXIixEKWLAQCaD64gxdP/iqoKyAo/f4nInmgkitPHziCRSEDXCjD7B6DrOoaHRjB86gIun7+CDY88BKfTUZBrU3YunL6IC6cvGkUfBVCxqALDg8PQEhp0GK8fSZKg6zp0TYeu69j7xj50LeuEEAKxWAytnS2z/KcgojxhpjUVJQYAaE7zqf47MKn8HxmNFHA0RDTXjYZHIUkCifjsXD8ei+Otn+3F5kc32lljSgUWi8VwcM9hhEfCiMemvUh0oO9O34xjtIQ2sQxN13Uk4gmcPHxqYvvZ4+dQU1+NVetX5nXsRJQ7F89cstpFB8Aqr1SU+GiU5iyf6r8NoAomAQBJktDS2Vy4QRHRnKXrOtweNyAE7t66Z7qvkARWrF6G0fAohBCoql6Ejp42PP7MdvTd7UMi8X/Yu/Pwtq7zwP/fc7GDOyVqF7Uv1mpZskwJ3t1sbpM0bdI0TZMY7aRNx6kxTftrm5npdDq/SZ+knTaF07RJpg2yNWvTpE1q105iO1agzYsWa993iRLFHcR6750/LilRErHyAgTI9/M8emwCB/e8JEEA55z3vEe/UX/EMIorHmgYBlcudjJ/kbx2VZNL5y6zd+c+UslU0b/TfIZicc4cP4vSFM2tTbZeWwhhv8sXrjDYH8vVRAFv7D2/698qFJIQBZMMAFGTgoGQH+v5mwGy5spufayjYjEJIWqbUoqLZy9x6siprG3q6v388q+/88bXm7bcedLTo2976I7b/u1bz9Db01dwLMlkkoG+QRqaZAGpWpw9ca7sfZw+eobYQIxVd99V9r6EEKWbt3AunRevWtt/xpYAPl3BkIQomEwAiFr1VsBDjufwfNlXKYQogp7ROX7wRM42owf/xXjHex8HoPPSVZ7/4QsF1Rfw1/lK6kvYZ6QgZDqVzvVB31ZXL12jq/M6996/EZ88B4SoSr3dffleEzyRaPhApeIRohiywVDUnOHV/+8AXrIV/2tpZMnKRRWNSwhR23a8uCvn/Y1NDePuY+acGXzgt34VhyPPDjwTrl/rHnd/ojQDfQNsez7Kkf1Hrer9FRr8jzB0gz079la0TyFE4fSMnrdNMBB6pAKhCFE0mQAQtegyeZ67um7v/kwhxOTWefHqnUXdRtEcGr/4vl+wrb/3f/hX8rY5vPcIqWTKtj5FYa5cuMLr2/cW9AE/H6UUmqbdKAJYjFQqzcnD2bejCCEmTkNTA0rL+3edrkQsQhRLtgCImvKhwO9qQN5luBmzp1cgGiHEZHHhzEWUUllXeucvmGt7n63TW+juyl5s0DRNXC45DrCSTNPk6BvHbVnxV5rC7XIxa+5M1m9aS19vP3t370fXdeLxREETDOdPX6BlejOtba3jjkcIYZ/Wtpa8W7ki0fDPKhSOEEWRCQBRUzS0vBv7HU4H7UvaKxGOEGKS0PXsgzGlFKvWr7S9z8AjHfzgO8/mbFPACpOwUfTHO0oa/GsOjcXLFrL14fsAOHf6Al1Xr9Pc2kT7onk4nU6aW5tYMFybpq+3n3/95r8XdO1De45w/5u3Fh2TEKJ8rl6+lq+J8aEtH1Vf3vG3ld0/JEQBZAJA1JRINHw2GAjl/EQ8p312pcIRQkwSPr+X+FDcOrn5NkpTvPH6QQKPdODxemzrs2Vac86sA1FZ+3bvz7kNZDSlFL46H4uWLmDDvevQHLfuSmtfNI/2HMc4NjU3Mn3GNLquXs/bVyaT4cj+o6xct6Kg2IQQ5ZdO5c3u12XwL6qV1AAQk868hXJ2thCiOE2tTaixa4qCaa32XL7QaXu/tw8cR2tolCMAK+XsiXP0dPUW3H7FmmW8+9ffycaOu3P+DnN5/JfezIICs9U6L14tqQ8hRHn09/bnutsEfr1CoQhRNJkAEDUlGAj9Tq776xrq8HjdlQpHCDFJzJo7M+tAzjAN0ukMZ0/Zfw783PY5We/bsPVu2/sTYztz4mxB7TRNo23mdDYHNtrS70NvCrD67rvytjMxOXO8sBiFEOXXfS17/RaASDT8nQqFIkTRZAJA1Izg1pAb+Nts9yul2BjYUMGIhBCThdvjxufPcua6aRWHO3/mIkcPHre135Wrl+EYY+JB0zQ0Td6iK6aARF2lKQKPdvC2d73J1q43dtyN25N74tqhOfDX+23tVwhRGkM3CtkCIETVkk8XonYo9pPjOdvQ3CAfmIUQJZufY882gGEYvLp9j619TpsxbcxjS6UuQIXlqbXo83l59K0PsmjpgrJ0v2lL7slrwzAwchSqFEJUTnwonq+JCgZCP65ELEKUQkZLopbkrO63/t61lYpDCDEJzZjTRr7j2nVd59Xtr9vW5+H9R8a83TRNjuw/Zls/IjeV4xfvdDp4z4felXO7xnjNW5D72qZp2lqAUghRuiv568GYgP1FY4SwiUwAiFqSM0fy4tlLlYpDCDFJaQ5H3jbHDp2wrb/LF66MebtSCsOQFd9KiA3EMMbIwhgxc87Mssfg9XnzZrC1TG8pexxCiPySiWS+Jj3Af65AKEKURCYARC1x5bpz1rzyf0gTQkxus+bmfx3JZHR+8O1nx93Xt7/8PTqznCXtcDoYGsybZirG6fSxM7yy7bWcbR57/KGyx3Hq2Jmc2z5yZSgIIaqOJxIN9010EEJkIxMAopbkXJrLV0RJCCHyWbZ6aUEnifR09/Kdr3wPw8i+cpzN5YudfO3/fotEPJG1jaEbNDY3FH1tUZxzp87nvN/hzJ8RYoe9r+zPOQFQ6lGDQgj7FTAhZ2+1WCFs5pzoAIQoRDAQOpDrfrcnZ3KAEEIUbMujHezZuY++7twLOPGhBF/7wrdwu1089vjDtM2anvfa21/axYkjp/K2a2xpZPmaZQXHLEqjUJg5jgCoxMr7977+A1LJVM42jgK2pgghKqOvJ+/i/nsqEYcQpZIpZVErGnPd6fVlOb5LCCFKsKFjfcFtU6k0z37/R3zvGz+89fZkir7efnRd5+K5y/zzV7/PyaOnC7pmrj3pwj75Vtb1THnrMDz7vecZ6B8kleNIsZlzZ7D1sY6yxiGEKFwqmfsIwEg0bF+hGCHKQDIARK14B/AqWbYBxGNDlY1GCDHpORzamEf0ZTPQN8DX/u+3aGioJ53OMDTqdUnTFIZR+NF+9Y11RcUqStMyrZlrV7qy3m+aJt+KfJf3Bn/Z9r513aDnem/edtNn5s8sEUJUhmEYaA4t5/av4NannJHtT2cqGJYQRZEMAFErDpHjpGbZHymEsNumBzbmrcx+O0M36Ovtv2XwDxQ1+Nc0TdL/K2T1PavytkkmU3z1898k+sJO2/o9tP8I3/ziP5MpIMNgsG/Qtn6FEONz8ewlMuk8Y3ulZAuAqGqSASBqxbPkmLByuqQGgBDCXj6/jwffej+7X36VocHyZhlpmkZTayPpVIa1m1aXtS9xK6VUzgJ8YGUCnDx2mlPHzzBrzgze9PZHS+rr8oUr/OSZlwqeEFJKsWjFwpL6EkLY79zJ3IVDh8m+VFHVZAJA1Ir2XHc2tzZVKg4hxBSz+cFNbP/JzryF2krlr/ezct0Kqfo/QdwedyHnegPWRMDli5185XPfoGVaMx6Ph77efrY+vJm57XMAeO5ff0I6nQYTNKeGoRsYukF8KE6yyOdQ2+y2or8fIUR5ZNIZ0jnqdQwzMc2vVSIeIUolEwCiVizOdWdDU32l4hBCTEFbH+tg54u7cx7dVwp/vZ/m1iY8Xo+t1xWFm794HqeOnMY0zbyZAKON3r//wrMvs+WhzQwOxOi8fNWWuJqnNbPq7pW2XEsIMX6nj53J2wQYimx/ujyzxULYRCYARNULBkJfIsf+f6CgfZRCCDEeHY9s5tSR01w4exHTMFFK5SwEVYiGpgYWLGnH43XbFKUo1ryFc9E0je6uHrqvdpf0OzVNk+0v7Rp3LF6fh1Ub7iI2EGP2/Nnjvp4Qwj59Pf257jaBWcD3KxONEKWTCQBRCx4kzwRAMas2QghRqsUrF7F45SLA2gt6qsBj/W6nlKK+sY671q+wMzxRojnts5kxu43D+45y/er1CYnB6XLS8ch9ADQ25zz5VggxAZyunMMmBcQi0fCvVSgcIUomEwCiFuQc/AM4HGOeDiiEEGXTvmQ+cxfM4cThU0yb0YrDoXHl4lV6unrQMzq6PnZmUmNzI/dsvbvC0Yp8nC4ns+fPpPd6b9bfXbn6ndM+m8UrFlWsTyFE8QooBvvnlYhjsvjg5if5yu7P3vg6GAjVA/uBS8A/ZNC//NXo38oKXxnIBICoBZeBhbkatLa1VCYSIYQYxeF0sGLtzSP7Wqa30H2th97rvXRdvY6e0fH5vTicDvx1fhYuXyATllVs+szpbLy/jle3vTbu7R2Faps1XQb/QlS5nq6efAUAzUg0/OlKxVMLgoFQI/DzwHuBOUAP8CHgZWDJcJsM4AIMQAccwGxgvhPHTOBTlY988pMJAFEL8h6n4vV5KxGHEELk1drWQmtby42tAqK2+Ot8bHn0Pvbs2Ed8aIhy7jBTSuH2SP0HIarduZPn8203HahULNUoGAi5ge8AdVgD/J8BP+ZmFq85/P+Xb3voyAugY/ifiTU+bQXeHwyEtkei4W3ljX7qkQkAUQteBXLmy8YGYtQ11FUoHCGEEJOZy+1i80ObMHSD3u4+rl6+RldnF5l0ZtzX1jSN+9+8FV030DQlGSFC1IDenr58TXZWIo5qEwyEtgL/DowULkkAm4A/5dYtvHm3897WVhu+5gcAmQCwmUwAiKoXiYY/HAyE/lOuNjIBIIQQwm6aQ7uR0QHLSafTHHztEIMDMfSR02cUuFxOMmk967YBt8eN2+OmbdZ0Fixtt66taRX6LoQQ43HtShemkXP13wT2ViicCRMMhN4HPA08D3wBq+bB1tua+QAv1gC+FCODf4A44C/xOiIHmQAQVS8YCLXla9PQ3FCJUIQQQkxhLpeLuzvWZ73f0A2uXr6Kx+shlUyBUsycM6OCEQoh7KbnP2ra1DP8cSViqaRgIPQQ8I9ACtiNtX8f4NeG/41FUdxqfzYj15n0EysTQSYARC14Ml8Dnz9vmQAhhBCirDSHxqx5syY6DCGEjc6cOJuvyY6v7ApPqmr1H9z8pAKewVrRV8BdFex+5GepI+n/ZSH5Z6IW7MrXoOd6byXiEEIIIYQQU0hiKJGvyY8qEUelBAOhLzlczmvcHPyXyhz1r5jHpIErwJcj0XDeMYAonmQAiFqwk5vVQ8dkR66REEIIIYQQI04dPZOvSTISDf9ZBUKxXTAQ+lNgKfAo0IZ1kkEL9n2sHrnOIPDDSDT8vuF+twLPYQ30/UCGm8cAfhr4YiQavmBTDGIMMgEgql4kGu4JBkI520gxJSGEEEIIYRc9o3Pu5LlcTZLAX1UoHFsEA6H/D/gY0AR4uDUbvNWGLkZW+0cG/wbw3Ug0/MRIg0g0vB2Q4l0TSEZNolZkPXtJKQVKcgCEEEIIIYQ99uzcl6/J5Ug0/N8qEYsdgoFQP/AXwCys9P7xjgN14GfAa0AMCEWiYQ3rhIDrwDZM3Tl68C+qg2QAiFpxElg51h2maXLp3CUam1dUOCQhhBBCCDHZ9HX3Mdg/mK9ZzVSgDgZCQ9gXrwnETMymL0WfNgCe2Bryf2l7eAggEg1/BPiITX2JMpAJAFErPgb8O1n2Jc1pn13ZaIQQQgghxKS0d9f+Qpr9oNxxlOqJQMir4KvAuwCHjZf+FvDbkWi4b/SNI4N/URskb1rUjGAglCHLi9iDb71f6gAIIYQQQohxif54B+lUOl8zIxIN2zmwtsUTW35XU5r2P4D/CrhsuqwBXAN+IRINv2rTNcUEkgkAUTOCgdAgUDfWfQ6Hg7vWr2D6rOkVjkoIIYQQQkwGh/cdofPi1UKaGsBfY+11n4e1n/5dwGng/ZFo+HTZgswiGAh9EXiC4sd32U7aigFfikTDHx1naKLKyASAqBnBQOhVYGOuNpIJIIQQQgghipUYSrDr5VcwjWKOrR+TCVyJRMNzbAirIMFA6APAlyltbLcXayJjK9bJBtuA349Ew8fti1BUE6kBIGrJe7CKAWZ9cTv4+iHWblpTuYiEEEIIIUTN6+3pu3mI3fgoYHYwELqGNbg+BxzH5OmIzXvlg4HQCWAx41vU3RuJhoM2hSRqgGQAiJoSDIQMcjxvPV43Wx7tqGBEQgghhBCi1nVe7OTogeMYulGuLkysFfY3RaLhn5V6kWAg1AD8d+AdwAqKG8+ZwCDQCzQApyLRcM7sWjH5SAaAqDVxwJ/tzlQyTSKexOvzVDAkIYQQQghRy2bMmcGpY2dIxpPl6kIBXuCnwUBoTiQa7iz2AsFAaDvQQemLuF+NRMMfKvGxYpKouuqVQuSyob3jY+SYAAAY7B9k1rxZFYpI5QTIeQAAIABJREFUCCGEEELUOqUUXp+X653XMU179gJk6wp434b2jviG9o4Ve8/veqOQBwUDoV5gKaUP/o1INLyhxMeKSUSqpYla80y+BgP9g5WIQwghhBBCTCJts6ZT31iHUkWMsUsbjs8F/g74SjAQ+mEwEMq6Kh8MhELBQOg60FRCP9exTiZ4/os/+xtZ+BWA1ACYdIKBkAf4CHAI2A6Ykai9BUcmWjAQSpHnbNNlq5Yyd2HFiq8KIYQQQohJYKBvkCP7jxKPxTFNE6UpVt29En99HScOnaCnq4fRCQJKKbsyBpLAskg0fH7khmAgtBnYSWljNhP4OznGT9xOJgAmmWAgtBu4C2uArLDqPGSAH0Si4XdPZGx2CQZCbwf+lRzPX82h8eBb7q9cUEIIIYQQYtLovd5LX08/jS2NtExrvuW+TDrDqaOnrXbdfQwN2rbWlgZCkWj474OB0J8DHy/xGqeAd0ei4QN2BSYmD5kAmCSCgdBs4Cngo4AP63c78m9EL/BTYEYkGt5a8SBtFAyEzgHzyHkigIctj95XuaCEEEIIIcSU1HnxKol4guvXuhnsG8QwSj5NwKD0bdq/G4mG/7bUjsXUIBMAk0QwEPol4M+BJdxa3DHb7/iVSDS8efixjwKfBY6kE/F3fe21L5Q1VrsEA6FZwFnAna1N26zprL5nVeWCEkIIIYQQU961y9c4duA46XSm3F1lsD7vfyISDf9puTsTtU8mACaJYCD0VeAXsM701Mj/u00BXwDeC0wf1T4diYazDqirTTAQOgu0Z22gYOujHbg9NfMtCSGEEEKISeLSucucOHRyPBkB2XRj7fP/FvCHkWg4ZncHYnKSCYBJIBgI+YDvAA8AdRQ2AQDWiwZjtB0APgB8DmgFrgK/DgwBJyPRcLcNYdtiuCpqa642Xr+Xjoc3VygiIYQQQgghxtbf28/r2/eO9zImsE+O9ROlkGMAJ4FINBwHPg/EsF4QRv7lc3uNgBF+4M+AWVjp9fOAF4FdQFcwEEoEA6G/sSF0O+Rd2k/Gk5WIQwghhBBCiJwamxtpnd4y3su8KoN/USo5D3KS2Ht+17EN7R3vAuZwMwOg1AwPDWvwP9roooJOoGNDe8fvbGjvOLn3/K4jJfYzbhvaOwLA8nzthmJDtM1qq0BEQgghxK0S8SSdF68SH4qjAIfDgabJGowQU9XMuTPpvd5LovRFqjkb2juO7j2/S6r8i6LJFoBJJBgI/RrwaaAFOAasojK/4wTw9Ug0/JvDtQh6gL+KRMNnK9A3wUAojTUpkZXb42brYx2VCEcIIYS4ITYQY9/uN8hkMiilcDodeH1eVqxbgb/ON9HhCSEm2MWzlzh+8ESpD9eB/xOJhv/YxpDEJCcTAJNMcOvvapHtnzEAgoHQO4GvYBUGHOt3HcNK97freaBzM/vAxDrG5ARwfyQa7rKpjzsEA6E/Af4neba0LF21hHkL55YrDCGEEOKGrs4uThw+RSqRulH8SymFUgqH00FTSyNrNq4u6FqZdIZ0OoOe0TFNa4efiWm90ypQWNf11XlxOCS5U4hatOOFXSQTJWcEXIhEw/PtjEdMXjIBMAUEA6HHsIr6bQBWYO2bzwDPAKuxTgEo9PSAUuhYxw5uKcO1AQgGQp8BniRP/G6Pm3X3rqW+sa5coQghhJjitj0XBUDX9TvuU0qhNIXP72PT/feg1K1vW3pGRzcMnM6b2wQG+gZvDPxzcbldeLxuEkNJwMTlceNy5UyQE0JUkd0/fYX4UJwC/tzvEImGZVwnCiJPlCkoGAj9MdYEwOtAVyQa3v9E4CmnQn0C+D3AVaauvw80Ah1YxUsesuvCT2wNuZTiAjCjkPYz587grvUr7epeCCGEIJPOcP1a94103kyW87+VUrjcLpasXMzMudbbViqZumM/sMOhYZgmplHCaGCYy+3C5/eW/HghRGV1X+um+1oPbq+bsyfOoWfunEjM4gXgOvC/I9Hw/vJFKGqdTACIWwQDoY8D/z+VKRCZwdq39HE7LhYMhB4EfkQBJwMAeH0eOh65z46uhRBCTGHnT1+g60oXhmHg9Xnpuno956BdKYXT5WTG7DbmLpiDr87HQN9geYJT4Ha58MokgBA159SR05w7db7Q5sbwvzewjggMli0wUdNkAkDcIbg15ELxNuD3gbVAHGjDKrRn53PGBIaAC1i1Al6IRMN/PZ4LBgOhjwF/SYFHXCqlmLtwLkvvWjyeboUQQkxBmUyGnS/uzrrSn42mafjqfCxavhC3x41SqqAU/1JpmsJX58fhkJMHhKg1u19+laHBoUKbJ4F/xPrMvjUSDa8tW2CiZskEgChYMBCaBzwN/CI3C/3Z/RzKAF+KRMMfHs9FgoHQvwJvp8D46hvq2PTAxvF0KYQQYgq5cqGTI28ctd4Ji2St/s9g1ryZ9gc2BqUUXp8Hl7tcO/yEEOU00DfIiUMnGOgbvFFUNAcT6MLadnssEg2vK3uAoqbIBIAoyXBhwVgkGt45/PXHgP+OdQShHUys4wV/EImG31tijH8FfKzQ9pqm8eBb7y+lKyGEEFNIqcd2KaWoa/DTNquNlul2vV0W1q/T5ZRaAEJMAkf2H+XKhc5iHnIqEg0vKVc8ovbIBICwTTAQ+kPgk9j7vDKAvyi1TkAwEOoBmgtt73A4cHlcTGtrZdnqpaV0KYQQYpIyDINdL71S0lFddfV+VqxbUYao8hs5etDn86I0+egnRK17ZdtrxAZihTY3gWgkGn6gjCGJGiLvAsJWwUBoE/BNYDH2Pb9M4GQkGl5WYkxJCiwMOJpSioXLF7BgSXsp3QohhJhkoj/eQTqVLvpx/no/Kydy8O/QcLqcuD1FvxUKIarUT5/dVkztEB34q0g0/EdlDEnUCJkAEGUTDIS+CrwTqONmUb4M8DLwaAmXNIEDw48/GImG/77AOH4OeJ5xPN89Xg+r7l5JU2tTqZcQQghRw04fO8PZE+cKaquUYtqMaTS1NOJ0O6mrr7MtDtM0UUoxFBvi/KkLpFNpmloaaWxppKGxgcsXrtDT1YPSFMtXL6O+sR6PVwb+Qkw2qWSKnS/uLqQmgI71+fsN4B2RaPhy2YMTVU0mAERFBAOhdcAnI9Hw48NfdwIzxnlZE3hnJBr+QQH97wbuHU9nLreL+Yvn0b54/nguI4QQosYUM/gHWLluBf56//g6HSm1O+zwviMkhhI5V/zGOk3g4ccfvOXrI/uP4fN7WbBUstuEmAxSyRSvvPwa6XTW7CQd2Al0A82RaPjBbA3F1CATAGJCBAOhfwYeBKYz/uehiXVU4X+NRMPhHH1uBzqGvyy6T6XA4/Nyz5YNuD1SSVkIISa7QlfYRg+8vT4vqzbcVVJ/6VSa2ECMq5evkRhKoOs6mkPDNMxCVvnG1NrWis/vJZlM4a/zcf7UBUzTRNM0Wqa3sHbT6pKuK4SoLi8983Kuu03gHNbn32AkGn6hIkGJqiQTAGJCfaDjSeV0OD8AfAl7no8Z4A+AbwODkWh4ACAYCK0EXsSacDjc0FS/dqBvsOiLO11ONt2/Ea/PY0OoQgghqtnL//GzggbeDqcDt8dNa1srM+cUntzWc72X3q4e+nr6Sx7gj5fD6cDpdNDc2sxdd6+ckBiEEON3/OAJLp69lK9ZBjgnpwJMbTIBIKpCMBBqAV4D2rHqBYznuWkCyeF/TsA7+ppKU5hGCQc3Y20DCPzclnGEJoQQohbs2/0GPV09hTVWsGjZwoKP9kslUxzac3jCBv3ZKKV46G1SKFyIWtV56Spnjp8lHovnamYCn45Ew79fobByCgZCc4B4JBruCQZC3wBWAMci0fCvDt//Z8C8SDT8m090/K5SDu1/AvcBc7DqjPUBMWAX8AjWkeSDwB6sxb/jkWg4WuFvq6rJBICoOsFA6APAl7n1+WlSBc9Xr89LxyObJzoMIYQQZWToBtuejxZcYbuhqZ5lq/MfVKPrOqePnmZwIIahV9fgf4RSCpfbidfvY+nKxTS2NE50SEKIIuXZDgDW5+r7I9Hwdjv6CwZCPkyMyPZw8rbb38Ba3DOwFuXU8H+7gWPAFsDFzYon2qiH9wLvAH4y3GY8TCA16vop4A+BDwPLh+/vBn4EfB0rU2IpVrbEj8bZd9WZ8AGVENkEA6F/AB4HfgB8EjjBrS8MFaU5NBYtX8j8RfMmKgQhhBBltuulV0gmkgWtziulaJvdxryFc3O2O3bgOLGBWDFHdlUNX52P+x4aVw1dIUSFHd53lM6LnfmaDUSi4YJn+IKBkB94D/BW4E1AI+Dg5nhSB64Bn8faivszoLW4yO9wffgaEzVmNbEmIq5gZRYDXDAx3/ml6NPVOYtbAJkAEDUjGAg9Bvx4IvrWHBr3bLmb+sb6ieheCCFEBUR/vIN0Kmsl7VspWHPPatye7EfsXb96nXMnz9fkwH80TdPoeGRzzu9VCFFdCng964xEw7Oy3RkMhJZgDebXA/WABxk7jjCBlyPR8MMAwUBoB5AGDgOfiUTDByYwtrzklyhqSjAQigJbK9WfUoqGpnru2bqhUl0KIapIJpPB6XROdBiiQgpIm71h2eqlNDQ1jHlfOp2mt6uX86cv2BXahJMaOELUnm3PR9Ezera748CBSDR8Y29rcGvIj+K7WHvsR1b4RXYDWD/H0dVfR2qRbYtEw2+ekKjykAkAUVOCgdAzwFso01aA1rZW1t27BsMw0LQJ220ghKgC1650ce3yNdxeD8l4gr7uPlrbWlm5fsVEhybK4PL5Kxx941jedpqmMW/RPKbPnDbm/f09/Zw5fhZd12t+5f92s+fPYsXa5RMdhhCiQN3Xutn/St7F6EuRaHhuMBD6FNZJWvIBuHAj2wDG+pmlgF8Ffh/4VCQa/kHFospDJgBE1QsGQvcA3wCWYedzVlkr/Jqm0drWyuoSz20WQlReJpMhk8qgGwaYYJombo8LXTfIpDOA9fetlLrxqqFpGpqm4XQ6cDhzL2pc77zO5QtXGOgfRM/o1mBu+PQQt8fNho71+Op8Zf0eRWUM9A1wZP8xYgOxvG3dHjdrNq4e8754LE7nxU4G+gdRSpFKpuwOtSooTTFzzkxWrpOJACFqQYGZTTGs4nxyzrW9rgA9WBMEX8c6meAzwDQgCoQi0fDRSgcleY2iqgUDoXdi/cH47bqmUgqny8nCZQuYu2COXZcVQpRJfChBJpPJe3xnIn5L8eE7Vl91rDTIkVZKWTMDmsOaFPB4b37uuXKxk77u/huruKOvlU6nObL/KOl0hjUbV+OXiYCadnjfUYYGh/K2czgdWQf/3de6OXvi3KRb8R+LaZhcuXCFritd3P/miu3IE0KUyOly3pgYz8GHLAyXwyxgJta2gD+77b43AU8AH69wTPKLFtUpGAidABZwa3XRkimlhlduVmXdsymEqC6GbhCPJ3LtX7Sd5tDw+bwceP0gfT39ViX4HGM6h0PjgbfcX7H4hL0unr3EqSOn0fXcz7GGpgaWrV465n3HDx5nsL82K/yPphQU+y24PW62PtZRnoCEELa4cPoCJw6fytesnMdtj+yJL7SIoAEMAl7GPv5PkfOd+ZZ2drP752QCPwT2A+8FPhqJhp+z8fpjkgkAUVWCgdBGYAfjPO9TKYXP76N5WhPL1+Q/m1kIUUVMa5U9lUxhGGbFB1aZdIbjh06QiCfyZh0A1NX7iQ0OoZRiTvvsrANFUV32v3KA7mvdedutu3ctTtfYCZMHXjtYVKq/y+0q/JSBCitlAgDAX+9n84Ob7A9ICGGbnz67Ld976XgGtibWEYC3v1CawLlINLwQIBgIPQp8bvi+weHHXAe+B3wV2AQsiETDXx25QDAQqgNm6ZinvhJ92gwGQs3AkuHHpSPR8EWAJwJPeb8UfTox6nE+wBmJhgeCgdDPmZgvKNQfYJ1o8CagARjCmmTQsVL0k8PfQz1j7+n/g+E24VH32zkhYALJSDRc9rRCmQAQVSEYCLVg/UG9n3EUH1FKcXfHOppammyLTQhRWaZpkkpaEwATtap69I1jDA0OldT/irXLmT0/68lKogoUUvDP4/Ww+p5VY94Xj8U5euAYhl6zx0Dbas3G1VmLIgohJt6R/Ue5cqHTzksaWHvb/ykSDYcAgoHQhkg0vCcYCD0ILMHknyLbwzVXDCUYCDUCzwPLgTqscUkMeHskGt4WDISWYx1L3og1kWB30UQDCEai4a/YfN0bZAJATLhgILQU+BPgl7H+0IpirfZ78fg8rN24Bs0hxUuFqGWmaRIfslL/J2oCoKuziwunL2AUkAEwlvqGOjY9sNHmqIRddrywi2QimbPNgiXtTMsyqH19+55yhFU1GhphcKDwjID6xnral8xnxuy28gYmhCjZT599uaQsn2EmVlX7fcBvRaLhfXbFVauCgdBfYC1czuLmmDoz/P9prGzmUurtmcAlrKyIL0ai4ePjj/ZWMgEgJlQwEPoJ1h/LVeB9FHHeqKZptM2ezl3rV5YrPCHEBNB1nUQ8iaEbE7qv+uyJc3Rfuz6eD0z46/0sX72U5mnN9gUmxi364x15U/GXr1lGfWP9LbfFBmIFHRU4mssF89vh1Mmiw5wwM2bC+96v+OY/mXQWsWjocDrY8sh9WbdMCCEmzqE9h7l6+VoxDzGBU8BLwOci0fCr5YhrMggGQu1Y2wseBM5hTQD8F6wTzIpdmTSxtif8CPhuJBr+mo2hAjIBICZIMBB6G/B9rNmxop+HmkNj4dIFtC+Zb3tsQoiJZRjGLRMAEzkJMNA3yMnDJ61igOPg8XrY8uh9NkUlxuP8qQucOX42Z+E/p8vJunvX3nLbsQPHGewfLLgfpeCX3q2YNx/e2A8v/Lh2igTeuxm23m+9Nb+yy2R7tPDHKk3x0FsfKFNkQojxKKAWAFj79hdUIp7JLhgI/Tbw88BarOLmhYx5RoomHgE+FImG99sdl0wAiIoLBkIPAC9QQlpM87RmZs+bycy5M+0PTAhRNZKJJHpGxzDMkgbfhmGgafZvBzrw+kFSidK2NDocDqbNbGXV3XfZHJUo1EDfAPt2v5Fze4nD6WD95nW33qjg9Wjhaf9KwTt+UbFw0c3bPvu0SSbvSVzVYdVqeNNbbn5EvHwJvvMts+BsmLZZ07PWTxBCTJyuzi4OvHYoZ5tINCzjwzIYXvz8LNbgfhljZz2b3JwA+PdINPyecsQiOVpiIvwjRTz36hvqcDgdLFu99I50TCHE5GSlECuUYWCms2cBpFNpkokkJw+fujFRMNJWKcWsuTPpud5LOpXG5XExc84Mps0ovVjZmntWk8lkeOOVA0VnJui6ztVL10inMqzfvDb/A4TtBvryr+C3L741s+zEoZP09/YX3IfTCU8+defn51oZ/APcnhwxew782gcU3/6GSbqAQwyGBofKE5gQYlwy6fzH6gYDofdEouHvVCCcKSUSDT8LLAYIBkI/D3wZGP2BxMQqAJjG2nrxF+WKpeD91kLYIRgIXcZKgSnY0tVLWXrXEtwed5miEkJUG03TbqT/j94GkE6luXz+ChfPXOLKhStcPn+F61e7sw7GB/sHyWQymKZJJp2hr7uP3ut9xAZiNLU2oVTxCx2apjF7/iwS8SQej4c57bMB8haVG5FKpLhysROf34e/ruyn/YhRlNK41tmVs77E4hU3l+0H+ge5fO5y3uv6fBqr18LKldbK/+2++A8mqcKeHlXh1z945/fg98OiJYqjhyFfUk46lebalS7mLphTpgiFEKVwupxcPHspX7M/2Ht+V18l4pmq9p7fdXzv+V1/saG9Q8c6/tCJdRzhEPAaVl20zN7zu7rK0b+keIiKCAZCx4ClFPGcm7dwLotWLMThkHkqIaYq0zQxDJN0KsWB1w4RG4iNuyaA0+kkk8mglKKppYnFKxflf1ABzp44R09XT8FbFpSmmDlnBivXrbClf1GYYweOc/XyNfSMtRI2OmPE5XaxZuNqwDoKMjYQy3u9t//STJYuBVO/lvW5+fSnC0+frwahj+V+q/7nb5lcvJj/Oj6/l/se3mxTVEKI8RqKxXkt+vqN178s/iUSDf9ypWIS8MTWp1xKqaewThT4vGly9kvbwwXkW5VGRlai7IKB0HVgHkUM/h9+/EFa21rLsodXCFE7lFJomuLy+StcvXTVloKAJqaVaAck4gmuX+0mEU/S1No0rut6vG66r3YDZmGZBSbEBoaYPX82Tqe8HVeMUgz2DWIaBqBwOBx4fR5mzZ3JouULATh55BQDfQOFXIpfeHsK08g9MbVzh02xV4BSsGSZwu/P3mbVGsUru/IfE5hJZ0in0kyb0WpvkEKIkiTiSeJDCeJD8VzNlm1o77iy9/yu1ysV11S39/wuY+/5XTv2nt/1o73nd3XvPb9rfJWH85BPHKKsgoFQFFheaHuHw8HGwAZJ9xdC3LDtuSjXr3Xbd8HbBi26rjMUG+Lala5xFRh1uVz46nz0dPWiaRpujzvfKgsAPV09kipdIfGhBABenxcTaztHQ3MDi1cupq6hDrD2r188U8DyNlBfD3dvyH1SxQ//zaTHxqdvJTz6WP4JrM33KXbvyn+twf5BFi6TguJCTDTDMEglU9Q31tN56WqupioSDb+zUnGJypMigKLcthbSqLWt5Y4jl4QQU9OeHXsZisVxOp2kkkl0vawT4Tdk0hn27drP8jXL8JW4N7+ppZHla5fTeeEKvjofVy505s1aiA3mTzMX45dMJEmnrIzKuoY66hrq7jgtYqTGRCHmzoN3/0r+gfJA4fUDa4pSsLkDduXJbjBN0yrC6XZVJjAhxJhGXuucLicOh5brvVUFt4Z8ke3hnGkConZJfrWw3RMdHwEgGAj9r0IfI8cFCSHAOqO4r6efdCpNfChescH/CF3XObz/CHt27OXM8bMlXaOu3s/ilYuZPX82DU0FnFxiwrXL10rqSxROjbGl7PZtZpfOXc5a8V8pRWOjhssF732fKmjwDxCfxB+hN91b2M9ABv9CVIeR7WZOV56/ScX3KxCOmCCSASBsFQyE/hD4eDAQaqSACSalFJsf2iSF/oQQvPwfP7Nlj/+4mVadgO5r3QzFhmhsbkQpxfSZ0/F4i9uetHTVUg68fpBUIpWz3cE9h9H2HWXluuXMmDNjPNGLLDKp3PWUerp6uH71etb7H3ykiQ0b+jHN4uon++tgIH85gZrkdILPl3+SY9vzUR54c6AyQQkhssoMn/Hp9rrznVxTUAavqE2SASBsEwyEfg74PaCBAgr+KU3x0NsewOeXY7CEmOp+9vz2gqvnV1JiKMHVS1fpvNjJ4b2HOX7wRNHXWHPP6oKKAhqGIYP/MokPJcjkqceQZ08sL7/Yy5XLxU9Qbdk6uQ9c+q3fUeSr16tndKI/qs6/cSEmOz2jExscYmhwCLfbmsRetmppvofVBQOhNWUPTkwImQAQdvou1vEVBT2v5i+cV95ohBBVK5VMcencZfbvfoNtz0XJZDITHVJehmEw0DfA69v3FP3YtZvW4PV5rZTzHOPBxHCROmEvXc89+N+7cx9Dg0NZ73c44KnfU8ycVXzfCxZCvmzbWvfOdymUsuoCZJNOZ9izY1/lghJCAFYdDtM0YfhUnYJOqbHeqTaWOTQxQWQLgLBFMBD6JODHqq9tkmcSoLG5wbazt4UQtWXHCztJ5kmJz8btcZFKlu1o3IK9vn0P/jofK9evLKi90+Vk1Ya76O/tp6+7j4H+QTKpzB0THwf3HGYoNoTb4+a+h+4tR+hTUrYPvCcOnWSgbyDv1pOPhkpfxf/RcybpiX/KFuXaNWhrK7x9+wJrggTg6U+bWY8HHOgboL+3n8bmRhuiFEIUwuF0YBomGT1DJn3zPUcple+17xPAl8sdn6g8yQAQ4xYMhD4L/D7W80mR43nl9rhYtGIh92zdUKnwhBBVZNtz0ZIH/0BVDP5HDMXiRWcDNDY3Mn/xfFZvWIXmuHNQOdA3gJ7RicfiJW03EFmM8SH3wGsH6e/tzzv4X1bwQbZja2oe3+MnQl1d6Y/NV8bj8N4jpV9cCFG0bBOg9Y15i9SWkPMkaoFMAAg7vAUrmyTn82n2/FlsfWwLC5a0VyYqIURVeWXba3lTsWvRnh17MY3i9oZbg87cq8r59qSLwjldzls+BJ8/dZ5UMvdElFJWkbvHf2F8e/jnzautGgCaBn7/+B6fSzVN4gkx2em6zlBs7CqdBdScqa0XL1EwmQAQdpid606lFA++9X5WrB3nMooQomYd3neE2EBx590rrTY+e5imycE9hxjsL+77mz5zWs779YzOq9teG09oYpjb48bpdNyYBOjKUe0fAAX3bYEnnxr/c3DOXJg9Z9yXqRiPd3yPf/hRRa6DfXRDr47TPoSYApLxJIZuoDnuHPL1dffme/gkPsR0apMJAFFWTa1NPPS2B+44a1kIMXX89NltdF4sfjW72FX1iZRKpjh28Bh7duxlz469HDtwLO9jZs2blTU1UykFCjKZDHEpDDhuSilcHheaphU0EaUpuK/DvgmoD/1Gfd6V8WqhD28R1jQNj9dLXX0DbreH+oZG6hsacTiceLxe6hsacY8xW7B0KTTm2uJvwsWzl8oTvBDiBtM0MQwTExOXy4nLdWvpt+mzpucrCLijrAGKCVMjb0eiGgUDoX8JBkI6VvG/MU1ra61gREKIanH10lV2vribl555eeqs9pk3qy0P9scK2sO/cPnCW5IslVI3Bv+a0nC6XDjGWLkRxXM6nfj8XjSHhiogs/XgAXv6dTgcOBwOPvJkQ0HtC6zQXTZ1dRr1DY346+pxudwopXB7PDfu9/n9uFzWUWKuMY438Pmhvz93H9cuX7M1ZiHEnUzTtF5PTJNEPEk6fWvRWX+dP9/rzYtlDVBMGPlUIUoSDIQ2A79IjueQ5tCYv1iO+hNiKknEk2x7LsqhvUdIxKf2yvVA3wB7duzl+MHjWdu0TGvG5XI32FiCAAAgAElEQVShaQrNoaFpGkpTOBwOPF4302dOw+1xVzDqyU1zaDQ2N+YdZJsmnD9X2MSVy+W+sTru9fnx19Xf+LquvgGf36qopxTU1+cf3JumidM1cYc0PfCQJ3+jYUOxwTFvz1fqY6InOYSYCtKpDIZh5CzMmWer3e8HA6HfsjsuMfFkAkAULRgIXQR2kac4yOIVi+RNXogp5Nyp8+x8cdekLPRXKtM0GegbZP8rb2AYxpht1m5aw/zF82lsbsTtdeN2u2mZ1sxdd69k4bIFFY548vP5vbg8d65cj2aaMHdu7vevkTR4j/dmGrzT6bxly9vo98CmZo0585wU8raYuW2lrlJcLsXa9YVPOHk8Xm7/KPCZv8k/ceKSSS0hyso0TYwC3ovd7px/iy3AO+2KSVSPiZtiFjXng1ufVA7lvADkLGeklGLB0nbmLZxbociEEBPp5JFTXDp7WQb+OegZnQunL9K+ZP6Y90+bMY1pM6aRTqVJxJPMXZCztqoYp7vvW8ful1/F0MeelFEK1q4f63ZFXV09BY3ix7jm5YvV/Tfyod8o7vw/p8uFT1MkEwkMw+DsGcgyz3WLeQtqqCqiEDVIz+iYpvWalWsbnsvtIj6UtdafAp4rR3xiYkkGgChIMBCa4VDONHkG/wBbH+uQVSshpogdL+zi/KkLMvjPw1/vp33xvJx5U0qBx+dhxpy2ygU2RXl93txH0t72e1JK4a+rp66+oaTB/4h4PHc67kTbHk0W/RirKKCPC+cVz/57/m9Oc2g0tTaVEp4QokAOpwOlwF/vy5mNOxQbynepPlsDE1VBMgDEDR/qeEppDvUQcAXYDNQDh4H3AL9NARNGHq8Hlzt3aqUQYnLY+eJukoniBwxTUWwwxoHXD9Lc2kxPVy+GYeBv8LNs1dJRrawCgFL0rzLOnDib9T7TgKEhjbp68Hg8OJ3jf1+Lxcy8e+MnWktLac+9TEbju98pYOkfKQ4sRCUopXC6XcRjibwZAHm2HP0p8GW74xMTSyYAakQwEFoPXADipklaKZqBzwL7gVPA3wA+IAG8AmSAB0fd5gdGn8yrAzGs58AAcBC4b7jdyFShCfQDDeQZ/Cul8Pq83PfwveP+XoUQ1e3cyfMkk6kpX+SvKCakkmmuXrk2XIHeZLBvkK4rXUyfNf3Gq66maZjmqOrNoixM08x7zOQ3vmbw1McabPs9VPtvs7lF4+FH7zzWrxCf/ss8Zf+HKaWYu3AumXRmQgsdCjHZxQaHMHQj7yk8C5cu4PC+I7mazLA1MFEV5NW3goKB0FuBA1ifA/4L8BjW7+DXABfweaAO+HgkGv5+MBD6VSAIvImbnx2M4c8iJtag/N3Dt4/cXw+87baux6rw4QRGcvDqgFnD1xx9Lbhz4uAOSikWLV9Ae650SiHEpPDKttdIJpJ5B08iCxPM4ZdapbhxNr1SoJSGy+XENAzQcr7sinHSM/mX4gcHTb7/3TjvenfWk26L4q9T1DdoDPQXtlJeSW96q5fN9xVe/X+073xzqODMhlnzZ+F0OknLBIAQZRMfShT0Ggfg9rjz1QmI2RaYqBry6mujYCC0DPge0I61wv6bkWj4X4bvuwzMHNV89CB7322X+l4wEMrWTTlzQ8daoMib9zhr3kwZ/AsxyZ05dpYLZy9OWHXyyep653Vmzp2JQ9NwOGXQX27pVJpMRsfQddweN6lkKmf7I4fTtvb/znf5+KevxKqqDkBDo1by4P+fvz3E8WMF/IwUrN6wCq/PC0h2ixBlZZooRUGvMyPZZlkmAEwgZ3qAqE0yAVCiYCD0LuBTWKkxCutnefsywXeDgVA/1j76Nqo/A/B2BcW7dNWScschhJhAB147yPWr3XlTCUVxRo4IPLL3COs2r53ocCa9dDpDMpmysjBMkzUbV/P69j05H2MYkE6buFz2vH0vWOhk6TInx49Vx0SaUvDU7zWU9NhP/FnhtcGaW5rxeD1W9ouphs8ml4kAIeymZ3QM04ThrWb5mJhZj6gddsWm0EQVkQmAIgUDoV8G/gi4B2s1Pt+7VyPW3vpJqamlEYdDVq2EmEjJRIrLFy7TdeU6q+5eib/enpRlwzDY9lxUBv5lZJgGmryGVoSh6zcG/yPP6abWJvq6sw9kHQ5sG/yP+JX31fGpT/SRmeA5gBkzHXz4I/VFPy42aPI3f1XYnn8Ar9/L4pWLrC+GxyUjNRiUQyYAhLBTOpUuaO//iDzb+RTwiB1xieoir7y3CQZC9wGXgbXAh4EI8CHgrcBIdZwp/3PTNMXSVUuZ0y5nVQsxUY4dOE4inqSnq+eWN3ulFHUNdUyfOY26ej9tsws/Vs40TQ68dpDe7r6C9xBOCgru2bIBIO+qsN3aZrexesNdFe1zKjJ0g0Q8QWZ4ImDEgdcO5twK4HTCB4P1zJ5j70TN331mgJ7uiakH0NSk8ZGP1uN0Fv5xZvfOJC/8OIFSFDx5oTk07r5v/S23KaVwupz4/KUVHBRCZJdMJEkl0wVPAMQGhzh+8DiGnvW1aCgSDdfZFqCoClN+IAsQDIQagXNYFfM1rDMvW7B+PvIzGsPcBXNYtnpp/oZCiLLYu2s/A7396NnftG+hDe8xX7FmGYMDMZRSXL18DU3TaJs9nXQqzcUzl/KlAtYMzaHd+EDjcDhQmkLP6GiahsvtxO31YBoGmbSOy+1iycrFKM16ue/v7efUkdOYponm0Gid3kLL9Bb6e/q5crGzLLEuXLaA9sXzbb+2uNVA3+AdH4wHegc4cfhk3g/MHo/iD/640dZ4/ukrMc6crlwqQFOTxpp1rqKq/Q/0GzzzwzgnT2SKql2glGLDlrvHvN3rkyODhSiH+FCCTDpT8ATAsQPHGewfzNVkMBINl7ZPSFStKT24DQZCfwh8HCtNf6ocvJzAOhVgXN9vY0sj94zxxi6EKD89o7P75VdJJZNFfyCfzOn8SilcbhfzFs6leVpzWfoYig1xZN9RW6+pFLRMb2XNxlVo2lR5K5o4/b0Dd9yWTqU5+PqhvBNgmga//Z8baJ1m3+9p5/Yku3eliA2aGGU6XWPadI2PPFn8Z/h9e1I888M4Rc8LKut4sda21jvvUoqGpuK3HgghcsukM8SHEkW9z+/f/QaZ3Ck9pyLRsBT7mmSmxARAMBB6HSul3wA+iGl+H6UuY63yVxMDSGJtNbj9d5MEjgOrsJIXX8UqOrgIK3MhA5zFGtjPHf7vpYyeXuJ0uMLAB4CHI9HwPoBgIPSXw7fpw9c+CywH5uQL0uV2Efi5LeP6RoUQ4/Pqz17PN2s/pfj8Pu66e2XF+jt38hzd13psyZhwe9wsXrEI0zSZPX+WDdGJXMbKArBuH+DEodyZANZxjTB7joMnftO+Qaxpwu6dKX78fNy2azqc4PMqWlodfDBYeAavrlu1D5JJk3/8/CC9vUZRE42aQ2PluhXDFf9HUaBQeLxu3J6xTicWQoxHbGAIvdAzOYft3bkv1/tYOhINyx/rJDSpJwCGC/Z9GhidVzn6bWwivn8Ta7CexirC6MQa+KeAb0ei4SBAMBB6FZgN9AOvRqLhD4xcIBgIrY5EwwftDiwYCGWArJscHU4H/jo/GwMb7O5aCFGETDrDzpd2T9kj+TRNw+lyous6Xp+XFWuXT1gsZ0+cJR6Lk0ymiiq8NJpS0NjcyOBAjAfeHChDlGK0VDJFIp684/ZMOsP+V94o6BpKQWurxkc+am9mrK7DJz/RV0jx7pw0DT7+J01FPSaZMPn7vx0gFiu9c7fHzZqNq8eIR8PhsP5uJfVfiPIYHIjd2PpWaMbfnh17c7UzI9GwpKVNQpPyFIBgILQZ2IZ1hv3tg3w7Bv0m1qDdwBrIO4b/mwLegjXp0DF8+0ibk8BuoBP4X5FoOOc0fyQa3pTjvnIM/t8gx+BfKSUfTIWoEoZhVDxVXGkqX7XgshrZ01/fWM/yNcsmLI7bLVi64JavTdNk3659RaVymyb09fTLqmiFuNyuMScAnC4ndQ11xAZiBV2nuUUjkTDxeu1bS3A44L/9jyY+99kBuq8XtvKulPU4awsMbL7PQ8dWT8F9nj2T4d++F6e/f3zZLLmycOob6ib5kpMQE8/r9dzYAlDwKQC528lf7SQ1aX6xwUDIB1zDSou3+/saOVBzRBLoBg4BXcBvRKLhIZv7rJhgINQCXCfPz+3hxx+sTEBCiLyO7D9G56XOCR2Ul5tSCqUpVm9YVXOrhvkqy4+lta2VdfeuKVNEYkS2DIARF89cpPPS1YKvV+pxevkkEibf/nqMzqsGesbENLljL75ScNcqFx0BD4YOc+cVflLBSy8keP3VFPF46a8hC5eNvc//1iChsUlqiAlRbvGhBOlUuqjH5D/1xnRFok9PzXTDSaymMwCCgdCDwDeBdwOfB+w+psIc/ncM+CPgV7HqBvxv02T3l7aHi/srq157yTP4V2rSzBUJMSmsXLec+sY6rl3pwul00NPVO2kq+AOsu3ctTpf9b1FjvZYVulLi9rhIJQt72V+zcTWGYXDu5HkS8QRDg7nniB1OB3MXyLGqlZBM5J6YmbtwLn09fTknCUa72qnzfz7Vz6Z73Zw8kQET3vK4j3nzx3dsoNer+OBv3DqxcO5shv94JkFvj4HTCes3uHnsTcUdp/fKLus4v0KP8sumfUl7zsH/yASe11t4NoIQojSD/bGiPwNkCjrqV30Q+GJJQYmqVZOjumAg9NfAU1iDc8fwf+3Kh/081h79hVj775+MRMM9Nl276gQDoeXAEfI8F5pamtiwZX2uJkKICdbX3cfeXftrutK/pmnc3VH6a83oCuPxoQSGrls/D6XAtLYyOJ2O4eMArayCTDqD0hTpZJqMrt/IqtA0DdO8mYbt8XnIpDMl1144efgUfT19d8TrcDqob6gb1/ctCjfQN5A3tV7XDQ6+fnBcdTYaGhRvfpuPlXdVR/bKT36UYNeO4k4OyaahqZ5lq7NvxalvqENzyNZhISqllAmAeCzO4X1H8jX7T5Fo+B9LDkxUpZqYAAgGQg8Da7BS7z8J5Mk3K5oO7ItEwxttvm7VCwZC54F5udoopXjobQ9UKCIhxHjt+ukrxGP2VRMvhObQMI3C9x2OppTC6XKyfM0yPONYLXQ4HNQ1+Et+fDEy6QzJRBJdL+4D14nDJ+nv6Qes73vhsgVMmzENf70fTauJt+Sal0wk82YBjHZ47xHiQ6X9PWkaeDyKRMJEKZg23cGWrW7Wri9PvYdMxuSLXxikp8cABS3NGlvu97J/b4ozp8e35O90OdE0jdnzZzFtxrTs7ZwO/PWV+TsUYiozDINkIoWh60W/FwGcOnKa3u7eXE3M/Ym49tprXyg5RlGdqv7TRjAQ+gbwK8NfZjsirxgm8BzwP4CeSDR8YnwR1q5gIPRd4JdytZHBvxC1yTRNTh87g6/OB6bJsYMnqrJegObQWLx8EY0tjTnb+ep8aJoiGU/dOLNY0zTcHteEF88zTZP4UAI9o2NioshdfTmVTHHhzEX89X7mL5p3ozp6pQs7TmXF7pXNUym7aC63YvZsB5cuZjAMa6KgoUFj+UoXd61yMThoMHOWg8ZGjT2vpejq0mlo0Jgz18GZ0xkOHUzT32dlp4z8UwpbVvdvV9A+f6z+PV7PhP89CjEV6LpOIp5ELyiNf2yH9hwmEU/kavL1SDT8/pI7EFWraicAgoHQ7wGPAj/P+OI8DbwIPAB8NhINh20Ib1IIBkIprJMSslp9zyraZk2vUERCiHJ59WevM9g/ONFhANbA3V/vp23WdFqmt9xyn1IKX52PeCw+nLoPLpcLn7+4fc4TaWRCIF/6uFIKj8+D0+G4sV9aVE5/70DBbQf7Bzl28Pi4j+erJZqmsf6+dQXVAFJK4fG6ZfAvRIVk0hni8cS4Jvb37tp349jAMRmmI7Lj6clTXEjcUHVFAIOB0DuAvwSWYg38S/1EZALxSDS82K7YJpNgIPRlchz7N0IG/0JMDpvuv4ddL71ScirzeIxemWxsaWTpXUvGbOd0OfH5vbfs469FSin8dT6GYvEbkwC3n8ms1PD+f02TvdITpNBzsgHqG+tZt2ktR/YfRc/o6Hrpq261QClVVE0KGfwLUVnJZMoa/CvQlFZSEeA8kwcmmno/8NVSYxTVq6omAIKBUDvwD8B0xjfwfxH4XCQa/o5dsU1C04G/A54ky8+6HBW4hRAT576H7wWsFeqRVb2Xnnm5rH0qpahvrMPn9zFvUfZyIw6Hhr/OV9ZYKs1f58PQDTIZHafTQSKRvGW1xeV2yuB/Ann93qJqZThdTtZsXH3j6zdeOUA6PVkOA7rJX+9n5boVBbd3OB0y+Beiwm68l5hgUNoivaZpuSYzFfAeZAJgUqqafMNgILQDWA+4sSr6FxqbiVUgsAnwRqLhF8sT4eQRDITmAC9hFT9cRpZMgIcff7CCUQkhJsrOF3cVfORZsWbMbqN9STuGaYyZPq2UwvX/2HvzKFnSs8zv+SIiI/fM2rdbVXdf+t7bfXtRb0qptaKR8GgY4MAAY3NUxth4YKgZDzM+Mj4+mBmbwdgDKcNgPJYTA2KZFowAIbUQ0K3uzt773r77vlXd2resyjXWz39EZXXVrcyIyMzIrO39ndNSd8YXEV/lEhHv+73v88g+BIJ7wyqMcw7TMMEERj3/2wDDMJDP2ls02pFdzuH21ds7zoLTH/Dj1JMnMXF/AnPT8wCsKodq1TmbWF11DIT8kCRaLCCIVpNdzjWsS5JZXMada3fshvwUgLdS6eSVhk5EbDu2PAHwhSP/FH29QglAvU9/51Lp5JNezmm3M5IY/UMAPwabz98n+5D47POtmxRBEFvK/Mw87t0cQ7FQXLXOq/9YPtkHxhiOnT6KWFsUnFuBlqHrABgEgSEUCbnqLSaIZqMqKpSS2tDD9PSDaUyNT+8YC86+wT4MDPfXtE85WScIjFb8CWIL4JyjkCvAMCsn1Gvl4nuXnMRQy2fRACzDEmPvAVAAEFrdvgKr8vonU+lkc1YSCM/Z8qevkcSoAmvVv1Y4gP82lU7+jsdT2vWMJEbnAVT38IHVp/vk84+3aEYEQWwnph/M4MG9B1AVDUxga/Z+hq4Dq33TZaX7jX3tVmDw/Kef3cLZE0Tt6JoOXdOhaXpDQbxSVFAqKVicW0RmIbMtEgKMMQwfHsLSfAaST0JbZxvaOuI1HgSQRLL3I4itJJ/N12X3V4kmtDBxWAmCn0ulk1/18sCE92xZAmAkMXoCwAU4qNBXQAfwrVQ6+QPez2r386XEqMis97Aq4WgYjz/7GHxyrR8NQRB7jemJGSwvLiPeEUfvQA+t6hM7Gs45VEWDUvJmIUspKpiZnMXC7MJaMkAQ6hPsqhkG+CQfuvo60T9U22r/hsMwhlAkCFF01A0mCKJJKCXVs+sSAJx945xnx6rAHVgJgV9PpZO/1cwTEfWxJU9qI4nRfwjgtwAM1Ljre6l08ukmTGnPMJIYvQvgQLXtfft6ceKMe/EfgiAIgthtFPNFaA42jrWiqRpEUQTnHLNTczANA9nlLEzOYWgGfLKEcCyCxdlFW5eBtVJ8UUBHVzsisQh0TcfC7AICoSC6+7rg8/k8sZUURQHhaLjh4xAEUR+aqq1VJ3nF5Ngkph/MeHY8BziAIj5cwP3xVp2YqE7LEwAjidFfAfDPALgxdTYB5AGMAfhHqXTycjPnthcYSYwasEQWK9Ld14VTT55s4YwIgiAIYnthmiY0Vfd0xc0tSklBPptHrD3WcoE9URLBwMAEK8kgSbTqTxBbAed87TokigJKRcWzliIXvf/NgsNKBIiwkgLfTqWTP7IVE9nrtDQBMJIY/QiA12AJ/rk591wqnexp7qz2Dl9KjMoMKMHmvT/x2DH0Dfa1cFYEQRAEsT3JZfMbrBt3C4ZuoJAvQCmp6OhqhyAK8Mk++AMyuVMQxBaiKip03YAs+yD5JJiGCc45isWSZ9eiJpf/18prqXSSbMdaTKu9W0ZhqUV2uxirmZzX37RGbIIB/x42wb8oiRT8EwRBEMQqkWgYhXwRuq57orpdRikqKOQLYIIApaRAUzW0d7VjZWkZCzMLEEQBA8MDaOts27CfYRgYvz2OzOLy2mogWxXmBAAOS6ATAJjA4PfLiHe0YWlhCWpJXdPoWK9BMHZ7DOFoGKIooFgoQX9ICJExBlEUEGuP47GnT6+9fuHdS2uOAAeO7idnAIJoEG5yKIoKcEAxOQzDgKbqALO2eYHeeCsBh7cLyB8fSYzqAN4FcBfAO6l08jc8PD5RgVZXAPwJgI8C2Odw7gUAh1Pp5HJLJrZHGEmMfgNAVfHErt5OnH7qVAtnRBAEQRDbH6vHfhGmaW7qiTcNE/lcHpFYZJMIpqZqyK7kMDU2BU3VwBiDYRqeJhPWJwBawbFTR3D72t1NOgWyX4ahGxAlEeFICNmVHATGEIqG0NnTiczCMiRJxODBQURiYRIMJYiHMA0TuWy+qee4cu4qSsVSrbuVg34FwE8A+I+wyvibgbl6/H+eSienm3SOPU/Lrr4jidGnALwIy34ujOpfnGwqnYy1al57iZHE6CKANlT53Nu72nHmmUdbOymCIAiC2IaUCiXcvHILy0srG1bNGGNrQXelwFuSJPQMdGP6wUxr1P53ID7ZhyeeP4NQmGwFib2NqmgAW72uACjki00937k3P3BKGBZgLRbOworXxsExDQZ/zszlX3zTcvgbSYxmAJTjNQ7AQO3ObpUoJxsMWAvCnyYNOO9pZQJgCMB3AQzC+oJI685f/v9iKp2ku0ETGEmMngfwmN2YT3z+456oBhMEQRDETqJULGElk0V3XxfGbo9jbnoeuZXcVk9rV+MPyHj+089t9TQIYkvg3CrxVxUNDIA/6Ieu6SgVmys86qL//2IqnbSNF9YzkhjtAWCCIwOGbwE4AyAKS+zdq6CipjkRzrS6BeBVACcByLASAOLqPwyABqAvlU5mWjmnvcJIYjQLIFJtuyAIeOHzH2vhjAiCIAhia1mYXcS9W/eRXc56WpZPuCPeEUd7RxsOHNu/1VMhiKbDOUexsCrmx4BgMAAODqWowDDNpl+D7ly7g8yibXc1B/BkKp38wIvzOTmP1cHTqXTyPQ+Pt2dptQjgVwB8GVYVgADLDaDcCvBHFPw3h5HE6FdhlfFURfZ7UbVDEARBENuf8+9cRGYh09LeeWIzy4vLWF5cRqlUwonHjm/1dAiiqeSzhbW2IMYYxFWbzYLR3LL/MiuZrNOQr3kV/K9yAsDfAOiDFe/psGK/enkH3iYU9iwtTQCk0smvjyRGhwF8AkAPgAewvhCvp9LJf9fKuewxnoFDtcfgwcEWTYUgCKK1RKNhaJoO0zSh6wZCoSDmZxcQCAXWxty9cQ/c5Bg+MuyJ9znnHKZhopAvIBqPNnw8whsMw8B7r59Fscl9ttsShm1b5bAwuwhV1SBJEgRqRSR2KZxv1AQxTbPpJf8bzm9/ATAA/JKX50ulkzcBrJX3jCRGjwH4VwDOA/hFAL01HpKNJEZNAD+aSie/7tlE9yBbcpUdSYwe5sD9300nG/aiIJwZSYxOw+ZHFgqH8MwnPtLCGREEQdTO7Wt3kF3OQRQFRGIR9A704Malm9ZrkgDDMCGKIuLtMQSCASzOL6GQK4BzjnAkjMRnnwdjwKX3r2BqYhof/1wCjDF876XX1iyWGGMIhAKIt8cwNzW/pnQu+SREomEoJQWqooFzE5wD3X1dAGOYm5oDwOGTZQwfGkJmMYOlhQxMw0QoHMTTL3wEd6/fQy6bg8/nw/FHj0FVVcxMzGBxPoNgKIDjjx4DYPWjz88sYPDAvq16q3clc9PzuPrBtb0hzMcAhg/dAXyyVeVn6EZdf/+ZjzyK+3fGnMqH64YxhkPHD6KtM45gOORJEo4gthu5lfyG318rHTzOv3MBhm7YDbmeSidPtGQyq4wkRp8G8AbqW5BWAFwC8BOpdPKGpxPbA1CadQ+w6q9Z9W5K4n8EQWwXbl25jYW5Rfj9Mtq62pDN5JBZzDg9uGwgEApALambHrSOnz6K8XsTKBVL8PtliJKE3EoW26UKvL2rDWeeeQzf+/Zr4JxDFEV87Ps+iomxSUzcmwAAROJRHD5xCIFgI1WUewvOOS6+dxmLc4stPe/DD/eiJEISRcvnGwATGHySBMMwN1jqHTl+CAeP7sfi/BLOv38J3OTgsBwHJElCvD2GpfkMTG5CEASAWwmqYCgAzgFVUdDe1Y54RxyZxWX4JAldfV1rxx+/M45ioYSB4X5EYhEcO34It67dwcLcIoYPDuLW9TuYm1mAaZowDROBoB8//J//ABhj+Prvf6NpKuV9g30YGO4HYwzReFXJIoLYUeRWLFs/ySfBMIya7mVeoOsGrp2/BnX1ulMFDst2L9miaa0xkhj9IQCfA/B9AA7VcQgO4O+l0snvejqxXQ5FfbuckcTo7wL4SVT5rBlj+MQXPt7SOREEQazn4nuXkc/moWmaNw9H27jU2StEUcTAcD8OP1LP89Le4sq5q5idmmv4OIwxHDx+EG0dcXDOMTc9j4l7E2vJmvW2gOFoGAePH8S189cgyzI6utrw0U89B79fthJTHBDED1tZZyZnsbSYwdFHjkAUK7e4cs5hmiayKznMzy96Ujp84OAQIlFbiaCKLC+t4Oa12ygWiujo6sDBo/sxN7uA7EoOk2OTWJxbgmmakCQJ/UN98Af8uHHpBkyz+g9TFEU8+vRpCIIAJjBEY5QEIHYWmqpBUzX4/DJ8PslNz33TOffWB2sVbjYoqXQy4DSo2YwkRn8PwD9G7X3+86l0srsJU9q1UAJglzOSGF3Ghz6dmwiGAnj2k8+0cEYEQRAWqqLi3Fvn92Y/tkf07uvFI2dIPM2O9N+8CU3V6t5fEAXIsg/9Q/1o72rfsC2fzUMQBQRDQRiGAW5yiJIIxqzHq1g8Cp9PQl9/z9pr9YlX4AEAACAASURBVMI5YJoGVlZyyCwuI58vNHQ8xhhOnj7mwbw48rkCxu5P2LYXqIqK29fu2P7eI7EIjp0+CsBKCISj5AxNbF8459A1HabJoalqxQQXY8zqvd+CpPSVD66iVCg5DeMAXkqlk9/fgim5YiQx+v0A/hzuWgM4gBKAP06lk/9lUye2iyAlxd2PbQpdKdmWBBEEQTSFN/72Lbzxt29R8N8gs5OzWz2FbY1SUqFr7uWGGGNgjMEn+zB4cBBPfvQJPP7sGZx84uSm4B+wVvqDoSAAK2CVfNJaQN3WHsO+wT709nU3HGQD1opNIV/E0kIGagMJDQAYHBrwJPgvk88XHLUFZL+MI48ctj1nbiW39u+GYSCfayzJQRDNwjRNFPJFlIoKFEWpWt3C+dYE/3eu30Wp6Bj8A8Dydgr+ASCVTn4LwCkAOaexsN7dFQDqSGKUsuEuabUNINFCRhKj/xoOSR4Oq6RQECgXRBBE85ibnodSUmDoBu7euLfV09k1cM7x6kuv48hJK7DqH+rb6iltK95+5R3XIltdfV0YPjTk2bl7erogit6J2XFw5PMFFAqNJc0CwQDibVHPgn/T5JibXXA11if7HD+P2clZ9Az0ALBECznnns2VILzC0A2Yhrnh+9xKUT87ZqfmkFlw5azOYbUJbztWhf2iI4nRXwHwC6gesxqwdM7+M1h50v+mNTPc2VACYJcykhidBNDvNC7eHqfgnyCIppJbyeHKB1fd9CHuHTzUKTBNEzcu3QQAXL94Ax/7XIJU1AEszS+5VryX/bKnwT+wscffCwzD8OR+HQ6HPA2ovY7NF2YX1hIA1vEp+Ce2B4ZugAkMgiBAEIRNwb4oCjBNvuVOI2XRWBeMptLJv2zmXBollU5+GcCXRxKjvwngn2Bj+3r5A5BhJQKaY1OyC6EEwC5jJDH6i7AyZW1OY0VJxInHjjV/UgRB7Fms4PRWQ8F/s1ZVGjluKBzCo0+fBmPAu6+9DwaACULFXnPGGGS/bK0YcROy7MOhYwdx/dINGIa5aWyjf+u5Nz/A0x9/qqFjeMHC7CLau9pw++odyAEZS/MZLC8tAxybVs0kn4TEZ59fe23s9jh8sgRRkuD3y4h3xGs+v1uRPEEQcPqpUzUf3wlJ8u4R6+rlmzAMwxPHHnnVEtArTNNaoRdXk07rWy4EQbAcDNb9/kVJtBX7XP/19wdkT+dKEI2gqhoMw4AkSeAVgny9xQr/lbjywVU39xAOYCaVTv6fLZiSJ6TSyZ8bSYx+BkC5zJ8DMAFosCwBpwC8tEXT23FQAmCXMJIY7QVwFUAcLrUduMm3xcWKIIjdydUPrqFQKCJbpxKyIAhgjKGzpwPRtijGbo1BL6/AMAGCwCAH/Ii3x9DR2YZILIKjJw4DACbHp3D27fPw+2UcOLIfuq4jnysgu5yFoqiIRMI4dOwgMkvLmJ6cgeyX0dZp5U1vXLwBVdUgSiL8fhmx9hgCwQAe3H0AVdXQ3tWOoYODa8H+mWceg6qoOHr8ECLRMPLZPC6fv4Z8roADR4Zx6OiBtb/p1rU7iMYi6B3oweD+Abz92nvIruSsAIkBoiBAlCRomgbTqG8Vab2lnBdoqrbmIw8At67ewfzMPHRNx/ChQXT1duH21TuId8axvLiCzEKmpjlwzqGpGr737VfR3tWBpfmlTQ+wjDEMHtyHwyfcux64Ff47euqI62O65eRp75LrxWIJ4WgIhmFamhmrOYByaXw5aSSIAkzT3BhsiyLArJVLQRAQiYbR1l5VF7guJienHW37ioUSNE0DA8OpJ0/iwjsXq47t7OlY+3elpMIfIMtLYuvhnIOv/r40VfO8wscrXIr+qQB+uvmz8ZZUOvnI6kLnvwDggxX8LwC4BeA3Uunk323l/HYSVFe1CxhJjF4AcBp1fJ5PJZ4kv12CIDzH0A289t10TWXukiTCJ8voHexFR1c7MguZtaDciUOH9yMUDlrnc3klNE3Lf10pqRgfn2zIgnBo/z7E49G69zd0A7lcHuCAT5Zw6/pdcGBtVRWwVvbdVgcMHRqsKVgGAKWk4M71u2jvakc+m8fU2JRjkrgseteIyn6t9A/14/ijRx3Hvfqd1x2TKP1D/Z7rJpx69LirsnU3ve2ccywtLaOkKGsr6/X2xLe1xRCNRjwtqc/nC1hYWKppnzvX72Ls9njV7fuPDKOzp3PDa5FYmNoViS2nLPxXb3K22Vy/eAP5bN7N0AepdNLbnqcWMpIYbQdwElbJ/0wqnWzc53WPQRUAO5iRxOj/BqsfpnYTXwBg1FtHEIS3nH/nIvK5PBhYTcG/IAp47JnHNrzmNvgHgGw2ZyUAarikMWb1ckqS2HDZfaxBz3JREhFvi616vXP07evF7Mz8hjFnnj2DS+9dgq47q9pPjk25TgDcunIb0w9mYBg6OAdmJ+dcvx+1KOx7xdT4FKYeTFnfMQByQMaBI8PoH9ooe+P0kN7T3+158D98YND1fdXNOE3ToSgbnQzquW8HgwEEAgFP7/m6rtcc/APW79ouATB2e3xTAqCQKyISq+9RhyAaxTAMaIpmXZ+3afB/4d2Lbq/HRQA72v87lU4uAUhv9Tx2MpQA2IH8Fx/9GUjMnwMQQgNVHIwxmKaJYqGEYCjg3QQJgtiTzE7OYmm+9oDAH/Dj1JMn6zqnKIowDAPd3Z3OgytgmhwrK7m6H+qisQiGhgc8C6ys45goVrBvEgSGx555FIDVXlG0UYN3U83wvW+/VjHQ3w4q1o5wSxUfAJSigusXb2L8zgM8/cJHXH0WjDF0dHc4jnMFAyRRBBMEhMNBb465iuxCNd8NHR3tED0sWeacY3Jypr65VLBT3HTs+5MY2D+w9tpWi6oRextV0aBr+ra9Nl5875Lb4F8F8G9T6eRUk6dEbHMoAbDDWF31/xnUu+q/DlmWIQgCfD76GhAE0Ti12vvJfh9OP3m67jTm/gODACzhpXr7MbMrOWSWluGTfXWVsQ8P7/NEmG09y8tZZFfs7Y8fefwEzr99wbbX/vrFGzj+6LEN/72ytIJAKIjcSnbbPszWSyFfxKvfeR1HTx7Z4CdfjexKDqFIqObzlEULJUmEIIobAmuvy9R13XBV8WEHY8yz4L9UUjA3t9D0744/uHlRguwAia1A1/Q1O8rtyL0b92q5d91KpZO/3Mz5EDsDivx2CCOJ0R8G8FVYIn9umXvi+cc7z735QcU7f2dPx6plCWXWCYJojFKh5Ki6HgwFYBgmdE3HqSdPbhCWq5VYPIpog2X3nHMYhoFQOGSVeNaYADh4eNjT4J9zjumpWSy4rKI4cGw/Ju9PVa0EmJmYXUsATNyfxNT4NAAgnyt4M+FtCDc5bly6Cckhsc05R3dfl+PxygEnB4fABMh+H2R/ZWX67u5OTwNUzjlmZ+edBzoQrBBM14NX8wEsvQ87fYn1QoAEsZXourFtn5NLhRIW3d0vOKzg33u7E2JHQgmAHcBIYvQsgMdR2zqZlkone4DRFwB8r9KAvsE+68K2qh7spWURQRB7i6vnrzmukDz7yWeQXc55spIyNDzgPMgFkWgYsl9GdvlDpwLZ74Msy8jnClXnGgj4EQp5U+5tmiZMk+PalZs17bc4u2jbBmCaJl776zRC4SB0bfs4vpQt44YPD2FmYtataFVNOJXDtnXEHVfrGWMIhAKOVXJ+v4yurg5Lcd8jTNPE/PxSw6v/ABCPe6P672UQ9PhzZ3D+7QvQKnxOlWwKRUmk1X+i5Ri6AdNjVxUvuXnllt3m8s1LSaWT3vYmETseivi2OasK/4/WuBsH8FcjidEDAH630oD2rnYIgoBgOABRFLdEyIkgiN3DigurPzdjygiisNaX7w/IYIxBVTUIgmCV3XsQDAiCAFmWUSqWkM1ZQWgoHFxbPY7EwlBKlgDbw8HPwcPDnszBMAzkcwUEg4E1Oze3BEIBywDJ7vi6geyyczm8V6ytmK//OxggMAGiKOK5Tz+zIVAOBgO4dfXO2vhwJARBEJBZWoahGzW/J26pJjBZnn8g6HdVoeLzSYjHY54G/wCQyxVQKjnaebnCq+R+JrPiyXEAILucRc9ADybuT27aplVIepiGCVXVKiYHCKJZmJxvy9L/uel5PLj7wGluHMBdAJ9ozayInQQlALYxI4nRIoB6avfmUunkD44kRn8KQEW1HVVR1/yDgVWPYFGE4HEvK0EQewOnh6RagmXGGCLRMAzDAOdWuTAAyH4Z+/b1eyxmZiKXy0MQBPgj8oZgiTGGQNAPBC0f8lKhBMM0MTjY71nApygqVrI5CIKw4T0URRH+gAzJJyGXzVcUKWzraFsr628lgihYInycI9YWxaETB5FdziGfzaO7rxsd3dZtp1RUwBhsfdy7+7vR3d9dcdvy4jJWMlkszi1iaSHj6d8wdnu8ogigKImWm4RLent7PL9vKoqCTGbZk2NZiaXGj5PL5ZHPe9c6YuhmxeAfsNo4TNPcUKHBOYdSVCgBQLQU36rWR24lv6ZBsZUJgXyugNtXb7tdtHsvlU4+2+w5ETsTSgBsQ0YSoz8G4PcA1Hqn4wC+mUon/wEApNLJr44kRn0A/j0eah/IZ/PWylO2AFEUwAH4KfgnCKJOnB6M1vvZOxGOWsJsDwfZfX3dngX/nFvB//z8EjjgygklsDomEvXOjoxzDkFgmJiYtpKyAtt0/Eg0XLF1IhgONuWBtJyMsJTy2zEwPIDJsSloqoaO7nYMHti36fOMt2+WpwkEqwf+boh3xBHviGPokCX2eO6t81jJrICbjf+91cr/pRq+p9ZxvL1vcs6xuOhN8A94U/5vmiYWF71NwEyOVQ7+y1T6fCzNDtPTBCBBOGGnVdFKdF3HjYs33F7vX0mlk59q9pyInQslALYZI4nRt1GbP2f5SpBJpZOVVHO+giraAfdu3sOBowdgcr7mp0wQBNEMwi6DZsYqP/z39/fWHJxVIp8vAuDIZFZsFfSrUS7V9wLTNCFJEgLBgONDZjQeQTFf3NQzHY6GXSne28EYQ1dfF9o64uAmRyDkRygSQjAYXBM5LK/qbyVPPHcGAHD/1hjGbo/X9fmV8fkr59e9LuWvFd0woGm1u1E8DGMMAwN9ngTLiqI2fIyHUZXa/0Yv3QwIwg3lypNy0L2Vq/8X373k9vxLAP5xk6dD7HAoAbCNGEmM/jncB/8cwBI4HwBjUiqd3KSitKofULWKoJC3xKPKpaX5bGFt5Y0gCKIWnB5MDp845Oo4Pt/mS1ZPTyckSQTnaKiceWZmDlqFfn63xONRxGLR+ifwEIIgQBAYci5F8ILhIIIANFVDafWhdP+RYdy/NYZ8Nl/Tw6koijAMA/6gH09//KkdJQK7/8gw9h8ZhqqoeO/1s1DrCFArBvqsxkqVsLf3S9M0MTvjjcr+0JA3IpkAPF/9B6zqm1rxByq7LxBEM9kq8UnDMHDrym0oRWW1Hc7V9X0WwP+QSiftS2yIPc/OuePvYkYSo8MA/gzAUy53uQvgR1Pp5Hur/13Ne+uw3UECD1kDGYaBQq6wVlZKEAThhvdeP2u7vZZV1UCFUny/37+qWVLz1DbQ0dGOubl51CtmHo1GXF8b3XiWc84xNTVb8zzK4nSlogJd01HIV3creBjGGJ75xNMQRQHZ5dyOtluT/TI++pnn8MbfvlVzEqCSsn8tlXAdHW2IRLxrBQGA7GprXqN4Gfzruu7JnB5GEAQYFXQtyly/eGPNwrKMqmhVLRgJohmUHUua8RuohqqouHHpZl2JTQCXUunkV72eE7H7oATAFjOSGP3vAPzPANwaWpsAHq204l+B/x42LQBKcbPCsGlyaKoOuUp5JEEQxMM42al92KlkT6VV6I6ONs8SkqIo1N3PGQwGXPydH+JmzpOT9Qv4+WQfOOfg3F0Qum//AIYODWHs9tia3sFODv7XU08SQH5oNZkxq83CDUNDA54nyQ3DwPJyYyr7fr+8WpXg3dzm5xc9O9Z6fH65ogVgmUoVQ9vVi53Y7bSm7H96YgYzEzMw6tccWEmlk5/xck7E7oWaqbaQkcTozwP4NbgP/gFgyWXwj1Q6+ZuweoEqUipuLhywbLEo+CcIwj1KqVoRkoXpQrSNMYZQZLP6uqp6039sGCYePJiqe3+fz+d5/6fdCqgbZL+MWFsUB48dcBzbu68XqqKib7DPE2/57cZHP/McunqtVhE3iZqB4Y2r5FKF1pNK9PR0eR78c86xtNSY8F9bWxy9vd2rCQBvvqeGYUBVG9cjqAS3CeZFUVyz4nwYrUnzIYhqmEbzEgDZ5SyunLuKs2+cw+T9yUaCfxPAv/JwasQuhyoAtoiRxOhPA/g3cJeEKV99DAD/uoZzHAJQdYmHVVIvZvBy8YAgiD2AsyWR8wNUpdXX7u5OBGws5JxQVW1VOdxoaCUzFosiEvG+39srOro7cPvqnarbH66s0DVjR/X8u+X0U6cAWLa2t6/dweRY9YSPYWx8D9yU+AYCfk+EKB+mUCiiUCjWvX8kEkYsZv1+vExOLHhsvbgeO2FBw6z+WQhbLNJI7D3MOvQqqjH9YAaGYUBTNSzOeVZdYwL41VQ6+TteHZDY/ey+J4AdwEhi9Cas/ny3d2oTwBUAn69R2OOc3cZQBQGjWvyPCYIgACAYDiC3YleYZH+pezhoCYdD6Ohob7jnX9M0LCxULYJyhSgKiEbDnqvDT0zUX/7/ME4JmOOPbeyl3u2l1IwxTD+YsR1TKpQQiX2YdHLq/4/FoojHvROALKPresPf0ba2xq3+1sM5RzabQ6m0uU3QK0y76hduOT3sPzK84WXZ7/PcdpEgnBCYABONXzNvXLqBfNa9XosLTABzAD6XSicveHVQYm9ACYAWM5IY/ThqD/5/IZVO/kYdp7NVy4m3b35ocCNcRRAEsZ4DR/bj0tkrVbfX0jsviuJq33/j83LTeuBEJOJt8M85x/i4twLN8zbK8YIgbFS2Z4C/gaqKncCtq7cdkxwPi8k5VQDE41HP7426rmNy0j5R4UQ8Hq3p9+WEpmnQNB2ZTGN6BI0SiW3UtmCMQfbL9HxCtBzRJ3rSNlVaZyfoAf8jgPOpdPKbXh2Q2FtQAqD1fB7ug3+Vcx783Te+Um/qsQhgs6T2Kr37eje9VsgXIQgCGGMIBHf3QyJBEN7Q1deFYDiIYr5yGXM1z/W17et0R8IeupB44acejdYi0eKM18E/ANu+UdM0cevybZw4cxwAEGvCKvZ2I+Nx6XpnZ3tT+v6np+caOoYgCJ7aUnLOYZqN6xF4NZeH/9vQDQgySVcRrUX0KMHm4RXkP6XSyf/Fu8MRexFKALSQkcToJ2Ep87vBSKWTjUbgvwrg31bbODU+jf6hvo0n1Q2YbHf2hxIE0Tzi7bGqCYCHLUcfZn1fdSTiTcDNOUcu50ovtTIMGOjv9XR1dXbWG4/3h6n2vpcpVXB8ITZTrQIuFPK+NS6fLzTcitHX1+15YiKbzTXd8sy2/B9WYqOzp3PT616LcBKEG5jAwBhr6PuXW8k1KvrKAagAfj2VTn65kQMRBEAJgJYwkhj9QQBfh3vBv+lUOtmwkW8qnfzVkcTor6BK4nFmcmZTAgAAOAc8qb8lCGJPkFvJYWaiup+93YMTYwyCKKCtLb4mZNYIpsmxvLwCRbF3JnCip7vL00Qo5xwlB7eEeuns7cSSzar3+vc/ny0gHPVW0HC74eZBu5KfvK7pG6pRGGPo6+/xNMjmnCOfL2JxsbEqhd7ebs8T9abJGxIjdItju0VHfNN7zhir6gxAEM1EFEUIogDTMOtKAmiqhttX79Sb8FMBzAN4MZVO/rN6DkAQlaCraZMZSYz2AfhTuKv+mfIi8HeLaZhYnFtER/dmowBd06CUBPh8EgSRSu4IgqjO+Xcu2j4YFXKFqtuYwBAI+D0J/gFgenoGev1WSmt4bYfaTOG9wQP7cOvK7arb1wdTkm/3q6jXa6Vl6MaGBEAkEvas/HftHIaBxcXGRP9isSj8FRIYjVIoVP+desmNSzdtt1f67XHOoSka/NSaSGwBgaAfhXyxLodN06wpcbB+4AKAf5JKJ1+s/awEYQ8lAJrPVbhv/fl9L088khgddhozPTFTMQHAGIOqqOCckxYAQRC2+GSfrT+37cMPt3qsvYBz7knwH4tFPC+tnplprN/bjgvvXrLdXr7GM8Y2BLjERgKhD1tVRFFEOBzytAUEgCfiel7rUgBWYqJVvf8Ls/b2Z4UqLS3UAEBsFaIowufzWYKqnKNYcN9W5Q/4Iftlt61YJoCXAXw5lU6+V+d0CcIRWtptIiOJ0d8G4NafZzKVTrrVB3BFKp0cg8M9UylWLknl3HqYpp47giCccFrdtlPR7+xqhyh6k4v2KmgPBAKOx6plRX95OetJYqIa2eVs1W2x9hiGDw8BWNVFyDagi7BD8MmNf5/i8ajnVSCKojZcYt/b2w3R46o8wzA9taW049L7lx1/O0OHBje9Fgj6aTGC2FJEUYAkidAcbFcrceLMcbf3JxHAaQr+iWZDCYAm8eNP/dcA8EMuhxcBvr9JU7G9UnHOMTOx2YaoHPh7/QBEEMTuo1oisUw4Gq66Tfb7PJMcKRa96V92c91zuzLMuaVJ0EwYYwCrnADJLecemhCglNSmzmerccpbV+olf/g1r/vrdV1vuAqks7O9KffkiYkpz49ZDTutCmC1JchBNJQgtgLTNJHL5qHXkQAQBKGi5lYVekcSo79U80kIogYoAdAkAoHgZ2G9vybsV+FVACdS6a80bjJaGUfZabuypEK+6KgwTRDE3sXQDdtKIVESceBo5fymKIooFhWYZmOVRpxzzM0tYG7OvrTYDfv29Xla9q0ozQ+2j50+gq4KqumA9dB6+9qdDa/ZtWvsBpzE4mJtmwvzdE1fK+vt6enytMeec47Jyc2J9lrx+2XPW1Na8f0sU7bysyMQqBz8l4qKo3sAQTQTXTPAG7hX9Q32wR9wVcXCAPxC3SciCBdQAqB53AaQB2DASgBUumqYAH5ktVS/WfyW0wA7z+RyT209JU8EQex+JsftVw+Pnjpa8fXevm4cPnoAPT2dDZc0ZzLLKHpgdTc0NGDbrlArnPOmWf+tp6u3Cz7ZVzUR83DgtNtbu04/dbLqNsYYega6K27TNR0DA70IBPyeBtr5fOPiem1tMU+/m4D1PWhUkLAWqvX2l2GM4ZHHT1TdrjTJRYMgnChfMxu9Lpx68qTbBLM8khj9YkMnIwgbKAHQJDjn4wDuAijAKsPn6/4xAPx+bmBSTKWTf9HMeaTSyf8VVqKhKm4sk3xkv0MQRAUGD+yzfSi6fbWyOn1HZxtk2ddQqTXnlm1Z1oO+9mg07Pnq6spK9d58LykVFcxPL2x6XfJJYIwhFNlo+7fbnV0CweoaDj7Zh1C4sg1id0+n50G2pukNW/5FomFEo94LU5ZKSkuT++GIvf1kW2eb7XZR2v0OFsT2pGxXW/73Rnj8uTOuTgngf2roRARhw+5+CthCfveNr+gAfhnAawAWARQBKLASAr+USid/8sUXW+bs0VANP6lGEwRRDcaY7YpytXLzevooK1HyYFWQMYZYLOo4rpaVc8MwsGwjzucVum7g7VfegaZtfp8N3UBnbyf27d/oLit4HEhuR6oFk9W+d4wxdHS2expkFwpFTE01VvrPGEM04l7138131DBMLC5mMDe3OWnUTFRFBROqv796he/weuQmWB8ShFuCwcCHydMGLxPHHz3mNEQC8PhIYvTnGjsTQVSGEgBNJJVOvpxKJ38AwG8D+CaALwM4kUon/02Lp/KgkZ2p744giGpwzh2DpkJuYwl0X3+P215IW0yTI5drfPVflmVP+/5VVWuZqvrFdy9WDfo45xg+NLTpdTdVXzudUCRY8fVqCvQHDw1D8nCFWVU1zM83rknR0dEGSRJdJyacxnHOMTEx5cnvplZkv2wJ/FWZomhTDRSO2lcPEETTYescbRrsorITxl2HBOBnGzsTQVSG6rpbQCqd/OUtnsIvA/havTvrur4m9KXrBlnxEASxBmMM0XgEK5nqq90Pl6C3tccbPq9pmshkvPEtVxTFVYDlZszS0jKy2ZzjOK+ox9aP8z2QAKhS5g8AU+NT6Bvs2/B5en1f82p13Ws9glZUpdgRDAagFBWYD30HGWM4dPxgxX1C4aDnrRkEUQ+CKHimoSJJEnTdsRJucwaXIDyAKgD2AKl08g8BLMMmZ3nuzQ9sj5HPFVDIFz0r2yUIYnewOL8E2e8+eDpy7GDDK61lcT0vxNUA95Z+TnDOWxr8A/Z2ddX/rt3fAmAnGDc1Pr1B/HZ4/z5PvgOcc3DOoaoaDMNe7d4tXlamAFuX/CkVFVw+ewUrmeymAIoxhq6+rqr7Ork6EETL4Nyz3+SBY67cv/1fev7nKVYjPIe+VHuHv7TbyDnHg7sTjgcxTXPNKokgCGLy/iTmZ6or3a8XnBsaHkDAg9L/cpDVKB0dbejoaMfgYH/DxwKql5c3k+OPVnZZADZXXpTxOqjcjjjZdZWKVoIgFAoiGnPfY2+HqmpYXMxgenq24WNJkgifz+e58N9WJX+unLuChdlFGMZG21AmMASCAQwdHKy67263rSR2DuVrpxfX0FhbzI0IrsAEVrk0hiAaYPc/BRBlfgpA2m7A7JTzQwtjlohSqahsycMuQRDbi7YOe+VugX14mzEb8FAuwznHyoo3q+yRSBgRB2Vyt3DOMTMz58mxauHie5erbntYe6HMbncBAIC5aXv7xelVjYb2jsbbUQDr88/l8p5Vpfj9Mjo72z05FgAoioqxsYmWV6iUyWfzME1zY/DPGHw+H7r7bVb/JdFWOJAgWonlRME9e/4dOuxY4S8AuDySGK2e6SWIOtj9TwEEACCVTqqpdPLjsCwIqzI7aZ8E4Nx60NE0jdoBCIJArD1mu0q5vsfRyQbMDYqiemKv19/f0/Ax1qNpwwiVMAAAIABJREFUOnTdm7Jvt6S/+4ZtP2pPf2W/e2EPBFSiQ5KDmxwT9yYQWRXjarSvl3PuWfAPAG1tccgeOvBsRXKqzJ3rd6sKTxqGgXy2+vsmNWgVShBeYl0nvLt+tne2VdW+WIcfwP/n2UkJApQA2IvYpi2nJ9xZFnGTUwKAIAjE2qI4/dQp2zGmYSIcCcHXYC+vaZqYnbVf2XWLz+etvencnDfzqgW7hANjDAMP2f+tbdsDLQA9A84JntnpOTAweKHp5VXPPwAMDvZ7KnpXKDTkBFw392+N4dWXXsfY7fGK2zm3VlLt3junRA5BtBLreuGNCGCZts621coCWw57elJiz0NXVmIDuqZX9JOuxF6wkiIIwpnOng7b7Xdu3EU8Hl0VSavvHJyjZdZ6tcI5b+n18N3X3ser33kd3MaLyq5HdS8oqvcN9jqO4SbHpfNX0bCnF4CFhaWGjwEAfX09nms0eNUyUwvXL97AvZv3XZVKV6tUAYBSobqYI0G0HObODaZWXNjiVv+REEQdUAKA2ES1bD1BEEQlLp+9Yrs9m8li7O4DFPJFKyCoI94qFouerbwMDDgHh7XgVfDnxAdvX8Ar33rV6qc27N/HuE1v+3ZqAeCc4/7tMVy/eBMP7k7YqvfXgj/gd6V1cOX8tYb7eXO5vCeilIODA56W/QNlwUzV02O6YfrBjKvfaygcQsRGhPFhu0CC2Eqs4N/bCgAA6OqtroNRPvVIYvQ5z09M7FmosWrvcQfAcbsBxby7ckHOOfLZAsJRb0S0CILYmZx68iRefen1qoEU5xx3rt/FwSP7AfCaWyh1Xcf8/GLjEwXQ3d3pWU+xaVq2b60osbZ7fzfBgANHq1tMNWMFywnOOYqFEjRFxa2rt5FbyVcMEG9dvQ1REhGJRtA32Iv+ob66zxkKh5DPVj5PGV3TsTC/hM6uDoiiUPN7o2mW8n+jxGIRzxMznPOWV83ouoHX/9pWb3gNxhiOP3rMdnswFPRqagThDU1IAnT1dmJ2ahYle5et10FxG+ER22cZgGgJI4nRTwJ42WncoeMH0dZpr+5dJtYWbXBWBEHsdM69+QGWl1Ycx4migH/0pR927e2tKApmbGwGa4Exhp6eTvj9jVkRlhXfV1ZyEEWxqSuspmHite+mHW3tyjDG8MTzj9tuj8brt70buzOOnr5uqKoGn+xDMBSoOjazkMHYnXHIfhnz0/MwDLP2Kg5mBfLPvPCRmueaWVzGhXcvWtUSNnT2dOLE6aM4dPRATQkAzjnm5xdRLDZmjcsYw+Bgv+eJmbExZ2tfL0n/zZs1WfYdf/QYwqsijJWQfBJCYUoAENuLYr4IrUkaWOfePOfUJpdPpZPe+JYSexpKAOxBRhKjGQC23keSJOGxZx51fcxYWxRKSYUoiZCcxUwIgthlvJ8+i+yy+17j7t4ufOEHv892jGmamJ9fRKnBsnBBYOju7oJpmmCMIeDcb2nL0lIG2Wy+oWO44Z1X36tq5VeN7v5uW091SZIQilQPqnRdx/ULN7C0kAFjDJFYBPlcHpFoGEwQsDCz8OFgBkiiiI7uDpx84pENx7n0/mXMrx/bIJJPwtMfewr+YG2f3a0rtzFxf9JV4oExhhe+L4H9hxytuQAAqqphetrZPteJffv6PNdlyGRWPHHLsKP8njLG8Mq3Xq1pXzfPGE4JJoLYClRFRanYHG2KmYlZTNx3TNz9SSqd/LGmTIDYM1Apyd7kJwF8AzYJoPXWXW5YyVgPGqIkQvLIV5sgiJ1DZ09nTQmAuZl5fO3/+Y/4e//gM+jq6aw4RtP0hoN/AOjoaIffLzd8HAAtKfkfuz2OO9fv1ryfKIloc/C1r6Y2PTs1h+sXbmxSZF+at/QNFkvqZj92bpV8z07NYW56Hr37etA/1Ie7N+4js9B4Wfx6dE3Hmy+/jWg8gqcST7re78jJw1AUFUvzS47ONZxzfO+vX0e8PYYv/sj325bkmybH3Jw3CQ6vg3/OeVOD/7E747h3w53AXyXi7TEcdLY+21ZaFQRRxmii3Wvvvh43CYBPNG0CxJ6Brq57FDdVAPH2GA4/UpvziCAICIQCVAVAEHuQ+7fGcPfmvZrbIxljCEfDGBwewPFTRxBri8HQDdy9O+ZGHdkWQWDo7+/1LMjK5fKe9HyvZ3ZyDv6gjHh7HIZu4DWXPdQAEAwH0d7Zhr5B5175auX/bts33CAIQsOiek60dbbh8Wcfcz3e0A28/b13oSruWzUEQYDkk3Do6AE887GnNmzjnGN2Zh7ZXL5h0b6+vh7Phf9KpRJmZ72rvgCAuzfuQRAETI1Po9RAy0PvQA/2HdjnOK7RVhWCaBaFXMHWgrVRzr5xzmkIB/DbqXTyZ5s2CWLXQxUAe5e/AvATdgPqeSC0Voi8V0glCGL7s//IMHr39eLtV96pqdebc47cSg7XLt3AtUs3wAQGv19Gz0APegd6GxIaDQa97SH2KridnZzFjcu3YOhGQ+4Gj5w54XrswwHV2TfOrVVveUWzg3/AKg2vBVES8fynn8WrL73u+r02TROqouLapRu4ceUWQpEQnv7oExgY6sfS4jLmVgNspaggEPTXPCcAaGuLw+dSC8MthmE2FPybholbV28js5BBZ28nevp78H76rCdz8wf8roJ/oPbPmCBahSiJMAyjbktbJ/oG+zD9wFa8kwH4EgBKABB1QxUAe5iRxOgsHLxFj546gmi8NpE/xhhESSTxHoLYo9y6ehsT99z1XbtBEAQcPXUYwVAQmqaju8/RMmmNjo42BAL+DRUAjYitaZqOqamZmva58sE15JazEH0SnvroEwCAd197H/k6dQSCoSAYAw4eP+i6QuJhsda3X3kXxRa4FzQDJjB84vMfB+e8ps/SNE28+tLr9Z+XAYwJ6O7vxr79Axu21SqG6/NJ6Ohohyz7PBP/45xjfHyypn0uvn8Z2UwWhmHANE3XYpO1EgwHXSerRFGwFQckiK3GMAwUct5Z066Hc47z71xwFC8F8JlUOvl3nk+A2BNQBcDextEk+daV27aK0pXgnMPQDeRWchAliUR8CGKPcfDYAeSzhbX+8UYxTRPXL97c8FpZoO7kEycqWoWZholCvoD29jbkcgX4/TL8fj8YQ9XAkfNVhycbnIL/pfkl3L89jnw2D13TNz0gvvqd1yGKYk1q6Q9z8PgBBILur6sPr6Zml7PbOvh3aiPgJsf3vv0qAqEgnv3E0zUdt6O7A4tz9VlKcg5wbmJuag6maSK3koPfL6NYLGFw/z4MHfpQfHF+ZgHReBT+QGXtCcYYdF2HJIkQhNrtByuRyWyu2jNNE3eu34VSVKAqKgzDRCFXaEmlBmD9niLxKI6ePOJqvCAICJGOELHNEUURsuyDUkNbkVvKQrUFZ0vu/xfAAc8nQOwJqAJgDzOSGH0awNtw+B707uvdtNrhFlESEaabOUHsLTiQXckhnyugmC/g/q2xLZsKExg++8VPIRIJY2k+g6EKJciccwiCsEHVXFVUvPnqu9AUFXJAhqpoCIWDGDw4uOmK+ebfvQ1VUS3RMsaaKhLlZPNXCclnJWLLQebls1cwN+2NtWI9fOT5J3BydTX45ZdeQzQWQf9gL+7cuIejJ48gFo/im19/CUpJcVxhe+TMCfTu66np/LU6VrglHA0jEAxgYV0JvuST8PTHn9pUqTF+5wGOnjyMaDSyKlDJVisMNn65xscnEQwG0NHRBsaEtQTV2bfPYyWzglOPP4LO7g5klpbx+t+9tUEb4cq5q5idmvP873SLKIk484x7rYZy5aDXdogE0SyyK7nmVM1w4Or5qygVba+BPJVOOi7kEUQl6Cq7xxlJjC4DiNmNYYzh5BMnq65kOBEI+iF7pMBNEMTOoJArrrmJTD+YwfTEtJuSxqZQDigefpBijEEUrdVma/WfweeToKpa1Yeuju4OLC0sQWAC5ICMovMqjWcIAsOpp07B53PfH80YgyAw+GQZst/XlL5/N3MQRRHReBRf/JHPu9rn4tnLuHbppmOlQjgSwtMvfKTmOY3dHsfdG/eaUsL7MJJPArj1/QtFgshnP1yBl3wS2jri+NTnX4DPJ+GbL76ElZUsREHEgSPDGDpsWRJ2dLRBKSooFUt469V3kbexh4zEIggE/VicW2rZSv96RElEd183Bob7Xe8jCFZFD0HsFEzTRD5baNo1ZH56HguzC7a/dQD/eyqd/JdNmQCxq6EEwB5nJDH6awB+wWmczyfh0aftPXvtCIQCnisdEwSxfTF0o+KDy83LN5uy+rrbEARhrXQ/FAmhp7+7rr5oxpiVBBAFXLtwHSs1iruKooDDxw/huResUnvTNHHp3BXcvzOO5aUVmKb54YrtQxqw5df9ARnPf+JZDNZYSfa333oFE2NTtmOCoSCe/aT7NoCHmX4wgxuXbm5JoLzbECUR7V3tGD40VNN+teonEMRWUioq0HUdDGyTbaqXFPNF3Lxyy86+lAOYT6WTtZVAEQQoAUAAGEmMrgCwvQNLPgmPNZAA8Afkhu28CNcYAMiHkdhyNFVDsVDZMuzcmx+0ZPV1R8KAnr5utHW1I9KgGFo5AaBrOi68e9Ex0BVEAY+cPobDxw8hEAwgELS/bo/dfYDrl2+uWmNZmgec81XRRQbZ78OTz57BwJD9anB2OYsP3r2IzNIyVpazAIerh+t4e6zmlohKLMwu4PK5q1tWpbJTYYxh+PAwOns66tqXrP6InUapWIKmbtZ3aQYu7pNKKp0koS2iZigBQGAkMfrTAP4vOIgCDh0aqkl9uwwTGMCtFa1G7LwI15hwIfBIEK2iWsl5PpuHKInILmfx4N5E0xTIdwKMsdUVf45wNIKDxw54dlxRtPQNPnj7gq344KNPnsITNfRsP4yhGzBMA6bJoRRL8Mk+hMLO1/xv/PFfIbucreuBum+wDyceO1bPdDextJDB1Q+uQlXqF2jc9TCAgcEf8KO7vwvdfbZGQpUPsVoZEo6GIAh0qyJ2FtZ1iiG73PxWqstnr0ApKXZDTHAeSL3xFbpoETVBCQACgLsqAAA48djxhhR6Zb+vJvVqgiB2PvlcwVEY7+71u1jOrICbfPdXBqwGUbG2KOIdccTb4576nvsDMgzDXFWZl+APyBAEAUpJwVsvv1N1v5/8mR/3bA5u+dOv/UXddoiMMTz+7GOId8Q9nZNSUnDj0i0sLy3bld/uCWS/jFAkBL9fRmdvl2NFiBM+2UfOQMSuILeSb3rr0L2b9924lpxPpZONl0ERewqyASTK/H0Ar8AhKXT94o2Gyi1VRYOuGQiEAhBF0dFyiyCInU8ovFH4rBIHjx9c+/fschbFfBGKokIplpBdzu24pIAoiWvJDNkvwzAMMAAHjlkWfoIorJbJe48/4IdhGBBVAf51AZtT8vUvX/w2vvgjX2jKnCqRfvktFOwFrmwJBAOeB/+A9f49+pFTUBUVhXwRk/cnIYoiSiUF+WwegsAgiCJ0TYfaBBuwZsIYgyiJFRMb5ZV5URIRiYbRPzzgfbC+w37HBFEJzjlESYSpNjcBcODofmQWMk6JhkxTJ0HsSij8ItYYSYwuAHBs5Dt66gii8cZFewRRgLyqTE0QxO6Gmxy5bL7uQH5xbglL80vQNA2aqsHQDTCBIRqPQhAELC8tQ1wNysAsJXRd0zcHmMwKHDnnUIpWaeV627FgOIhivrjZMUBgG1oUGGMIhoPQVG1TWb3kkzB0aAiT9ydw+JHDLa16isYjtjZqr3zrVdv9/QE/Ep96rmbBvnr4xh//FVYqeNe7gTGG00+dqqv3vFaUkgpN1So+hN+8cgu5dQmqsnijlRjgYIzB3EatLbH2GA4c2Y+xO+OrbXlhABySJKG9q715J2aAJEkIhYPNOwdBNBmlpK61VDlY9HnK2TfO2W1eSqWTzb8QErsKSgAQGxhJjBpw6B9njOHRj5y2rI0ahAkMfr9MNoEEsQcwTROFXLHliuuX3r8MXdPR1deFQDCAfC6PoQOD0DQNNy/fwumnTtnuX8gXIIoirl+8AcknIRaPremZlIOmlcwKioUSevq7t8zH3I3l6ve+/Zqrh9bjp4/i2Y/Vbq9XC9/4o29agn81IogCnvvkMy2/b3DOUSqUYBgmJJ9YUSuAc77p858cm8Ts5NyaQGI1RFGEaZoQBMG1ujhjrPIxGSAKIoKhAHTdsFb1Y2EMDA+0/Psp+SjwJ3Y+pslRyBXAuQnGhJbdx1RFxaX3LzsN+6NUOvkTrZgPsTugBACxgZHE6GsAPuY0ThAFPP7sGU/OKYoiiQMSxB6imC9C2+O91V5SFlh1E9jdvnoH43cfuD4uExi6e7vwuS9+utFpbuKV77yG8XsTrlfRGGPo6u3EqSdPej6XeqkmcFmNfDaPzGIGsbYYovEoph5Mw++XoaoadFVDKBJCR3cH8tk87ly/u5Y0EBhDe1c79h3Yh9xKDstLKxg8sA8AYBom8rn8uhX97QP1/BO7hbK4qa4bAHjLulkmxyYx/WDGaVg2lU7GWjEfYndACQBiEyOJUQWA49JKV28nhg8PN3w+URIRbkBYkCCInYdpmigVFYBbK9e6rlv/TUAQhKqrxYwBgiBCEAUwxlZbqWpro3r1O6/XZHcnCAKOPHIIz3386ZrO44Y//OqLroX2fLIPic8+7/kcGkUpKVBKO0sLoNlIkmg5QNBTJrFLUBUNqqJsSUuPQwsAABRS6eT2yv4R2xryXyEq8c9hWcnZMj+74MnJ1gth0UMUQewNBEFAKBxEKBKEIAp72g4sGAog1haFJIlrpdrReAS+dW1WZZvAcDSMcDSEYChglfzX4R7w3CefrWm8yU1MjU+jkK9fsK8a3/f3P+W6JH27KvL7A37E2qJr/6xXyveiVW4nIYoCYm1Ryy2Ign9iFyH5xC3T83Bht3mjFfMgdg/NkSAmdjQfjL/97hPDz/0sAMdsYmZxGd19XQ2dzxJJMlHMlyzlalGAIO7dYIAg9iLlFW0mCPD7ZZimueOU/91SXuEXVkUMy0lQzjn8AXktIPbJPvgD/tV/ZPh8kif926IkolgowdAN6Lq7oFrXdASCAfTU4ftuRzgSwtFHDmN2eg6d3R3IruQAm4/dJ/sQa2tchLaZiJIIf8APxgSU/5jK1RwMjDFIPgmi2LqeYq8RJRHBYACBUID0fIhdS/n3aqxWT7VSS0P2+zA/PW83ZPqD8bd/p1XzIXY+eys1TdTCrwL4P5wGPax+XQ+6rmP9M6imantu1YQgCGwIHnyrK9vlVgHTMHdsgLQenyxB9vthGsba31imlcHTI2eOo1Qs4a2X33E13uQm5mYWUCwUEQx5K+gWCgfx/T/0OXDOYZocX/sPf1J17NidcexrgUOBF1gONx9+jxkYSiVLObySKF4QtWsKVKKqMGCVsUDlBMV6ZL8PoiRBU1QYhglRFBGKkLAfsbeQfBJKRWWTK0yzceEk81gr5kHsHmiZlahIKp38dwBmncbpmr5mpeUVmqY3ZBdGEMTuodwqEImFEY1FEAgGamoXKK/aNLpa47R/uXQ/EPRDFK1S/nA0tKE0PNYWRTAUhCgKm4L/rSAQDOCT3/+Cq/eTgeGp5x+HLDcvScEYgyDYv8+BgN92+3alLKgYDAVsFfH9frnu76o/4Ec4arWP+AN+65w2x5J8EvxBPwJBP6Qq1SXlCoVAMACfT0IoEkI0HqHgn9iT5FdtZVsZ/AOuqg0oniNqgpZZiaqk0sleN7aAl89dQVtHHIdOHPLs3KZholgokXUQQRBrMIFB9vtWV1atZKFpGODcEh0zDBO6pq1ZsflXg0XJJ8HQDYiiCA5A1zQYhmH11ft8YAJDIV+EaZhrwnqSTwI3TcirAZlpchTzqxaGzCpdrxQ4yzvQ1lSURJiqfXVFT383ItHwllkcltlp722t+IN++IMbkxymaQIcMEwTxqoCOcBWA3zrdyDLvg2Vc/6ADEkSoesGzNX9ykl1xgBRkiD7ZYir7XblhNSHY6iBnyDWo5TUlgf+BNEsKAFA2KJphuTziTockgDLSysYvzOOoUNDnp3brQ8yQRB7E59PAtYFPZLPCnwqIUpWnz2DFez4sHEF3smJRBDYrrUrdRLXCwQD+PQXXmhJUPgH/3f18n8Ae1Issvw3C6KwQRiyTLVqEnFVVLIWKPAniM2oigqltLUuNU6tPSOJ0Z9PpZNfaeGUiB3M3ruTEjXxB+/8Jk+lk45PEJxzzM8seFq2z02OlUwWxUJp26o/N4Gd3+RMEMSOQVVU2+u2IDB88Ue/AElq/nrBf/rDv3S8h+w7sDP6/wmC2PkoJQX5bGF7WNQ65+b+ZQtmQewSKAFAuMXR/4lzjmsXrnt+Yk3VrJrFvYEGWw1sgiAI73Ba8TVNjnw23/SV4df/7k3LAcAOtvY/BEEQTcUwTGiqvm2qUV0kYf91K+ZB7A6oBYBwyy8C+HWnQcV8sSknLxVKiMQcXQl3AztT4YogiB2JT/YhGA7aXru/9Wd/DcASmXvhsx9F/2CfZ+cvFor4s6/9pauH7GAouO0tAAmC2B1oqgqTb5+izFNPnsQHb52vPkA1/0PrZkPsdKgCgHBFKp38DQArbsZeeOeC5+fn4CgVS1BKKnIreWSXcygWrP82je1zgSYIgthpnH7ypKtxSknBd7/5Ml75zmuenPdP/+Av8OLvfcP1Cpso1tbPThAEUS+CIG6rekxH/RNZaM4KHLEroQQAUQtH4aIVQNcN+yxlHXCTQ1U0KCUFpmmCcw5Ntf67VCyRZSBBEESd1GpJOHb3Af78T/4KF85ervuc3/z6S8jn8jXt09PfXff5CIIgaqFWAc1tgH8kMfprWz0JYmdACQDCNal0chbAv4CLnKhpmhi/M978ScFKOBTzJbJnIQiCqAPZL2+wkHPD8tIKPnjnAv7oqy9iamLG1T6L80vILmeRfvktLM4v1XS+to44hg975zJDEARhh1JSdqLkSO9WT4DYGey8rzax5YwkRmcA9DiNk/0yTj91qgUzsmACgyzLVW3ACIIgiMpkFjI4/87Fuqupuno68Pl/+DkIwubHisziMr759ZcsP/s66BnowcnHT9S1L0EQRD0U8kVw04SxTdpMcys53Lh002nYf5VKJ7/aivkQOxtKABA186XEPxUYhByAoN04xhieeP7xFs3qQ0RR3LV+3QRBEM1iaT6DS+9frlv1mgkMfr8fuqZB8vkQjoTwxLNn8DfffLmu4/X0d+PkE4/UtS9BEEQ9aKoGXdeh68a2qiydfjCNybEp2zGpdJLiOsIV9EUh6mIkMfoEgDSAAGy+Rz393Rg8ONiyeZWR/TICQRLUJwiCqIVivoj302eh61tjfSUIAjp7OnDKpTAhQRCEVyglFaqibltdqbNvnLPdTgkAwi2kAUDURSqdPAfg95zGzU7N4cG9ieZP6KFLnqZqa/9eb9kpQRDEXiMYDuJjn0ugo7vDWXW6CQiiQME/QRAtR1U1aKq2bYN/AOi2F0LdvhMnth2UACDqJpVO/gyA953GzU3NQVXU5k3k/2fvzqPkStO7zn/fe29kRC5KLSVVSeqSqlR7VdfS6nZ3V3e07R7wGDMMGDOYOTBgHOABbINjjIFhMwazDOBjTweNjxljE20bAw1jNmPA2AdsPFHVtXRpLZXWkqq0l9bMjPVu7/xxM1KZUi4RmbHn73NOny4pb8R9UpkRcd/nPu/zGB5427PWMnt3jtm7c0T33clSQkBEZHUvf/pFvunbvsCefXt6cr6H9+zi4Oc+wb4+VIyJyObmN3watcbAXx/efz17HyUApGUqFZGOyGXzIbDizBTHcfjEq6/0MKKlprdtWfhvvxEAlrH0g80CoyiiUWuAMaTGUqTa7IwtIjJq7ty6y7G3jxN3qRnWsy89w559u7vy3CIiq7HWUilXu/b+1il+w+fdd06sVKFggZliqbC9x2HJkFICQDoml83fAnasdsy2h7bxxLMHehTRUo5jiOcbuhhjSI15GMfBYLDWEgbBQrdXY8ySygLXc0mlPIxjCINoSX8Bv+EThhGO4+C6TtsztUVEhsH50xf48NzFjpbIpsZSZL/lcx17PhGRdpVnywvXh4PqndcPrXWP/2KxVNjfo3BkyCkBIB2Vy+bvAltXO8ZxHT7x2f5VA0BSkWCMwTiGOIowxiwZ9WIMMJ8YeIABg8FLeVhrcV2HMAixNkkcuJ6DtUmp1vhEBtdbsTBCRGToxLHl5JGTfHT1RtuPdRyHfQceZfe+3dRrdbY/tK0LEYqItMZaS2WuOtDl/3Mzc5x59+xah50slgoamyItUX2zdNqvAd9CkgRYNsEURzFH3jzKE88cYMui0vxeGp/MYGNLtVIDmgv+e5J1v8VxHKy1SxMBFix2odFgGLBwXBzHRHG0kKWtlKsApFIeURSTHk+Tmk8cmPtPKiIyBBzH8MLB53n6409x6PUjVCvVlh43uWWST3/jpxb+PD6R6VaIIiJrSpr+waBvn79z804rh32t23HI6NAKRDoul83/Z+BbWeP3yxjDvgOPsnP3zt4Edt+5Wylj9eZ7AIRB2JHzeimPicnxjjyXiMigeO/IKe7cvLOQMG02q3Jdhy1bt/DY04+xbceqxWEiIj3TqDcWekINcON/AE4ceo96rb7aIX6xVNDsa2mZKgCkG8qtHGSt5cP3L/YlAdDqHtYwCDt6p36lErM4iomtxdN2AREZQs+/8my/QxARaYnf8PEHfOTfYotHW69grhdxyOjQGEDpuGKp8PuB00BLG6reP3W+uwFtUCc/IBxj5vsFWMIgxG/4WGtxXGfJXTMRERER6aw4jvEbAXbAm/4t1kJ/Al08SluUAJCuKJYKzwHbgHdYIxFw99Zdjr51jNr8fvxBttFqgDCMqFZqzM2UqVZq1GsNAj9ceO5owMfQiIiIiAyrRt0fmjv/kDSUbiHe4fmGZCAoASBdUywV5oB/AVxa69jCxxjfAAAgAElEQVQwCHnvyEkOv3FkoN+YuxFbvVanUq7SqDUIguEpSRMREREZFnEc4zhmqDqgGaelYNfcIyCymBIA0lXFUuHHgHdbPT6OYg6/cYTrl693MarBY2OLMc1pAv2ORkRERGS0NEdAO87wLH8a9UYrh317t+OQ0TJEOTAZZrls/ktAvp3HpMZSvPQNL3YposGTSnmMa0KAiIiISEfF81ssK+XqUFVaHv/6u/gNf7VD4mKpoA7S0pbhSYHJUCuWCv8H8H47jwn8gMNfO8LMndkuRTVYgiBsNdMrIiIiIi1qNBpDt/gP/IAgWLO6/2d6EYuMFlUASE/lsvkrwG6ShiUtJaCMMbxw8HnSmc0x4tQYw/hEBi+lKZ0iIiIiG1Wt1LBxPFTNlo+9fXytEYC3iqVC72dpy9BTBYD0VLFU2FssFRzgaVrsWmqt5fzpC61kQUeCtZZatd7vMERERERGRjxEo//KcxXCIFz1GIvd26NwZMQoASB9USwV3meN8YCLVctVTrxzgnPvvc+po6e4ee1mF6PrP2stfmNzJDxEREREusFaSxRFTEyOD1Xd8/lT59c8xmD+ZQ9CkRGkphHSNwf3vwrwRVp8S7bW0qg3CPyAmTuz3Lx+i+ltW0ilUt0Ms6eMMRiT/HPEccxYeqzPEYmIiIgMp1q1jl/3SY15BENyYyUKI658eHWtw2yxVHi+F/HI6FEFgPRNsVT4UeBTwLo63wV+wMkjp/jw3EUqc5XOBtcnnueSGkthjCGOY+raCiAiIiLStvJsUkZvraU8WxmaBoCXLlxq5bBz3Y5DRtcQFcPIqMplf8ADcwPYtpHnMcaQGc+w97G9bN0+3aHoes9xHcbHM9SqdSYmx3Fc5elEREREVhMGIXEcYxyHVMpj9u5cv0Nal0NfO4xdvV+BRv/JhqjNuPRdsfQPQmB7Lpv/F8DvBtIk1SltJaiS5nk1zr13Dsd12LtvDw/vfbgLEXdXHMW4nsvU9GS/QxEREREZClEYEcwnAWr9DmYD1lj8A/wvvYhDRpcqAGQg5bL5fcB/BF7c0BMZ8DyPHbt28OjjH+tIbL2QzqRJZ7T/X0RERGQtcWypVZJlfxRFfY5m/Y68cXSt+HX3XzZMCQAZaLlsPqCDlSrGGMYnxnnulWc79ZRdkRlPqwGgiIiIyCqiMML1XGxsqVZruK5D4IdDs99/sZNHTlGtVNc6LCyWCqPT/Vr6QlsAZNC9BJygQ8kqay3VSpVDrx9m/5P7qJar3L5xB8cxjKXH2LJtmr379wDJXnyDIY4jev05osW/iIiIyMqiKKJRb4AxOI7BcZyhHaEc+EEri3+AO92ORUafKgBk4P3Op/4Mux9x/hTwl4F9vTjn+ESGlz/zMgBBEECPEwDT27b09oQiIiIiQ8Jv+DQafiv75Qfe7J1Zzp18v5WqhSrwVLFUWHNGoMhqlACQoZHL5rcCbwEHWFq9svgds7O/0wYMZmEsX5PjOmCTO/UHnn2cR+abDd65dZcTh97DAHsf/xg7dm5f12m9lMfE5DgA1XINL+WqKkBEREQ2vWqlRhRGQ1nmv5xz751j5s7saodY4C7wI8VS4cu9iUpGmRIAMnRy2fwkUCJJBEwALhCTTA6AHv9eZyYyvPrFz1CeLXP8nRPUq/WFKB7evYuH9z687sV7OjNGo+7jOIbUWIp0Jt3ByEVERESGQxhGNGoN4jgemcX/sbePE/hrblu4BPzXYqnwR3sQkmwCSgDIUMtl858HfgrYA9wCngB6eqvcmHsvo+U+kIwxuJ7LowcebbsiwBiDtRbHcTCOwfM8TQcQERGRTcVv+DTq/sJ1lpdKCkHDIOxnWBty9M2jhGFLEwvqxVJhvNvxyOahJoAy1IqlwmvAK80/57L53w78Gj1Mbq2VhbbWEgYhH135qO0EwOLnNiQNb6y1S5IOIiIiIqPM94OFayJjDGNjKeL566thdOXDK60u/gGOdDMW2Xw0R1JGyuGLb5w/uP/VrwPfSlIJ0FwpnweOAnVg5/zfWXqYKIijmO07t+F568u7WWuxscVLeTiOs/YDRERERIaYtRa/4RNHSycyhVFE6A/n4h/gzImzrR56o1gqDPbsahk6uo0om04um/8hkv4BHwF/FejJPFXHcXjsqf1sX0djwPHJcQI/IAojJqbGcV3l7kRERGR0BX5AFEULVY9hGBG1ftd8YJ0/fYE7N1ua5tcolgqZbscjm48SALKp5bL5J4FD3Gsm2NQAfpQkQZAmea1s6PXipTyee/nZdTUEbPYRGJ/IqPxfRERERpbf8PEbwcL0Jc9zcVyXMAiXTGQaRkffOtbqtgULfGOxVCh1OSTZhLSSEJmXy+YzJAv+YrFUOHff134X8DPAFpJkAbT5+kmPp/n4wRc2FGNqLJXsfUuntA1ARERERkYUxdRrdaIoWjrgeUScOnaaylyl1cO/ViwVPtfNeGTzUgJAZJ1y2fyjwDaS5ixrrsYff/pxduxqv/x/Oa7n4roumXGNBRQREZHhV5mrJov/EfXOa4daPbRcLBW2dDMW2dw0BUBknYqlwiXgUi6bX3XxnxpLsXf/no4t/ptVAMNeBiciIiLSNKrXNXEUc+TNoy0fDnxHF8MRUQJApJuefO4Jtu3cho07V8sWBiFT05NUyzVq1TrjE+oPIyIiIsMjjmPqtQZxHJNKeaQz6TXHKg+jmdsznDv5fquHW+CLxVLht7oYkogSACIbkcvmb6729e27tnd08Q/JSJzKXAVjDJmMtgCIiIjIcIjCiDiOadT9hTv+jcinUff7HFnnXfnwCtcuXW/18Aj4s1r8Sy8oASCyTrls/gSwal3/h2c/5NEDj3b83HFsAUtsLUSxxgKKiIjIQLLWgoXYWur1BtbakS33b/IbfjuL/3eKpcKnuhmPyGJKAIisQy6b/wLwFGs0/5uanupqHLVKDWstk1smNBVARERE+s+SNPMz4DcCwiDEGJP0L7JxxysjB9GJQ++1emgM/LYuhiLyACUARNZnD2u8fjLjGbY9tK2rQTQz6NVyjanpya6eS0RERGQlYRASBCFRFC1a5FusBWNMMntstG/8U56tcObdM+30M5grlgoz3YxJ5H5KAIisz5usMkbTGMMLB58HYHwiQ61a72owyX66Bmn1BBAREZEeq1ZqRGG04sI3jmOMHf3p42dOtLz4j4Ea8L92NyKRB6lmWGR9fnW1Lxpz70Ou24v/plFsoCMiIiKDLY5jwiBcc+FrrR3JTv9NJ4+eanV7wy3gR4GPFUuFVa8nRbpBFQAibcpl899Msv9/RZNbJroagzFm2Q/R2btzZCYyjI2lunp+EREREYBGrdHvEPpubmaOarnayqFhsVTY2e14RFajBIBI+76LNapnnnjuyQf+znXdjnW+XS2DXq/WiaOIzHhmw+cRERERwUIQhhjA9wM8z2UsPQY0JxNtbmdOnG310BPdjEOkFUoAiLTvV4Dccl8wxrBj1w5c98H8gOs6+EHQ7dgACPwQ1w1IqRJARERENqBaqRFHcVLCTzLSLwxC6vN3/hdve9xsqpUap46egtZyIJViqfBKl0MSWZMSACLtOwxELPP6sVj27N+z7IN8vzeLf0gqBOq1OpEqAURERGSdapUaYRD2O4yBdPStY+382/yeYqnwy92MR6RVagIo0r7/zAqvHcc4xGHU43CWZy1EAxKLiIiIDL5atb5wZx/AcZ017/CPcmO/lVw8f6mdxf9FLf5lkKgCQKQNuWx+kqQB4LKfhnv37yEzMTh33DfhZ7KIiIisQ71WJwxCJqbuNTKO5kv/5Z4Th96jXmt5wpMtlgr7uxmPSLtUASDSnk+zwuIfA16qvzk113WX/Lk5mkdERERkJZVyFb8RYK2lWq4SRRFzM2VdQyxSmavwzmuHWl38nwaeL5YKWmvJwFEFgEh7fnjFr1iYuTPLjl07ehjOUlH0YMl/tVLDcRwmt0xs6kY9IiIi8iC/4RNH9yYUWWupVeq687/IqWOnqcxV2nnIFVuZOdmteEQ2Qlkpkfa8utoXa5WWZsAu0YtFeRzHVCs19QQQERGRB9y/2O/EyOJRcfr4mXYX/zFw9CuHv9KdgEQ2SBUAIu0ZX/WrbS7mjWNaHR2zcXZzj+oRERGRpeI4Ziw9RhCEuklwn9PHz1Cr1NpNhvjAgWKpcKVLYYlsmBIAIi367s/n3bWOaXeBbWPbbs5g3eI4ptHwGR+gJoUiIiLSJxYcJykG1uJ/qSNvHF12W+UaqsVSYbIb8Yh0krYAiLToK68VImDVzi/r2S/Xqy121lp9wIuIiAgAQRAk/+8HfY5kcMRRzKHXD69n8R8Bj3QhJJGOUwWASItyn/8zDjC22jH3d+EfNNrTJyIiIpDcgKhWaur0P+/Y28fXmwypA99cLBXKHQ5JpCuUABBplXG2kjR2WXGV/7HH9vYunnWamy0zOTmB46oASEREZDMqz1ZwXWfTL/7r1Tpn3ztHEATYuO2STAscKZYKB7sQmkjXqCOYSBty2fxh4GVWeO08+dwTbN2xtbdBrZPjOriuq54AIiIim0i91sBv+P0Oo6/u3LzDxfcvEq5/a+Rp4IeLpcK/7GBYIj2hBIBIm3LZfAWYWO5r2x/axoFnD/Q4ovVzHMPU9BTVcg3HMWSUDBARERlpczPldfUsGgVn3j1DtVIjjuL1/htY4EeKpcLf7HBoIj2jLQAibchl8z/KKqMAK+Vqx89pjMFxnPU0pFnlSQELcWwpz1WIoxhjDKkoxtXWABERkZG1WRf/ly9cpjxb2ej3/6+1+JdhpwSASHu+j1UqZ3y/8yV1Fsv4ZAZrLfVqozOJgPnPPmPMQuPC5L8dojAiDEPSmfTGzyMiIiJ9VylXN3LXe+hcu3SNa5euAxtqgNz8x5q/bcLPF0uF795wcCJ9pgSASHuuAg+t+FWbfOjsfnR3585ok2Y909u24HqdrQSw1t674z9/UWCMIQhC4ihmfHLFYgcREREZArVqbaTGAFcrVerVBvVanWq5Qq1aJwojjGN45TMvc/bEWWZn5u4t39fHAv8n8CLweeAPFkuFtzsQvkjfKQEg0p7/SPJhsKKrFzucAJhXmavgep1/yUZRkhkPw4jybJl4vgtuHMXYco2JKSUBREREhlUUDs8I4FqlxuUPLtOo+6QzaSanJwnmGxbWKnWqlerKVQwxHHnjyMJ1zQZY4OeKpcKPbfSJRAaREgAibbCWHzaGP88q2wC6VV4XRTFR1PktBmEQLsR8f+hhGFKt1BgbS+F6Lsaob6iIiMgwCPyAeq0xVGX/Z987t3Bd0mg0qJQrOI5DHMUtVUBuYPFvgV8Cvg34oFgq5Nb7RCKDTlfzIm3KZfO3ge0rHmDgk58brZGwxhiMAdfzNDZQRERkCAxbt/8ojDj61rElMTdvPHT5+7DAW8VS4bPdPInIoFC7b5H2/R0gXPGrNuk0O0qstcTWEgYh5dkKYbDyty8iIiL9VSmvUio/oC6ev/RAzNbabn4fMXAd+Gkt/mUzUQWAyDrksvlvAN5a7Zit26d58vknexRRbxljmJgaX5ggICIiIoOhVq0T+EG/w2jLpfOX+OjqjW6fxgKXga8Cvw4cK5YKo3XHRqQF6gEgsj4nST5IVkyizd6d4+rFa+zZ1/mGgP1mraVSrmIwpDNpxtKpfockIiKyqUVRTL1a60QTvJ7LdH974Y1iqfBwt08iMgy0BUBkHYqlQhn4YLVjrLV8dOWjHkXUO6mUl9z5t8n3WK/VmZuZo1qu0ag3qFXrhCM0bkhERGTQNeo+tcpwLv4Bbl6/1amnskAV+LvAbwF/D/jtWvyL3KMtACIbkMvmI9ZIpE1NT/HMi0/3KKLum962hTAIqVXry+7LMwaMcXA9F89zSY2pOkBERKSbatU6URgRx91LAKTH08RR3JXtBYe/dnhhDHEL7j+wuXfgTeD7gevFUqHRqdhERo22AIhszAng46ySTKtVa72LpgfKsxUsKzflSf7akhpLEQYhnrVLxgf6jQDf93EcBy/l4RiDl9JbkYiIyHqNT2SIwohKudq1c9g47so44PJc5YEV/TIqwE3gcLFU+L0dD0JkE9FVt8jGfC/wz4B9Kx0QhRG3b9xmx64dvYuqi1q5u2CtpVapYa3FbySL/cx4mlqtjp3P8MdRTBRGGGPwwgjPc3FcZ37koIqTRERE2mHnE+7d6prvN7rTWPDsibML1wYrCIulwlRXTi6yCakHgMgGFEuF/w8YW+u4Ozfv9CCawbL4AiSOY6qV2gMf8NZa4jgpJ6xWa1TmqjRqjYXEQbcuNkREREZBHMdUylXmZsrJ5+yQjf6rlKvEa/ct+OVexCKyWSgBILJx38uD+9GWqNcaXL14tUfhDB9r7UJTweYeQM/zCMNw6EYZiYiIdNJKlXeVuQrl2QpRGA3dwr/p8oU1p/BFxVLh9/UiFpHNQgkAkQ0qlgr/Bvjvqx3TqDe4evEalblKj6IaXlGUbAtwXAfXdYb2okZERGSj6rUGtUqdwA+oV+uU5yrMzZSZvTs3tB3/F6vMldc65E/0Ig6RzUQbbUU6JJfN/2Hg51njdbVz9072P7FiywABPM8lPZ6mUb/XP2CxOLY4jt6+RERkdDXqDXw/wDFmJBb79zt74hyzd2dXOyQulgpur+IR2SxUASDSIcVS4Z8Cf541tgPcvHaT9w6f7E1QQyoMI6rlWjLSKIqozN3ralyt1KhVquoPICIiQ29xkdv9FW9BEIKlnfF4Q6U8u+bd/3/TizhENhslAEQ6qFgq/DjwTWsd16g3uHbpWg8iGl7WJqMGwzAiiiJm784xN1MmDEKiKKbRaHR13rGIiEi3hEGYlPdXa1TLNcqz90r7gaT/jbU4I7oV7u7tu618hn+pF7GIbDZKAIh0XnatAyyWqxevceujW72IZ2Qsvgiyse3qvGMREZFuiMKIRr1B4AfEUYxxzJLF8NzMHLVqnTi2RGHUx0i75/yp82sdYucnLYlIhykBINJ577LGNgAbJ3e3r1263qOQRpONLWU1VhQRkQERhdHC9Joourd4j+P4vjveBksyCjeKoiXdg0bwhv8SZ94928r3+BM9CEVkU1ICQKTDiqXCfwBKrRzbqDc4+uaxJRcJ0p44iqnXGv0OQ0REhkhzoe77AUEQLltmf//frfRZXa81aNQb1Co1atU69VqD8myFWqVOvVonnD9XZa7C7N3m3f144VZBHMVr3DYYLXMzc60c9oVuxyGyWamNtkiX5LL548DHWz3+0QOP8vCeXV2MaHQZY/BSHqmUh5fy+h2OiIj0UBzHGGOwsSUIQqIwnL/DbLEWHMfgOA6xtbiuQxgkX1+8wDfGMDU9ueR5G/XGisea+Uk0xpglZfrLJRK2bJ2iXq0nTf02uTPvnm0lARAC/4O2AIh0hxIAIl2Uy+bvAltbPX7Pvj3s2be7ixGNLscxpMZSpDPptQ8WEZGh1mwI6zhmYdEdRfH8gv3BRbgxScm9wazYVM9xHaa23EsCzM2WsS124Ddm5dL9zPxY21Fs5tcOay2HXj+85mHFUkEVyiJdpBeYSBcVS4VtwC8Dqw66bbp68WpSCijtMfN3YaKYSrlKo97Qv6OIyAiKwoh6rU6j7hMGAVEUE4URfiMg8IMVF9nWWrDL36FviqOY2btzC1NnWl38w+oV/PVaY9Mv/gEOf+1IK4f9s27HIbLZuf0OQGTUHb74xj8/uP/VCPgfWzk+CEK27Wi5aEDmTW6ZWLjDYkxS3OR6eosTERkVjbqP3wiIwojYJvvmHcchDKOWFtjNzwbpvVPHTuM3/LUOmymWCp/pRTwim5kqAER6oFgq/Bhwt5VjNRpwfcqzFaxNpivEccxYemxTNVUSERlVYRBSq9bwfZ8oipbczV/trv/9dBe+P+Zm5qhW1hzba4FXexCOyKanBIBIjxRLhe1AvZVjj7x5tJVMuawgnr/Iq1SqVMtrXnSIiMiAsrHF95NS/3ZK8mVwXL14rZWfnS2WCid7EY/IZqcEgEgPFUuFcWDN9rdRGHH86+9y6thprnx4tQeRrd8gllTa2DI3UyYKI8Iwolqp9TskERFZB+MYJibH+x2GrEMYhBx6/TDl2XIrhz/a7XhEJKEEgEiPFUuFaWDNNrgAlbkK1y5d473Dg5sUH9SSyiUjm+CBMU4iIjK4wkUj86y1auw6hI69fbzVz907xVJhsO92iIwQJQBE+qBYKhwEWkqJA9SqNa5f+aiLEY02L+VhzGBWK4iIyD3WWipzVWrVOtVylXq1ztx9d5CNMRpkPeDOnjjbyuLfApeBH+x+RCLS5PU7AJFNbB9wg3uvQ8sqlzSXL1zm6odXee7lZ8lMZHoR38io1xo0Gj6Z8QyeJgOIiAysWrVOFEUARFFMGEUPNHRVNddgO3H4PerVNVsehcDBYqlwvAchicgiyp+K9Fkum/8S8P20kZB79qVnmNwy2b2gesQY0/MLueltW3p6PhERWZvf8An8cGHxL8Pp6FvHlmzfWIEFPl0sFb7eg5BE5D66FSbSZ4cvvvGfD+5/dQdtjL+59dEtbly7ySMfe6SLkXWeMYZUyiOOY4wxOI7T8wRAo+4ThhFjY6menldERJZXrzXwGwFxrH3+w+7yB1daOaxcLBV+oNuxiMjylAAQGQCHL77xqwf3v/otJNsCWqrMieOYm9dvUa/V2bZja3cD7KDmBV5zP34/SjltbImimNR8EiAKIxxHLVFERHrJb/jUa/VW7hjLALv8wRWuXbzKB+c+bPUh//DwxTf+SzdjEpGVaQuAyIDJZfMRbTbodD2XVz7zcpciGk2O4zA1PUkcx9SqdSanJvodkojIphBHMY16gzCMtJ9/yLVY8r9YWCwVVIIn0ke65SUyeP43Hmh5tLoojDj29nHNu29DHMeEYUij7mNjXYCKiHRTHMdUylXmZstUylWCINTifwREYVs9G0Lg27sUioi0SFsARAbM4YtvHD+4/1ULfJE2qnRsbLl5/SbXLl0niiKmt013LcZREfghcRRjrcX3A9LpMQDi2GpkoIhIB/mNgMAP2kxvy6C6cOYC589caCeJY4G/WywV/p8uhiUiLdAVrsgAy2XzbwJl4AtAWyVz4xPjPP+J57oS16hKjaUWLmYmJseJwoh6vYG1Ftd1SWfG1CtARGQN1iZJ1CAIiaOIdCZNo+7TqDf6HZps0LuHTuDX/XarNyzw88VS4bu7E5WItEMJAJEhkMvm/zjwj0les5YWX7uO4/DIxx5mz7493QxvpBjH4DoOmYkM9VqDaH6PqjEGz3NxPZex+UoBERFZKgxDQj/EkpT9x1GM67nEUawu/0Mo8ANm784mDf7WV71xNvbDZ37urZ9U7YfIgFACQGRI5LL5LwHPAWngm2nj9WuM4bGn9rNj145uhTdyjDF4KQ9r7ZIGR8YYHNdhYnJc2wRERO5TnquAtVjbnykv0jlH3jza7h7/+90qlgo7OxWPiHSGrl5FhlAum38b+FS7j9v/xD527tZncatc1yU15lGvPVi2miQIXMAwPpHpfXAiIgNobqashf8IOPT64fX+HGuAB7xRLBW+sbNRiUgneP0OQETW5SvAQZIkXsuJvA/fv0gURTz08EN4qf69/Ou1Bo5jBr6UPooiotrydz+stQRBiFEeVUSEKIqplCtq8jeETh8/Q6Pe4OOffAHHcTh38v31Lv4j5icZFUuFf9vZKEWkU3TlKjKkctn8bwKfo83mgMYYnnjuCbZun+b2jdu4nsfW7b2ZGHDn5h1q1Rq1ap3AD9i6fSt79u3uybm7aSw9RmY8DSRJA9fVgBURGU21ah3HcUhnkgSujS3VSpUoGrz9/VEUcfnCZbyUx979e/sdzsCZvTvLxfcvLTRnbG5rW8fi35Lc+f++Yqnwc52MUUQ6TwkAkSGWy+b3A18FPgm0fDt9cmqC7bu2c+n85eQvTNIw8KFdO9j3xL6Ox3n5gytcv3w9OdWiffOu55LOpHn6408NfXf9LVunsNZSLVcBw+SWiYXvNYpiXHe4vz8R2TziKCYIAjzPw/XmE5oWqpUaUZRURY1PZvA8j7nZMjYezNv+F05f4M6tuwuNXDHgeR7pzBjPvPhMv8Prq+Nffxe/4XfiqXzge4qlwi904slEpPuUABAZAbls/kXgLwB/mA68rnc+spOJqXECP1iYIHD14jXCICQ15uGlUkxOTVApV3Achx07d1Cv1zl97AwA2x7axsTkOHdvzzB7d3bF8zQXyOlMmhcOPr/RsPvK81wy4xmqlRrGJAkASO5A1So1MIaJyXEcx1GVgIgMnDiOadT9haZv1lowSS+UJX+3yMTUOH4jWNIodVC8+86JNccOep7Hy595qUcRDY5DXzvciaSNBU4WS4UXOhCSiPSQEgAiIyaXzVeB8U4+p+M4D4xvclyHuEMln8bA1h3beOLZAx15vn6Y3raFMAipVmtgk4TAxNQEjbpP4AcLF9PY5oxscD2PicmO/qhERNalUq4SRxGj0L+v3QZ2rusyuWWSp154sotR9c7Vi1eZuztHbC3T26Z56OEdeJ7H8a8f78RWjQqwp1gqzHUgVBHpAyUAREZQLpv/aeB7GKLXuOu5vPKZl/sdxrp5nkt437ikyakJ/IZPMH93zDjmgbsuqZRHOpMmCAIg6Seg8YKymQR+gAXGxtpqZyIblLxfWTzPo1qpEQYhxpiR6OD/zmuH1v1YYwyu6zK9fZrHn36sg1F13wdnP+Tu7bsbHd13v4ikwvBngIeKpcL5Tj65iPSerjJFRlQum//jwF8HpoEpwCEp2Wte3Q3cpvRPfv5gv0PoqE5cTDuOw9T05KrHLN5SEIUR1tq+TnnotSiKsLHFkiRUAHw/wPPcoe8tMeoa9UaSILNJOXlzi0y91kiSZfNXKY4xTExN9DfYERL4Af58ZZLjOANZwr8eN67d5OL7Fzv3hIZk0ouBickJ9rPGeysAACAASURBVB14dGB+D+Mo5r2jJ4nCaOF9v8Ms8EeKpcIvdvqJRaS/lAAQ2SRy2fx3Al8CHgFuADsZsFGgo5YA6BTP85iYGicMI2wcE4YRcRTjpbyF7QXGGJz5RoOOY8iMZ5Z9Lt8Plr3T2mj4xFFMZjy9pAKhVq2DtbieuzC2MY5iYmuJowjHcXBdF+N08OPEzic1vNX7JDQblS2UtFpwXJP8O1mLIfk38TwX13XXfD7prjiK8f2AdOZelUt5tkw8XxVjjMFLuQT+8otR4xi2TE/1LN5h0dye1UyeYFn2d71arhKGEcYYjIHY2pEa2Ver1jl55GRXKxiMY9j/xH4eengHd2/f5c7Nu8zencXGlvHJcVKpFF7KYyydYvejy0+4sdYyc3uGWrWG63mMT2RIjaWWfc8+efQUjXqSDBvLjLH9oe3c+ujWvW1l3dEAbmPtY8XX/kHQrZOISP8oASCyyeSy+Z8AHgX+O/DlPoezRGY8zQsH1U/ofl7KI47j5C73oou++ysMmosqM58AaNTqK+73bCYMjDELd9Cbfz81PUngBzTq/pLnX3w33WKXPMYYg3EM3vxkh8X8hr8wCcEYkzzPfHOxpjAM8bwkH1Wt1IijmHRmjNSiZEWtWsNxXOI4JgrDhb3KzQRI899j6b8JQBJbyvMYy6TRDovei6OYWrW2sNj3Uh5RGD3QW2QtxhimtkwuSTiFYYRf9xeSPY7rzCeDhq/6IwzC5PVok2qW+xfy1lr8hr/Qnd9v+PiNZI3WfJ9wHEM6naZSqXasT8swOHXsNJW5Sk/PuVaVlzGG6e3TbNuxlZ2P7OTQ1w6v+DMxjlnoEbPS1233kjYx8NliqfB2V55dRAaKLoNENrFcNn+SpBJgB8n7QQSEgEufqgOGvRfAoNjQ9oP5ZoXr4ThOMu1g0eJrbqa8EEtzQkIcxdRrjYVFWxxbPM+d34+czBR3HGdhmgLA7Mzchi9+k/29Dl7KIzWWUr+FHqjXGl27Y9lc7MdxjDEm2QJiDDaO8cZSC1tChkXSiG/+jr7rMLmo3LxR95fMa5/cMoFf9/H9YOHvFl5ny/QbGVau5665p/3Mu2eYmyn3KKKREJF8zteBMvCni6XCV/sbkoj0iq58RDa57/7snzTGy/w3IAW8XSwV8gC5bP414NX5w2KS94uVbqk1rzSXe09p9h2ISJIKa77vGGPY/ehu9uxbvoRSOqebTb9SYyniKF6YG75yEOCYpNdBZa6aVDssShhs2ZqUfc/e7UzT6WYSwJIkLO7f9iAb17wrbW2M3+hqufKqmrPfHcfBkPxOplZpNuj7Aa7jrLxdxEIUR0kDPQuu5+DXA6xNEhBjmTGiMPmdT2fGiMKIMLhX6eB67qq/b81mfE2u67TctX2UFv3tuHj+Ejeu3mj18NU+q0ZV8zM4JPmc94FPAS8B54ulwht9jE1E+mAzvQGKyAbksvnfRtJQ8F+R3DlY/P7RvMDwSZIEHhAAZ4AvFUuFn51/jn8B/AFafO+ZmBznuVee69S3IMsYlK7fxhhSYx5YFu5oLv5aN2Jc2DJhDGPp1EKPA9mYaqW24tz4QbH4Z++l3IX915VyFRvbhXLsVDqVNMnzg3tTPkyypaHZLb6ZsHIcB8cxC8eNpVMPJD+Mgcktkwvbaeq1+sK5/Yb/wLab1r8fRmJ8X7tu37jDhTMXWj28YuNoi3HcHwV+L/ACA9gMt8Ms8Osk2/7+PvBcsVT4i/0NSUT6TQkAEWlbLpv/JuA28IPAJPAa8CFwuFgqXFjjsc0GhC1xHIdnX36G8Ynx9QcssoZWpi3Iyqy1BPOJm/UuYvvJS3lMTI4v2a7iuA6OMURRvOY+78UVK83/9jx32ccaYxbK2puJA+OYTo9u2xQOvX641d+1Zfe457L58ySL42YiwDAa18ZngD9fLBX+Xb8DEZHBMwpvciIyZHLZ/EXgY7T6HmRg34F97Nrdct5ApD0Gprdu6XcUQykKIxr1xpoL5c0kM54miuKFpMhqvJS37Bi+QanOGVTH3z7+QLXQCizwg8VSobDWgbls/gng3wPN0rPm+Ny1KgXiVY7p9rYDS9K5v1nC9FqxVPjGLp1LREaAEgAi0je5bL7ZW2BNxhgOPHuAbTu2djkq2cwcJ2kQiE3KwO+faCD3xHFMGIQYk5S9h0GwKcvQl+O4zqbqwN9rx7/+Ln7Db/Xwd4qlwqfaPUcum//LwMPArwHPA98GPA0cnv/zUySfXxdJthS8SbI9bjGfpFruCjAHfHMbIVjgMg8myy1QA34S+HKxVLiYy+b3An8XOFMsFf5mG+cQkU1ICQAR6ZtcNv8/A7/c6vHN0XVPPf8kk1tUri3d0RxT2Gyols6MqT/AIs2mdI1agyiK5meYp4nCiGqlprvW0lVtLv4vFkuF/d2I47uyP2Aca7yvvFYIAHLZ/M8C3wlMkCz8XwO+A/jWYqnwS7ls/ncAXwXGuTdr5QZJJ/4fBP4c0Lxzf61YKuzNZfMPAb8EvExSZfAfQqLcL5T+oV5kIrJuSgCISN/lsvnrwDbulTCuKmnaNsYLB59X93bpCfUIuLe33zgGz3WpVetYaxlLj+GlPFzX6dikBmvtwmv7xrUbbN22lbFM/5MwjuMsdPSX3rtw+gK3b95p9fAbxVLh4W7G064vfvGL/MZv/MaSv/uDn83zz99Yc3eCiEjH6MpZRAZGO1sCIEkEPPfKs2oQuEnduHqDO7fuEkURcRQzMTXOgWcOdO18i0cSbjZxFFOvN4ijiDhe3NXeLFmsb/Tu/9WLV7l++SMAduzaAcDd23dxHIenXnhyoWO+bD6XP7jMrY9uL9sv4T4WqADfVCwVDnU/MhGR4TLq409EZLiU2znYWst7h0+qe/YmdP7Uea5evEZlrkKtUqNRb3Dn5l2OvnVsQ8/bHM+2HGvtine4R73s3XEdjDFLFv9w7/u21m743+Dm9VtcvXiNOI6J45ib129y8/pNwiDEb/gLiQHZfE4dO93q4h/gN0jG3WnxLyKyjPublYiI9M3B/a/+BvDHaLM66aMrH1GeK/PQ/B1DGW3vHTnJ3Ex52VLsOI65dvk66Ux6XZUhrSxiG3Uf3w9o1Br4jQC/4RP4IVEU47ruSG5LieOYerXe1XOcPHpq1a/Xq3XqtTrbH9rW1ThksJx59yzl2eVf78uIgC8US4UrXQ5LRGRoKQEgIgPj8MU3Lh3c/+od4Fto8/0pCiNuXrtJvdZgqyYFjKzDXzuy9mg1m5SN79m3p3uB3JcnsNYSRzFhECSJgPnZ7sOsXq3jN3zq9QZ+veWma+ty/OvvEkVrV/LUq3WuX/6Inbt3rVqtIaPh1vVbfHT1RquHW+AvFUuFX+1iSCIiQ2+4r05EZGTlsvl/TTJaqfk+1dYsZc9zeezpx9m6fbob4UmPxVHMu4dOtDRXvWlqeopnXny6i1Etz/VcUvOz3Y3jMJZO4brDk28P/IB6vbEwBaEX3nmttWrtZnWF4xhe+vRLSgKMsCsfXuXW9VsEQUuv+Rj49mKp8B+6HJaIyNAbnisSEdlUDl9846sH97/68ySTAVLzfz1OcqG35lV/HFvu3LzD3dszpDNjmuc+5I68ebTtXg9+w+9uFcAyvJTH5NREkgQYSxH4AelFIwQb9Qaweq+BjVrclG/xeY0xS84bxzG1So0gCEmNJS+x5ii/+yscuu2jKzda7iHQ7EWQ9ASwbNm6pbvBSU/5fsDRN4+1U/Z/E/jnxVLhx7scmojISFAFgIgMhVw2/+vAF0lmJk/Q5vtXZjzDCwef70Jk0k1+w+fEofc2NHpt96OPsHf/3g5GtZRxDBMT4wuN8tbSXHhHUYwxBuMYXNdlbCyF63U+Lx9FEX4jwHEMnucBSZVCebay0LwvNZYiCqO+jLibuTPDuZPvrzvpkBpL8dI3vNjZoKQvThx6j3qtrV4TFeAXiqXC93YpJBGRkeP1OwARkRZ9H/AWMAlU5/+/ZY16g7mZOd0tHCLvn3yfu7dnNvw81y5dZ2xsjJ27d3YgqmVY5kfkxRjHkM6kSaWSj1cbWzDJ/ztucvc9jmKaN7uttdgo6R8A4MYxnucu3KmPoohquQZYprZMtdRXII7jhcW863kYkpL5MAgJw4gojB6YZx8EQU/v+tdrdc6fukCtWlvr0BpJ5c+KAj/g0OuHefL5J5neptf3MAqCkONvH293ksTrxVLh892KSURkVKkCQESGSi6b/z6SLQEZ4G/RRiJzets009u2cOPaTRzXYe++PWoYOMCOvHG0pcZwrej1XWLHcUhnxqjd1zk/nR4DY7BxjL9MP4NmBYCN7bJ341NjHp7nUa81FhZLzf4C45MZoiimXqtjSNbzzYV+L/fzt+Lw1460Wm3wW8A3tvq8ux/dzd79vd32IRtk4Z2vHWo3AfVRsVR4pEsRiYiMNCUARGSo5T6fn8BQWe/jPc/j5c+81MmQZAPu3LzDjas3qFZqrS4Q68BPAT+41oGf/PzBjYbXFmNMu3c0N8xx5rchmCQxEAZhX8r6V/P+qfPcvXW3lUM/KJYKj+ey+XPAE60+f69/zrI+cRxTLVe5fvkjZu60XOljgdvFUqFL5TwiIqNPCQARGXq5bP4i8OhGnuOVz7zclf3Xg2SlBen95eD9cv70Be7cvNPq4Rb4J8VS4XsActm8z71mkcsahYWh6zrEsV01seB5LtZaoqj/P9P7zc3McfbEuVYSI/ViqbBQ+p/L5u8CLZXreJ7H3v17urflY0iNjaWWrTpJjaUIg7Cnyaprl69z7eK1dt93fOBzxVLhnS6FJSKyKWh+joiMgn8HbKhW/MibR7ny4ZUOhTOYMuPpZbvPT26ZYGJq1W3WXRfHcTuL/wiYaS7+530KuMIqhcSH3zhCGITrD7LPjDFkxjOkM2m81Mo7X6IoHsjFP8CZd8+2stAMFy/+AYqlwjbgTZIpIJZVfs5hGPLh+xc59PrhjYY7UmJrl73tE4a9XfzfvnGHKx9caXXx3/x5V4qlQlqLfxGRjVMFgIiMhFw2vx04DuwkeW9b9W7w/Ywx8+PFYlKpFC99evS6ihsDK13nT05NUClXexsQyV3/u7futrMA+RvFUuGvr/TFXDZ/FXiEZT7fHMchNZbi4598YV2xDgLHdXAdh2AIExnvHTlJrbJm0z9bLBVWvTmRy+YngSPAk62cd72VH/3YwtHkOM7ChIZWbNk6RXm2vOLrexDUa3VOHz/TbhKuVCwVvtCtmERENiMlAERk5OSy+ePA83CvF9pGnk9jxjrr6sWrVMtVMhPjlGfLVMqVVhuAWSAAvqdYKvzC/V/MZfN/C/hLrPLzNsaQmcjw/CvPrTN6ade1S9e4evHaWotZC5wqlgqrzurMZfP/Fvg9839s+RrGGMOuPbt49PGPtfqQdTEGjFl9S839iYX1JhqaIycXP9bzXMKwM40zO+X08TOUZ8vtPqz5TcXAPyqWCn+6s1GJiGxeSgCIyMjLZfOvAZ/byHM4jsPHHv8Yu7SveEPa6P5+Pwv8SLFU+JurHZTL5l8GSsDUaseNapXHILl2+Tq3rt/Cb/itLHBb7ur+Rz///cYx3vcCfwXY225cruvy1MefYnJqot2Hrmm1KpuF83sumfE01XINa+2yPTiMMUxumaA8u+7+pgPh0OuH15PcsMAs8HeKpcLf73xUIiKbmxIAIrIp5LL5GWB6I8/RHLeWHk8ThRGZ8QxPPt9yc/JNqzJX4fIHV6jMVdZbUm2BN4ulwqutHJzL5r8L+AprfMY98ewBtj20bT3xyCpufXSLi+9fajfR85Pruct7XwPQmDaqfXbs3M7jzzze7imlBbc+usUHZz9s92EWKAMnWn2ti4hI+5QAEJFNI5fN/zeSmeIda/e/bcc2nnjuQKeebqTUqnVOHz9NtP6S5OadwB8rlgp/u50H5rL5kDV+zsYYdj/6CHv2aW58p3xw7kNuXb/V7sPiYqmw7tdkLpv/V8ABYAx4Bki38/ix9BiPP/0YU9OrFo1Ii9ZR5RMDfw/4FWC2WCoc60pgIiICKAEgIptQLpv/TeCzJAuGDb0Puq7LxNQEtWoN13WHusFcJ929fZfzpy5spIlauVgqbFnvg3PZ/J8FfryVYx3X4ROffWW9pxKSBm/vnzxPvVZv96EXi6XC/k7EkMvmnwF+E9i9nsfv2r2TfU/s60Qom0q9Wufse+cIg3A923tqxVKh83sxRERkRUoAiMimlcvmvxP4aZL54s33Q0ub740rNfHyUh4vf/qljYY5NMIgxGI5c/wscRzj+36rzf0ikuZ+N4DPFEuFa52IJ5fNXwAea+XYRw88ysN7dnXitJvO0beOrXe84obu/C8nl81/O/Bv1/t4YwyTUxN4Yym279zOzWs3qdfqPPbUfqa3bWgH0Uiam5nj7Imz650+EBZLhbamtYiIyMYpASAim14um/9mkrvFL5OUjRs6+P64+9Hd7N0/2mXm77x2aL0PtcCHwCTw94ulwo91LCggl81fBx5e80ADH9u/l0c+1lIfOmHd+7yb/laxVPjhTsbTlMvmjwEfp8PXOFNbJnnmpWc6+ZRD6f2T75NKj7F3/17OvXduPR3+IXndf7FYKvz3DocnIiJrUAJARGSRXDa/C/gnwLeSbBHoiP1P7mfnIw8t+Ttr7cIor2E1NzPHmXfPbuQpLPADwNeKpcLbnYlqqVw2XwMyax2XHk/z8YPawtGKFkf7reS1YqmQ7XRM98tl838UuAr8JzY4CnQlzW791iYVP9W5KhZLJpMmlR5jassku4aksqRaqXLp/GUa9QYATzz3BIZkwe/7AQATUxNUy9WNnCYGasCvFUuF79hgyCIisg7DfeUpItIl89sDfpZ74+Q2/H45NT3FMy8+TRzF1Ko15mbLXLt4FWuT0WCPPv4xduzasdHTdNzJo6eoVWqkM2leOPg8cRRz9O1jxNG6xvnd73axVHho7cPWL/f5/CSGO0BL5cbGGA5+7hPdDGkoXfngCsZx2LVnJx+c+YCZO7PtPoUFfrpYKvypLoS3rFw2vxX4ReB/oo/XPJ/83MFlz370rWMLTTK9lMdL3/DgaMp6rUGtWuP2jdv4DR+DYXwyw/4n9mOc5EmttVy+cBlrLeOTE8zcniEIAmxsiW2MwZAa89i+cwc7du3gwukL1Gt1At8HY4ijeCP9OlplgV8plgq/u9snEhGRlSkBICKyivntAT8C7CcZN9ZWh/H7uZ7L9LZp4jhm5vbMA18fnxzn+VeeW/hzrVLD9Vy8lEcYRriOg+t1dNt0cp5qnTs372Acw55Hd9OoNzh74tzC3cAuiIDfLJYKv71bJ1gsl80/DpxjHXeCjTEcePZxtu3YXCMDL39whSgM2f/kfm7fvMOF0xfAJBcO61gr3o5tvPPnXvty11eZy8ll818Cvot7/T56fv0zNT3JMy/e20Jw5I2jRNGDEzKmt22hVqkRhOGaPTQyExniKMZv+J0Ot1MsSW+PW8APFUuF/9TneERENj0lAERE2pDL5qeBvwT8PuBJOjhSsB3GGDLjGR56eAezM3O4jkN6PIPjOtSrNeZmytjYkhpLsXXHVmZu3yWKYmxsieIIG1tcz124i9/s3t3cktDhu4GLGyvGwOvFUuELnTxBK3LZ/B8CvkKLlQD38zyPlz8z2k0dG/UG5957fz3d/FdigT9YLBW+2qkn3Ijv/nx+0hj+EEki4HHgTwJeL2NYqWnoiLHAZeDjxVKh7VIRERHpHiUAREQ2IJfN/zHgp+hgv4CNMMZgjFkyjss4Bhv3bcHxE8VS4Yf6dfKV5LL5LwN/gnX83F7+zEt4XntrRs9zkwRMGwu/LiVjlj2PtZZjbx0jWF83/yZ7339fL5YKezcWXfflsvmAHicBRthN4P8FvlwsFU70OxgREXmQEgAiIh2Sy+ZfAz5LlxqODRkL/FSxVPj+fgeyklw2/wJwnHV8FqbGUmzdvhVrLY89tfoY+4nJcbyUh7WWeq1BMN9QrRXpTHpD2zCmt22hWqktO6avVq1x5+ZdgiDg9o3bnUgSWZIKj3eBN4qlwp/Y6BP2Qi6b/zaSKSCPkzSLXO712/Z40E3CkjT1mwMuAH+tWCr8l75GJCIiq9KHmYhIB+Wy+d8B/Dywi835HmuBWeAvFkuFf9TvYNaSy+Z/CfgONvCzMsbw2FP7V23gaIxhy9akn2StWm8rCbDWuV3PZXw8Q6VcIb5vET+1ZRLf9wn8cKGS4PaN21z58Gqn941boAH812Kp8Ls6+cS9NL/F52ng9wB5YAtJv4q7wEM82D+gDlTmv7ZZRMC3AEeLpcLtfgcjIiLt2YwXpyIiPTN/l/kIo1VibIFDwHWShc9F4ADJ3b9f6Wdg65HL5n8/8FU2WLlx8HOfwBjD7Rt32LFr+7LHLN7/bYxZtD3DrqexHtPbthD4AamxpK3B3Ewyk715jultWwCoV+t8+P5F7t6eoVaprft8y7DAnymWCj/ZkWcbMN/12bxxPV4i6RmQJkkI/FNgfP6QEnAY+H5G65rKkiz0HZLvKwR+BSgWS4V/38/ARERkY0bpw0pEZGDlsvk/APwp4FngEfrUPHCDLEmZ7+8slgqnctn8NxRLhbf7HFNH5LL5A8AJkhLwdUtn0jQaDbCQGc/w/CvPLYxqu9/YWIrMRGahMaPrJn0CWp2z3lzcLxZFMa7rEIYRczNzbH8omVxw/vQFPnz/Yqd7QVSBl4ulwrlOPukwyGXzW4Bnm7//uWz+54DvJEkSWJI5979z/msNBqRHyCIB95phhsBbJNs3DgJ+sVRYPoMlIiJDTwkAEZE+yGXzfw3IARMkdxMfXM31Vw34deBlkvLnny2WCl/ub0i9kcvmjwAv0qFxcY7jsHP3TsqzZdLpMdKZNHsf24txDOl0si4cS99bH8ZxTGUuSQK4rkscx1gsjuMsTG2Y3DKB4zxYsBCFEVcvXePC6QuE8/PlJyYnCIKgU9sOLMl+718slgrf14kn3Exy2fzDJNUCfxjYAdwBbgOfIPldi0m2UkzM/3m5jE3IvQSi5V7lyuLfVbvof83f42Zn0DrwV0h6NXxbsVT4c/Ox5YF3iqXCb230+xQRkcGlBICIyADIZfN/gyQJ8M9Ipgp8kqXv0Su9X2+kOVk8/z8fuEIy1hCSxf9fLZYK//c6n3fo5bL5nyWZG99cXHW0saPrujiuw+TUBC9+6uN4qQd3iIRBiHEMYRDSqDWY3j6d/H0YLplCEEURcRRz6PXD1Kr1bk0NsMDxYqnwcjeeXB6Uy+YfKpYKtwC+O5sfM/B8sVQ4ssrxfwEok1QbnCbZeuRguVZ8rdCZphMiIjL0lAAQERlguWz+U8A+4JuA/fP/20OySB8D/hzwoyRbCwz39u3Cg3cE54BrJGXurwFvACeLpcKvdv0bGVK5bP5zJHu8fz/wM3ShlNsYFsr/rbWMjaXwUh7VSm2ZY3s2Qz4GzgOXgH9cLBV+sRcnFRERke5SAkBERKRFuWz+/wL+Yr/j6IBm5UjM0uqGOvBfiqXCt/clKhEREekqJQBERETakMvm9wPHSLZsDOvn6CzwEtZewphjJKPvfqpYKuT7HJeIiIh00bBeuIiIiPRdLpv/gGSLxiB+ngYkzeIW3+EPgXPFUuG5/oQkIiIi/TSIFywiIiJDJ5fNZ4B/DXyBwZjqcAv4T8APFUuFj/odjIiIiPSfEgAiIiIdlsvmjwHPc2+f/YNt/runAcwAkyT7+X9fD88tIiIiA0wJABERkS7LZfN/GfgbJCX5q332LjfWcbVRjxbIA987f8zrxVLhj82fc1uxVLi7kbhFRERktCgBICIi0iO5bP4LwHcBE8Be4FeB3UAaeAS4AfwRYJx7n9HNBMDi+X8RcLVYKuzvTeQiIiIyCpQAEBERGTC5bP5/Bz5PUjFwHZgC/j3w34qlQr2fsYmIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIiIj8/+3BIQEAAACAoP+v/WAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAyrrDsQAAANhJREFUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlgAeKNmO1R0mgwAAAABJRU5ErkJggg==';
    header.createEl('img', {attr: {src: logo, alt: ''}});
    header.createEl('h2', {text: 'Busya'});
    containerEl.createEl('h3', {text: 'Telegram'});
    const publisherSettings = new PublisherSettings(plugin);
    publisherSettings.containerEl = containerEl.createDiv();
    publisherSettings.display();
    containerEl.createEl('h3', {text: 'Контент-план'});
    new Setting(containerEl).setName('Импорт постов из КП')
      .setDesc('Создаёт и обновляет заметки и карточки на доске «Информатик БУ».')
      .addButton(button => button.setButtonText('Открыть импорт').onClick(() => plugin.openContentPlanImport()));
    containerEl.createEl('h3', {text: 'Прогноз дохода'});
    new Setting(containerEl)
      .setName('Моё имя в бухгалтерии')
      .setDesc('Как на листе «Сотрудники» в Busya.')
      .addText(field => field
        .setValue(plugin.settings.employeeName)
        .onChange(async value => {
          plugin.settings.employeeName = value.trim();
          await plugin.saveSection("forecast", plugin.settings);
        }));
    new Setting(containerEl)
      .setName('Токен Busya')
      .setDesc('Выбери или создай секрет Obsidian с токеном зарплатного API.')
      .addComponent(element => new SecretComponent(this.app, element)
        .setValue(plugin.settings.secretId)
        .onChange(async value => {
          plugin.settings.secretId = value ?? '';
          await plugin.saveSection("forecast", plugin.settings);
        }));
    new Setting(containerEl)
      .setName('Среднее количество часов смен в неделю')
      .setDesc('Используется в прогнозе дохода. Можно указать дробное число, например 16,5. При 0 прогноз учитывает только уже начисленные смены.')
      .addText(field => {
        field.setValue(String(plugin.settings.weeklyShiftHours));
        field.inputEl.inputMode = 'decimal';
        field.inputEl.addEventListener('keydown', event => {
          if (event.key === 'Enter') field.inputEl.blur();
        });
        field.inputEl.addEventListener('change', async () => {
          const value = field.getValue().trim();
          const hours = /^\d+(?:[.,]\d+)?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
          if (!validWeeklyShiftHours(hours)) {
            field.setValue(String(plugin.settings.weeklyShiftHours));
            new Notice('Укажи число часов от 0 до 168.');
            return;
          }
          if (hours === plugin.settings.weeklyShiftHours) return;
          plugin.settings.weeklyShiftHours = hours;
          await plugin.saveSection("forecast", plugin.settings);
          for (const leaf of this.app.workspace.getLeavesOfType(VIEW)) {
            if (leaf.view instanceof ForecastView) void leaf.view.refresh();
          }
        });
      });
  }
}

module.exports = class Busya extends TelegramPublisher {
  async onExternalSettingsChange() {
    const latest = await this.loadData();
    if (!latest) return;
    this.store = latest;
    Object.assign(this.settings, latest.forecast);
    Object.assign(this.data.settings, {tokenSecretId: SECRET_ID, loginSecretId: DEFAULTS.loginSecretId}, latest.publisher?.settings);
    this.data.batches = latest.publisher?.batches ?? this.data.batches;
    if ('secretSync' in latest) {
      delete latest.secretSync;
      await this.saveStore();
    }
  }

  saveSection(key, value) {
    this.store[key] = value;
    return this.saveStore();
  }

  saveStore() {
    this.writeQueue = this.writeQueue.catch(() => {}).then(() => this.saveData(this.store));
    return this.writeQueue;
  }

  async onload() {
    this.writeQueue = Promise.resolve();
    this.store = await this.loadData() ?? {};
    delete this.store.secretSync;
    const adapter = this.app.vault.adapter;
    for (const [key, id] of Object.entries({ forecast: 'busya-income-forecast', publisher: 'obsidian-telegram-publisher' })) {
      if (key in this.store) continue;
      const path = this.app.vault.configDir + '/plugins/' + id + '/data.json';
      this.store[key] = await adapter.exists(path) ? JSON.parse(await adapter.read(path)) : {};
    }
    await this.saveStore();
    if (this.app.secretStorage.getSecret('busya-sync-key')) {
      this.app.secretStorage.setSecret('busya-sync-key', '');
    }
    await super.onload();
    this.settings = Object.assign({ employeeName: '', secretId: '', weeklyShiftHours: DEFAULT_WEEKLY_SHIFT_HOURS }, this.store.forecast);
    if (!validWeeklyShiftHours(this.settings.weeklyShiftHours)) {
      this.settings.weeklyShiftHours = DEFAULT_WEEKLY_SHIFT_HOURS;
    }
    this.registerView(VIEW, leaf => new ForecastView(leaf, this));
    this.addSettingTab(new ForecastSettings(this.app, this));
    this.addRibbonIcon('wallet', 'Прогноз дохода КП', () => void this.openForecast());
    this.addCommand({ id: 'open', name: 'Открыть прогноз дохода', callback: () => void this.openForecast() });
    this.addCommand({ id: 'import-content-plan', name: 'Импортировать посты из КП', callback: () => this.openContentPlanImport() });
    this.app.workspace.onLayoutReady(() => void this.openForecast(false));
  }

  openContentPlanImport() {
    this.contentPlanImport ??= new ContentPlanImportModal(this.app);
    if (this.contentPlanImport.contentEl.isConnected || this.contentPlanImport.busy) return;
    this.contentPlanImport.open();
  }

  onunload() {
    this.contentPlanImport?.close();
    super.onunload();
  }

  async openForecast(reveal = true) {
    const pending = this.sidebarPending ??= this.ensureForecastSidebar();
    try {
      const leaf = await pending;
      if (reveal) await this.app.workspace.revealLeaf(leaf);
    } catch {
      if (reveal) new Notice('Не удалось открыть прогноз дохода.');
    } finally {
      if (this.sidebarPending === pending) this.sidebarPending = null;
    }
  }

  async ensureForecastSidebar() {
    const { workspace } = this.app;
    const openLeaves = workspace.getLeavesOfType(VIEW);
    const existing = openLeaves.find(leaf => leaf.getRoot() === workspace.rightSplit);
    let newLeaf;
    try {
      const leaf = existing ?? (newLeaf = workspace.getRightLeaf(false));
      if (!leaf) throw new Error('Правая панель недоступна');
      if (newLeaf) await leaf.setViewState({ type: VIEW });
      for (const previous of openLeaves) {
        if (previous.getRoot() !== workspace.rightSplit) previous.detach();
      }
      return leaf;
    } catch (error) {
      newLeaf?.detach();
      throw error;
    }
  }
};
