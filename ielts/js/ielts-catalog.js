/*
 * IELTS question catalogue and analysis rules, from the Quick Check guides:
 * - Listening: 13 question types, 6 Listening Skills, 6 practice packages.
 * - Reading: 16 question types, 6 Reading Skills, 6 practice packages.
 * Pure functions only (no Firebase, no DOM) so they can be tested in Node.
 */

export const SKILLS = {
  listening: {
    main: "Main Ideas & Overall Understanding",
    specific: "Specific Information & Details",
    views: "Speakers’ Views, Opinions & Classification",
    synth: "Synthesising & Organising Information",
    sequence: "Following Sequences & Processes",
    spatial: "Spatial & Visual Interpretation"
  },
  reading: {
    main: "Main Ideas & Gist",
    specific: "Specific Information & Details",
    views: "Writer’s Views & Opinions",
    relationships: "Relationships & Connections",
    synth: "Synthesising & Organising Information",
    visual: "Interpreting Descriptions & Visual Information"
  }
};

// family: how the question is answered in the interface
//   choice = pick one option (letter), tfng/ynng = fixed words, multi = pick several,
//   text = type a word or phrase
export const TYPES = {
  listening: {
    mcq: { label: "Multiple Choice", skill: "main", family: "choice" },
    mcma: { label: "Multiple Choice with Multiple Answers", skill: "main", family: "multi" },
    form: { label: "Form Completion", skill: "specific", family: "text" },
    short: { label: "Short-answer Questions", skill: "specific", family: "text" },
    matchfeat: { label: "Matching", skill: "views", family: "choice" },
    classify: { label: "Classification", skill: "views", family: "choice" },
    note: { label: "Note Completion", skill: "synth", family: "text" },
    table: { label: "Table Completion", skill: "synth", family: "text" },
    summary: { label: "Summary Completion", skill: "synth", family: "text" },
    flow: { label: "Flow-chart Completion", skill: "sequence", family: "text" },
    sentence: { label: "Sentence Completion", skill: "sequence", family: "text" },
    mapplan: { label: "Map or Plan Labelling", skill: "spatial", family: "choice" },
    diagram: { label: "Diagram Labelling", skill: "spatial", family: "text" }
  },
  reading: {
    mcq: { label: "Multiple Choice", skill: "main", family: "choice" },
    mcma: { label: "Multiple Choice with Multiple Answers", skill: "relationships", family: "multi" },
    tfng: { label: "True / False / Not Given", skill: "specific", family: "tfng" },
    ynng: { label: "Yes / No / Not Given", skill: "views", family: "ynng" },
    headings: { label: "Matching Headings", skill: "main", family: "choice" },
    matchinfo: { label: "Matching Information", skill: "specific", family: "choice" },
    matchfeat: { label: "Matching Features", skill: "relationships", family: "choice" },
    matchend: { label: "Matching Sentence Endings", skill: "relationships", family: "choice" },
    sentence: { label: "Sentence Completion", skill: "specific", family: "text" },
    summary: { label: "Summary Completion", skill: "synth", family: "text" },
    summarybox: { label: "Summary Completion with Box", skill: "synth", family: "choice" },
    note: { label: "Note Completion", skill: "synth", family: "text" },
    table: { label: "Table Completion", skill: "synth", family: "text" },
    flow: { label: "Flow-chart Completion", skill: "synth", family: "text" },
    diagram: { label: "Diagram Label Completion", skill: "visual", family: "text" },
    short: { label: "Short-answer Questions", skill: "specific", family: "text" }
  }
};

// Six internal practice packages per module (Quick Check catalogue, not official IELTS parts).
export const PRACTICE = {
  listening: [
    { n: 1, skill: "main", types: ["mcq", "mcma"] },
    { n: 2, skill: "specific", types: ["form", "short"] },
    { n: 3, skill: "views", types: ["matchfeat", "classify"] },
    { n: 4, skill: "synth", types: ["note", "table", "summary"] },
    { n: 5, skill: "sequence", types: ["flow", "sentence"] },
    { n: 6, skill: "spatial", types: ["mapplan", "diagram"] }
  ],
  reading: [
    { n: 1, skill: "main", types: ["headings", "mcq", "matchend", "summarybox"] },
    { n: 2, skill: "specific", types: ["tfng", "matchinfo", "sentence", "short"] },
    { n: 3, skill: "views", types: ["ynng", "matchfeat", "mcma"] },
    { n: 4, skill: "relationships", types: ["matchfeat", "matchinfo", "matchend", "mcma"] },
    { n: 5, skill: "synth", types: ["summary", "note", "table"] },
    { n: 6, skill: "visual", types: ["diagram", "flow", "sentence", "mcq"] }
  ]
};

