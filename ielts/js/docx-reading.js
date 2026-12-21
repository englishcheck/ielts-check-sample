// Reads a Reading set from a Word (.docx) file in the February layout:
// "Passage N: Title", question groups ("Questions X–Y" with an instruction),
// and an answer key at the end ("Passage N" then "n.answer" lines).
// Works in the browser and in Node 18+ (uses DecompressionStream, no DOM).

// ---------- zip ----------
async function inflateRaw(data) {
  const ds = new DecompressionStream("deflate-raw");
  const buf = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
  return new Uint8Array(buf);
}

export async function unzipFiles(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0 && i > bytes.length - 65557; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("This is not a valid Word file.");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = {};
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const loff = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nlen));
    const lnl = dv.getUint16(loff + 26, true);
    const lxl = dv.getUint16(loff + 28, true);
    const start = loff + 30 + lnl + lxl;
    const data = bytes.subarray(start, start + csize);
    files[name] = method === 0 ? data : await inflateRaw(data);
    p += 46 + nlen + xlen + clen;
  }
  return files;
}

// ---------- document.xml -> blocks ----------
function decodeXml(s) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function paraText(xml) {
  let out = "";
  const re = /<w:tab\/>|<w:br\/>|<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g;
  let m;
  while ((m = re.exec(xml))) {
    if (m[0] === "<w:tab/>") out += "\t";
    else if (m[0] === "<w:br/>") out += " ";
    else out += decodeXml(m[1]);
  }
  return out.replace(/\s+/g, " ").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').trim();
}