export function typeOf(module, code) {
  return (TYPES[module] || {})[code] || null;
}

export function skillOf(module, item) {
  if (item.skill) return item.skill;
  const t = typeOf(module, item.type);
  return t ? t.skill : null;
}

// ---------- Marking ----------
function norm(v) {
  return String(v == null ? "" : v).trim().replace(/\s+/g, " ").toLowerCase();
}

// Returns true/false. Empty answers are always incorrect (guide: blank = 0 points).
export function scoreItem(module, item, given) {
  const t = typeOf(module, item.type);
  const family = t ? t.family : null;
  if (family === "multi") {
    const g = Array.isArray(given) ? given.map(norm).filter(Boolean).sort() : [];
    if (!g.length) return false;
    const e = (item.answers || []).map(norm).sort();
    return g.length === e.length && g.every((v, i) => v === e[i]);
  }
  // "Choose TWO letters" groups store the whole selection on each number: it is correct when it contains this number's letter.
  if (Array.isArray(given)) return given.map(norm).includes(norm(item.answer));
  if (norm(given) === "") return false;
  if (family === "text") {
    // Developer may list alternative answers separated by "/".
    return String(item.answer || "").split("/").map(norm).includes(norm(given));
  }
  return norm(given) === norm(item.answer);
}

// ---------- Analysis (per guide sections 3–9) ----------
// itemResults: [{ id, setId, type, skill, correct }] for one module.

export function typeStats(rows) {
  const by = {};
  rows.forEach((r) => {
    const t = by[r.type] || (by[r.type] = { type: r.type, label: (typeOf("listening", r.type) || typeOf("reading", r.type) || { label: r.type }).label, correct: 0, total: 0 });
    t.total++;
    if (r.correct) t.correct++;
  });
  return Object.values(by).map((t) => ({ ...t, pct: t.total ? Math.round((t.correct / t.total) * 1000) / 10 : null }));
}

// Evidence level from the guides: HIGH / MEDIUM / LIMITED / NOT_TESTED.
export function evidence(total, types, passages) {
  if (!total) return "NOT_TESTED";
  if (total >= 8 && types >= 2 && passages >= 2) return "HIGH";
  if (total >= 5 && types >= 2) return "MEDIUM";
  return "LIMITED";
}

// Internal Quick Check performance category (guide 7.3).
export function category(pct) {
  if (pct == null) return "not_tested";
  if (pct < 50) return "high_priority";
  if (pct < 65) return "weakness";
  if (pct < 80) return "developing";
  return "strength";
}

// Listening: average of question-type percentages inside a skill.
// Reading: pooled correct / total inside a skill (as written in the Reading guide).
export function skillStats(module, rows) {
  const out = {};
  Object.keys(SKILLS[module]).forEach((key) => {
    const mine = rows.filter((r) => r.skill === key);
    const total = mine.length;
    const correct = mine.filter((r) => r.correct).length;
    const types = typeStats(mine);
    const passages = new Set(mine.map((r) => r.setId)).size;
    let pct = null;
    if (total) {
      pct = module === "listening"
        ? types.reduce((a, t) => a + t.pct, 0) / types.length
        : (correct / total) * 100;
      pct = Math.round(pct * 10) / 10;
    }
    out[key] = {
      key,
      label: SKILLS[module][key],
      total,
      correct,
      passages,
      types,
      pct,
      evidence: evidence(total, types.length, passages),
      category: category(pct)
    };
  });
  return out;
}

const EVIDENCE_RANK = { HIGH: 0, MEDIUM: 1, LIMITED: 2, NOT_TESTED: 3 };

// Picks the main recommendation (lowest skill with enough evidence, weakest question type inside it)
// and up to two alternatives. Never recommends a skill with no data.
export function recommend(module, skills) {
  const tested = Object.values(skills).filter((s) => s.pct != null);
  if (!tested.length) {
    return { status: "none", message: "Belum ada soal yang bisa dianalisis. Kerjakan mock test terlebih dahulu." };
  }
  const ordered = tested.slice().sort((a, b) => {
    const strongA = EVIDENCE_RANK[a.evidence] <= 1 ? 0 : 1;
    const strongB = EVIDENCE_RANK[b.evidence] <= 1 ? 0 : 1;
    return strongA - strongB || a.pct - b.pct;
  });
  const lowest = ordered[0];
  if (lowest.category === "strength") {
    return { status: "maintain", message: "Semua skill yang diuji sudah relatif kuat. Pertahankan dengan practice pengayaan." };
  }
  const practiceFor = (key) => {
    const p = PRACTICE[module].find((x) => x.skill === key);
    return p ? { n: p.n, skill: key, title: SKILLS[module][key], module } : null;
  };
  const weakest = lowest.types.slice().sort((a, b) => a.pct - b.pct)[0] || null;
  const alternatives = ordered.slice(1).filter((s) => s.pct != null && s.category !== "strength").slice(0, 2)
    .map((s) => practiceFor(s.key)).filter(Boolean);
  return {
    status: lowest.evidence === "LIMITED" ? "preliminary" : "recommend",
    primary: practiceFor(lowest.key),
    skill: lowest,
    weakestType: weakest,
    alternatives,
    level: practiceLevel(lowest.pct),
    caution: lowest.evidence === "LIMITED"
  };
}

// Practice level by skill percentage (guide 8.3, simplified to three bands).
export function practiceLevel(pct) {
  if (pct == null) return "";
  if (pct < 50) return "Dasar: perkuat pemahaman dan strategi dasar";
  if (pct < 65) return "Sesuai level dasar: latihan terarah pada kelemahan";
  if (pct < 80) return "Sesuai level dasar: variasi topik dan tipe soal";
  return "Pengayaan: tantangan satu tingkat di atas";
}

// Plain-language explanation. AI-style wording is produced from the rules above,
// never by changing the numbers.
export function explain(module, rec) {
  if (rec.status === "none" || rec.status === "maintain") return rec.message;
  const s = rec.skill;
  const why = s.correct + " dari " + s.total + " jawaban benar pada skill ini (" + s.pct + "%).";
  const type = rec.weakestType
    ? " Tipe soal paling lemah: " + rec.weakestType.label + " (" + rec.weakestType.correct + "/" + rec.weakestType.total + ")."
    : "";
  const caution = rec.caution ? " Hasil ini masih indikasi awal karena jumlah soalnya terbatas." : "";
  return "Latihan yang disarankan: " + rec.primary.title + ". " + why + type + caution;
}