export function blocksFromXml(xml) {
  const body = xml.slice(xml.indexOf("<w:body>"));
  const blocks = [];
  const re = /<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g;
  let m;
  while ((m = re.exec(body))) {
    const s = m[0];
    if (s.startsWith("<w:tbl>")) {
      const rows = (s.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map((r) =>
        (r.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map((c) =>
          (c.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) || []).map(paraText).filter(Boolean)
        )
      );
      blocks.push({ kind: "tbl", rows });
    } else {
      blocks.push({ kind: "p", text: s === "<w:p/>" ? "" : paraText(s) });
    }
  }
  return blocks;
}

// ---------- blocks -> Reading lines ----------
// Option lines in the source are "A text", "B text" or "i text" (roman numerals for headings).
const LETTER_OPT = /^([A-H])\s+(.+)$/;
const ROMAN_OPT = /^(viii|vii|vi|iv|iii|ii|ix|x|v|i)\s+(.+)$/;
const MCQ_OPT = /^([A-D])\s+(.+)$/;

export function readingFromBlocks(blocks) {
  const errors = [];
  const passages = [];
  const groups = [];
  const key = {};
  let mode = "start";
  let passage = null;
  let passageRef = null;
  let group = null;

  for (const b of blocks) {
    if (b.kind === "tbl") {
      if (group) group.tables.push(b.rows);
      continue;
    }
    const t = b.text;
    if (!t || /^(IMAGE GENERATION PROMPT|CREATOR ONLY|TEXT RESTRICTIONS|ANSWER MARKERS)/.test(t)) continue;
    let m;
    if ((m = t.match(/^Passage (\d+): (.+)$/))) {
      passage = { part: Number(m[1]), title: m[2].trim(), paras: [] };
      passages.push(passage);
      mode = "passage";
      continue;
    }
    if ((m = t.match(/^Questions (\d+)–(\d+) \(Passage (\d+)\)$/))) {
      passageRef = Number(m[3]);
      mode = "group-wait";
      continue;
    }
    if ((m = t.match(/^Questions (\d+)–(\d+)$/))) {
      group = { from: Number(m[1]), to: Number(m[2]), passage: passageRef, lines: [], tables: [], questions: [] };
      groups.push(group);
      mode = "group";
      continue;
    }
    if (/^Passage \d+$/.test(t)) { mode = "key"; continue; }
    if (mode === "key" && (m = t.match(/^(\d+)\.\s*(.+)$/))) { key[Number(m[1])] = m[2].trim(); continue; }
    if (mode === "passage") {
      const label = t.match(/^([A-G])\s+(?=[A-Z])/);
      passage.paras.push(label ? label[1] + "\t" + t.slice(label[0].length) : t);
      continue;
    }
    if (mode === "group") {
      if ((m = t.match(/^(\d+)\s*(.*)$/)) && Number(m[1]) >= group.from && Number(m[1]) <= group.to) {
        const q = { num: Number(m[1]), text: m[2].trim(), opts: [] };
        if (!group.questions.length) group.instrText = group.lines.filter((l) => l.kind === "text").map((l) => l.text).join(" ");
        group.questions.push(q);
        group.lines.push({ kind: "q", q });
        continue;
      }
      if (/^List of /.test(t)) { group.afterList = true; group.lines.push({ kind: "text", text: t }); continue; }
      const cur = group.questions[group.questions.length - 1];
      const isMcq = cur && /Choose the correct letter/.test(group.instrText || "");
      const m2 = group.afterList ? (t.match(ROMAN_OPT) || t.match(LETTER_OPT)) : (isMcq ? t.match(MCQ_OPT) : null);
      if (m2) {
        group.lines.push({ kind: "opt", letter: m2[1], text: m2[2].trim(), q: isMcq ? cur : null });
        continue;
      }
      group.lines.push({ kind: "text", text: t });
    }
  }

  // Note and table blanks ("23 __________") live only inside the table, so make questions from them.
  for (const g of groups) {
    if (!g.tables.length) continue;
    const have = new Set(g.questions.map((q) => q.num));
    for (const row of g.tables[0]) for (const cell of row) for (const para of cell) {
      for (const m of para.matchAll(/(\d+) _{3,}/g)) {
        const n = Number(m[1]);
        if (n >= g.from && n <= g.to && !have.has(n)) { have.add(n); g.questions.push({ num: n, text: "", opts: [] }); }
      }
    }
    g.questions.sort((a, b) => a.num - b.num);
  }

  // Classify each group and build items
  const items = [];
  const lines = [];
  let lastPassage = null;
  let lastTableHead = null;
  let diagramPassage = null;
  for (const g of groups) {
    const instrLines = [];
    for (const l of g.lines) {
      if (l.kind === "q") break;
      if (l.kind === "text") instrLines.push(l.text);
    }
    const instr = instrLines.join(" ").replace(/\s+/g, " ").trim();
    const qs = g.questions;
    const looksLike = (re) => re.test(instr);
    let type = null;
    if (looksLike(/Do the following statements/)) type = /YES/.test(instr) ? "ynng" : "tfng";
    else if (looksLike(/Complete the notes/)) type = "note";
    else if (looksLike(/Complete the sentences/)) type = "sentence";
    else if (looksLike(/Label the diagram/)) type = "diagram";
    else if (looksLike(/Complete the table/)) type = "table";
    else if (looksLike(/correct heading/)) type = "headings";
    else if (looksLike(/Choose the correct letter/)) type = "mcq";
    else if (looksLike(/Match each statement/)) type = "matchfeat";
    else if (looksLike(/correct ending/)) type = "matchend";
    else if (looksLike(/Answer the questions/)) type = "short";
    if (!type) { errors.push("Questions " + g.from + "–" + g.to + ": unknown instruction \"" + instr.slice(0, 60) + "\"."); continue; }

    if (type === "diagram") diagramPassage = g.passage;
    if (g.passage !== lastPassage) { lines.push("## Passage " + g.passage); lastPassage = g.passage; }
    lines.push("## Instruction | " + instr);
    const list = g.lines.filter((l) => l.kind === "opt" && !l.q).map((l) => l.text);

    // Table and note sources
    const tbl = g.tables[0] || null;
    const noteText = tbl && type === "note" ? tbl.flat(2).join(" / ") : null;
    if (type === "table" && tbl) {
      const head = tbl[0].map((c) => c.join(" ")).join("; ");
      if (head !== lastTableHead) { lines.push("## table-head | " + head); lastTableHead = head; }
    }

    for (const q of qs) {
      const ans = key[q.num];
      if (ans === undefined) { errors.push("Question " + q.num + " has no answer in the key."); continue; }
      let line = null;
      switch (type) {
        case "tfng":
        case "ynng":
          line = type + " | " + q.text + " | " + ans; break;
        case "short":
          line = "short | " + q.text + " | " + ans; break;
        case "sentence":
          line = "sentence | " + q.text.replace(/_{3,}/g, "___") + " | " + ans; break;
        case "diagram":
          line = "diagram | Label for box " + q.num + " | " + ans; break;
        case "note": {
          if (!noteText) { errors.push("Question " + q.num + ": note table missing."); break; }
          const k = q.num;
          const t2 = noteText.replace(/(\d+) _{3,}/g, (_, n) => (Number(n) === k ? "___" : "(" + n + ")"));
          line = "note | " + t2 + " | " + ans;
          break;
        }
        case "table": {
          const blank = new RegExp("(^|\\s)" + q.num + " _{3,}");
          const row = tbl.slice(1).find((r) => r.some((c) => blank.test(c.join(" "))));
          if (!row) { errors.push("Question " + q.num + ": table row missing."); break; }
          const cells = row.map((c) => c.join(" ").replace(/(\d+) _{3,}/, "___"));
          line = "table | " + cells.join(" — ") + " | " + ans;
          break;
        }
        case "headings":
          line = "headings | " + q.text + " | " + list.join("; ") + " | " + ans; break;
        case "mcq": {
          const opts = g.lines.filter((l) => l.kind === "opt" && l.q === q).map((l) => l.text);
          line = "mcq | " + q.text + " | " + opts.join("; ") + " | " + ans; break;
        }
        case "matchfeat":
          line = "matchfeat | " + q.text + " | " + list.join("; ") + " | " + ans; break;
        case "matchend":
          line = "matchend | " + q.text + " | " + list.join("; ") + " | " + ans; break;
      }
      if (line) lines.push(line);
    }
  }

  const passagesText = passages.map((p) =>
    "## Passage " + p.part + " | " + p.title + "\n\n" + p.paras.join("\n\n")
  ).join("\n\n") + "\n";
  const questions = lines.filter((l) => !l.startsWith("##")).length;
  if (!questions) errors.push("No questions were found in this file. This layout is not supported yet.");
  return { passagesText, itemsText: lines.join("\n") + "\n", errors, diagramPassage, passages: passages.length, questions };
}

export async function readingFromDocx(bytes) {
  const files = await unzipFiles(bytes);
  const xml = new TextDecoder().decode(files["word/document.xml"]);
  if (!xml) throw new Error("The Word file has no document text.");
  return readingFromBlocks(blocksFromXml(xml));
}