// ---------- Developer input format ----------
// One item per line. Fields are separated by " | ".
//   listening/reading:
//     tfng | statement | TRUE                        (also ynng: YES / NO / NOT GIVEN)
//     text-type | prompt with ___ | answer           (alternatives: answer1/answer2)
//     mcq, matchfeat, classify, mapplan, headings, matchinfo, matchend, summarybox
//         | prompt | Option A; Option B; Option C | B    (answer = option letter)
//     mcma | prompt | Option A; Option B; Option C; Option D | A,C
//   writing:   essay | task prompt | minimum words | minutes
//   speaking:  speak | examiner question | seconds to answer | part (1–3) | optional audio URL
//              cue | topic | bullet one; bullet two | seconds to answer | part (2) | optional audio URL
export function parseItemLine(skill, line, idPrefix, num) {
  const parts = line.split("|").map((p) => p.trim());
  const code = (parts[0] || "").toLowerCase();
  const base = { id: idPrefix + "-" + num, num, type: code };
  const int = (v, d) => (parseInt(v, 10) > 0 ? parseInt(v, 10) : d);

  if (skill === "writing") {
    if (code !== "essay") throw new Error('Writing items must start with "essay".');
    if (!parts[1]) throw new Error("Writing task needs a prompt.");
    return { ...base, prompt: parts[1], words: int(parts[2], 150), minutes: int(parts[3], 20) };
  }
  if (skill === "speaking") {
    if (code === "speak") {
      if (!parts[1]) throw new Error("Speaking question needs text.");
      const audio = (parts[4] || "").trim();
      return { ...base, prompt: parts[1], seconds: int(parts[2], 60), part: int(parts[3], 1), ...(audio ? { audio } : {}) };
    }
    if (code === "cue") {
      const bullets = (parts[2] || "").split(";").map((b) => b.trim()).filter(Boolean);
      if (!parts[1] || !bullets.length) throw new Error("Cue card needs a topic and bullet points.");
      const cueAudio = (parts[5] || "").trim();
      return { ...base, prompt: parts[1], bullets, seconds: int(parts[3], 120), part: int(parts[4], 2), ...(cueAudio ? { audio: cueAudio } : {}) };
    }
    throw new Error('Speaking items must start with "speak" or "cue".');
  }

  const t = typeOf(skill, code);
  if (!t) throw new Error('"' + code + '" is not a ' + skill + " question type.");
  if (!parts[1]) throw new Error("Question needs a prompt.");

  if (t.family === "tfng" || t.family === "ynng") {
    const allowed = t.family === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : ["YES", "NO", "NOT GIVEN"];
    const ans = (parts[2] || "").toUpperCase();
    if (!allowed.includes(ans)) throw new Error("Answer must be one of: " + allowed.join(", ") + ".");
    return { ...base, prompt: parts[1], answer: ans };
  }
  if (t.family === "text") {
    if (!parts[2]) throw new Error("Text question needs an answer.");
    return { ...base, prompt: parts[1], answer: parts[2] };
  }
  const options = (parts[2] || "").split(";").map((o) => o.trim()).filter(Boolean);
  if (options.length < 2) throw new Error("Choice questions need at least two options separated by ;");
  // Matching Headings uses roman numerals (i, ii, iii …) as its answer labels.
  if (code === "headings") {
    const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"].slice(0, options.length);
    const answer = (parts[3] || "").trim().toLowerCase();
    if (!romans.includes(answer)) throw new Error("Answer must be one heading number (" + romans[0] + "–" + romans[romans.length - 1] + ").");
    return { ...base, prompt: parts[1], options, labels: romans, answer };
  }
  const letters = options.map((_, i) => String.fromCharCode(65 + i));
  if (t.family === "multi") {
    const answers = (parts[3] || "").split(",").map((a) => a.trim().toUpperCase()).filter(Boolean);
    if (!answers.length || answers.some((a) => !letters.includes(a))) throw new Error("Answers must be option letters, e.g. A,C.");
    return { ...base, prompt: parts[1], options, answers };
  }
  const answer = (parts[3] || "").trim().toUpperCase();
  if (!letters.includes(answer)) throw new Error("Answer must be one option letter (A–" + letters[letters.length - 1] + ").");
  return { ...base, prompt: parts[1], options, answer };
}

export function serializeItem(item) {
  const t = item.type;
  if (item.words) return ["essay", item.prompt, item.words, item.minutes].join(" | ");
  if (t === "speak") return ["speak", item.prompt, item.seconds, item.part, item.audio || ""].join(" | ").replace(/ \| $/, "");
  if (t === "cue") return ["cue", item.prompt, item.bullets.join("; "), item.seconds, item.part, item.audio || ""].join(" | ").replace(/ \| $/, "");
  if (item.answers) return [t, item.prompt, item.options.join("; "), item.answers.join(",")].join(" | ");
  if (item.options) return [t, item.prompt, item.options.join("; "), item.answer].join(" | ");
  return [t, item.prompt, item.answer].join(" | ");
}

// ---------- Reading sets: passages, directives and shared paragraphs ----------
// Passage text:
//   "## Passage N | Title" starts a passage; paragraphs are separated by blank lines;
//   "@image | path | alt" adds a picture to the passage (path is relative to the ielts folder).
// Items (one per line), with directives that apply to the lines after them:
//   "## Passage N"                 the following questions belong to Passage N
//   "## Instruction | text"        the instruction shown above the following questions
//   "## table-head | Col 1; Col 2" column headings for the following table rows (empty = none)
// Shared paragraphs (note, summary, summary with box): the first question's blank is "___"
// and each later question in the same paragraph is marked "(n)" with its number.
const SHARED_TYPES = ["note", "summary", "summarybox"];

// kind: "Passage" (Reading: needs text) or "Section" (Listening: needs audio or no text).
export function parseSectionList(text, kind) {
  const parts = [];
  let cur = null;
  const heading = new RegExp("^##\\s*(?:Passage|Section)\\s+(\\d+)\\s*(?:\\|\\s*(.*))?$", "i");
  String(text || "").split("\n").forEach(function (raw) {
    const line = raw.trim();
    const head = line.match(heading);
    if (head) {
      const n = parseInt(head[1], 10);
      if (parts.some((p) => p.part === n)) throw new Error(kind + " " + n + " is listed twice.");
      cur = { part: n, title: (head[2] || "").trim(), passage: "", images: [], audio: "" };
      parts.push(cur);
      return;
    }
    if (!cur) {
      if (line) throw new Error('Start the text with "## ' + kind + ' 1 | Title".');
      return;
    }
    const img = line.match(/^@image\s*\|\s*([^|]+?)\s*(?:\|\s*(.*))?$/i);
    if (img) {
      cur.images.push({ src: img[1].trim(), alt: (img[2] || "").trim() });
      return;
    }
    const aud = line.match(/^@audio\s*\|\s*(.+)$/i);
    if (aud) {
      cur.audio = aud[1].trim();
      return;
    }
    cur.passage += raw + "\n";
  });
  parts.forEach((p) => {
    p.passage = p.passage.trim();
    if (kind === "Passage" && !p.passage) throw new Error("Passage " + p.part + " needs text.");
  });
  return parts;
}

export function parseReadingPassages(text) {
  return parseSectionList(text, "Passage");
}

function sharedParagraphErrors(items) {
  const errors = [];
  let i = 0;
  while (i < items.length) {
    const first = items[i];
    let j = i;
    while (SHARED_TYPES.includes(first.type) && j + 1 < items.length && items[j + 1].type === first.type && items[j + 1].instr === first.instr) j++;
    const group = items.slice(i, j + 1);
    const isShared = group.length > 1 && first.prompt.indexOf("(" + group[1].num + ")") >= 0;
    if (isShared) {
      if (first.prompt.search(/_{2,}/) < 0) errors.push("Question " + first.num + ": the shared paragraph needs ___ for its own blank.");
      group.slice(1).forEach((it) => {
        if (first.prompt.indexOf("(" + it.num + ")") < 0) {
          errors.push('Question ' + it.num + ': add "(' + it.num + ')" in the shared paragraph of question ' + first.num + " where its blank goes.");
        }
      });
    }
    i = j + 1;
  }
  return errors;
}

export function parseReadingItems(text, idPrefix, partNumbers, skill = "reading") {
  const items = [];
  const errors = [];
  let part = partNumbers[0] || 1;
  let instr = "";
  let headers = null;
  String(text || "").split("\n").forEach(function (raw, idx) {
    const line = raw.trim();
    if (!line) return;
    const lineNo = idx + 1;
    let m = line.match(/^##\s*(?:Passage|Section)\s+(\d+)$/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (partNumbers.includes(n)) part = n;
      else errors.push("Line " + lineNo + ": there is no Passage or Section " + n + " in the text above.");
      return;
    }
    m = line.match(/^##\s*Instruction\s*\|\s*(.*)$/i);
    if (m) { instr = m[1].trim(); return; }
    m = line.match(/^##\s*table-head\s*(?:\|\s*(.*))?$/i);
    if (m) {
      headers = m[1] ? m[1].split(";").map((s) => s.trim()).filter(Boolean) : null;
      return;
    }
    try {
      const item = parseItemLine(skill, line, idPrefix, items.length + 1);
      item.part = part;
      item.instr = instr;
      if (item.type === "table" && headers) item.headers = headers;
      items.push(item);
    } catch (err) {
      errors.push("Line " + lineNo + ": " + err.message);
    }
  });
  return { items, errors: errors.concat(sharedParagraphErrors(items)) };
}

export function serializeSectionList(set, kind) {
  return (set.parts || []).map(function (p) {
    let s = "## " + kind + " " + p.part + (p.title ? " | " + p.title : "") + "\n\n" + (p.passage || "") + "\n";
    if (p.audio) s += "@audio | " + p.audio + "\n";
    (p.images || []).forEach(function (im) {
      s += "@image | " + im.src + (im.alt ? " | " + im.alt : "") + "\n";
    });
    return s;
  }).join("\n");
}

export function serializeReadingPassages(set) {
  return serializeSectionList(set, "Passage");
}

export function serializeReadingItems(set, kind = "Passage") {
  const lines = [];
  let part = null;
  let instr = null;
  let heads = "";
  (set.items || []).forEach(function (it) {
    const p = it.part || set.part || 1;
    if (p !== part) { lines.push("## " + kind + " " + p); part = p; }
    const ins = it.instr || "";
    if (ins !== instr) { lines.push("## Instruction | " + ins); instr = ins; }
    if (it.type === "table") {
      const h = it.headers && it.headers.length ? it.headers.join("; ") : "";
      if (h !== heads) { lines.push("## table-head" + (h ? " | " + h : "")); heads = h; }
    }
    lines.push(serializeItem(it));
  });
  return lines.join("\n");
}

// Reads an import file in the format of February Paket 1:
//   TITLE: ...            (required)
//   TIME: 60              (optional, minutes)
//   INSTRUCTIONS: ...     (optional, shown to the candidate)
//   PRACTICE: 1           (optional)
//   PASSAGES BOX / SECTIONS BOX, then the passage or section text
//   ITEMS BOX, then one question per line
// Throws an Error with a readable message when the file is not valid.
export function parseImportFile(text, section) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const marker = section === "listening" ? "SECTIONS BOX" : "PASSAGES BOX";
  const head = {};
  let bodyStart = -1;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (l === marker) { bodyStart = i + 1; break; }
    const m = l.match(/^(TITLE|TIME|PRACTICE|INSTRUCTIONS):\s*(.*)$/i);
    if (m) head[m[1].toUpperCase()] = m[2].trim();
  }
  if (bodyStart < 0) throw new Error('This file needs a "' + marker + '" line. Choose the right section.');
  const itemsAt = lines.findIndex((l, j) => j >= bodyStart && l.trim() === "ITEMS BOX");
  if (itemsAt < 0) throw new Error('This file needs an "ITEMS BOX" line before the questions.');
  if (!head.TITLE) throw new Error('This file needs a "TITLE:" line at the top.');
  const boxText = lines.slice(bodyStart, itemsAt).join("\n").trim();
  const itemsText = lines.slice(itemsAt + 1).join("\n").trim();
  const parts = parseSectionList(boxText, section === "listening" ? "Section" : "Passage");
  const parsed = parseReadingItems(itemsText, "check", parts.map((p) => p.part), section === "listening" ? "listening" : "reading");
  if (parsed.errors.length) throw new Error(parsed.errors.slice(0, 3).join(" "));
  const minutes = parseInt(head.TIME, 10);
  const practice = parseInt(head.PRACTICE, 10);
  return {
    title: head.TITLE,
    minutes: minutes > 0 ? minutes : null,
    instructions: head.INSTRUCTIONS || "",
    practice: practice > 0 ? practice : null,
    boxText,
    itemsText,
  };
}

// ---------- Smart Paste (Listening and Reading), the same three boxes as the TOEFL editor ----------
// One set of boxes per part (Section or Passage). Numbers are the test's own numbers, so Part 2 can start at 11.
//   Question input: "12. question text" starts a question, its lines are the prompt, then options "(A) text",
//                   "A. text" or "A) text" in order from A. Two or more options.
//   Answer key:     "12. B" (one per line).
//   Explanation:    "12. text" (optional). Lines under it, without a number, continue the same explanation.
const SMART_OPTION_RE = /^\(?([A-Za-z])[\.\)]\s*(.+)$/;
const SMART_NUMBER_RE = /^(\d+)[\.\):\-]?\s*(.*)$/;
const SMART_LETTERS = "ABCDEFGHIJ";

export function parseSmartBlocks(part, questionsText, keyText, explanationText, idPrefix) {
  const items = [];
  const errors = [];
  const blocks = [];
  let cur = null;
  let expected = null;
  String(questionsText || "").split("\n").forEach(function (raw) {
    const line = raw.trim();
    if (!line) return;
    const n = line.match(SMART_NUMBER_RE);
    const startsBlock = n && (expected === null || parseInt(n[1], 10) === expected) && (!cur || cur.options.length >= 2);
    if (startsBlock) {
      cur = { num: parseInt(n[1], 10), prompt: n[2] ? [n[2]] : [], options: [] };
      blocks.push(cur);
      expected = cur.num + 1;
      return;
    }
    if (!cur) {
      errors.push("Part " + part + ": the question input must start with the question number, e.g. 1.");
      return;
    }
    const o = line.match(SMART_OPTION_RE);
    if (o) cur.options.push({ letter: o[1].toUpperCase(), text: o[2].trim() });
    else if (cur.options.length) cur.options[cur.options.length - 1].text += " " + line;
    else cur.prompt.push(line);
  });

  const key = {};
  String(keyText || "").split("\n").forEach(function (raw) {
    const m = raw.trim().match(/^(\d+)\s*[\.\):\-]?\s*[\.\):\-]?\s*([A-Za-z])\b/);
    if (m) key[parseInt(m[1], 10)] = m[2].toUpperCase();
  });

  const explanation = {};
  let last = null;
  String(explanationText || "").split("\n").forEach(function (raw) {
    const line = raw.trim();
    if (!line) return;
    const m = line.match(/^(\d+)[\.\):\-]?\s+(.*)$/);
    if (m) { last = parseInt(m[1], 10); explanation[last] = m[2]; }
    else if (last !== null) explanation[last] += " " + line;
  });

  const known = {};
  blocks.forEach(function (b) {
    known[b.num] = true;
    const label = "Question " + b.num + " (part " + part + ")";
    const prompt = b.prompt.join(" ").trim();
    const letters = b.options.map(function (o) { return o.letter; });
    const sequential = letters.every(function (l, i) { return l === SMART_LETTERS[i]; });
    const answer = key[b.num];
    const before = errors.length;
    if (!prompt) errors.push(label + ": add the question text.");
    if (b.options.length < 2 || !sequential) errors.push(label + ": options must be (A), (B) … in order, at least two.");
    if (!answer) errors.push(label + ": no answer in the Answer Key.");
    else if (!letters.includes(answer)) errors.push(label + ": the answer " + answer + " is not one of its options.");
    if (errors.length > before) return;
    items.push({
      id: idPrefix + "-" + b.num, num: b.num, type: "mcq", part: part, instr: "",
      prompt: prompt, options: b.options.map(function (o) { return o.text; }), answer: answer,
      explanation: explanation[b.num] || "", smart: true
    });
  });
  Object.keys(key).forEach(function (n) {
    if (!known[n]) errors.push("Part " + part + ": the Answer Key has " + n + ", but there is no question " + n + " in the question input.");
  });
  return { items: items, errors: errors };
}

// The reverse of parseSmartBlocks, used when an existing set is opened for editing.
export function serializeSmartBlocks(items) {
  const sorted = (items || []).slice().sort(function (a, b) { return a.num - b.num; });
  return {
    questions: sorted.map(function (it) {
      return [it.num + ". " + it.prompt].concat(it.options.map(function (o, i) { return "(" + SMART_LETTERS[i] + ") " + o; })).join("\n");
    }).join("\n\n"),
    key: sorted.map(function (it) { return it.num + ". " + it.answer; }).join("\n"),
    explanation: sorted.filter(function (it) { return it.explanation; }).map(function (it) {
      return it.num + ". " + String(it.explanation).replace(/\s*\n\s*/g, " ");
    }).join("\n")
  };
}
