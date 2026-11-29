// Forgiving, ranked catalogue search (D6 fields: name, content, companyName). Runs in the browser over the list
// that is already loaded: no network, no Firestore.
//
// Every query word must match a word of the product (any order, any of the three fields). A word matches when
// it is equal or a prefix (results while typing), found inside a word (4+ letters), a sound-alike spelling
// (fold), or a small typo away (editDistance). Results are ranked in tiers, best first:
//   exact  normalized name = query (or equal without spaces)
//   starts name starts with the query (or without spaces: "panvued" → "Panvue D")
//   word   every query word matched as a word or prefix
//   part   a query word was found inside a word ("prazole" → "Pantoprazole"), or the old whole-text match
//   typo   a query word needed a sound-alike fold or typo edits
// exact…part are the "strict" results; typo results are shown after them, or under "Did you mean…".
import type { Product } from "./types";

// ---------------------------------------------------------------------------------------------------------------
// Small pure helpers

/** Medicine short forms. A query word equal to a key also matches each expansion (whole query words only). */
export const SHORT_FORMS: Record<string, string[]> = {
  pcm: ["paracetamol"],
  syp: ["syrup"],
  inj: ["injection"],
  tab: ["tablet", "tablets"],
  cap: ["capsule", "capsules"],
  oint: ["ointment"],
  susp: ["suspension"],
  drp: ["drops", "drop"],
};

/** Lowercase; every run of symbols or spaces ("-", "(", "&", "*", …) becomes one space; digits stay. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** The normalized text with all spaces removed ("Droziver-80" → "droziver80"). */
export const compact = (text: string): string => normalize(text).replace(/ /g, "");

/** The words of a text, normalized. */
export const tokenize = (text: string): string[] => {
  const n = normalize(text);
  return n ? n.split(" ") : [];
};

/** A query word plus its short-form expansions: "pcm" → ["pcm", "paracetamol"]. */
export function expandShortForms(word: string): string[] {
  return Object.hasOwn(SHORT_FORMS, word) ? [word, ...SHORT_FORMS[word]] : [word];
}

/** Letter and digit runs of a word ("10tab" → ["10", "tab"]); null when the word has only one run. */
function alnumParts(word: string): string[] | null {
  const parts = word.match(/[a-z]+|[0-9]+/g);
  return parts && parts.length > 1 ? parts : null;
}

/** Sound-alike rules, applied in order to both sides before a typo comparison. Add rules at the end, and check
 *  the tests after each one: a rule that joins unrelated words makes typo results noisy. */
export const FOLD_RULES: ReadonlyArray<readonly [RegExp, string]> = [
  [/ph/g, "f"], // sulphate = sulfate
  [/ck/g, "k"],
  [/ch/g, "x"], // before c → k, so "chlor…" keeps its own sound
  [/c/g, "k"], // amoxicillin = amoxikillin
  [/y/g, "i"], // amoxycillin = amoxicillin, azithromycin = azithromicin
  [/z/g, "s"],
  [/([a-z])\1+/g, "$1"], // doubled letters: cillin = cilin (letters only: "100" stays "100")
];

export function fold(word: string): string {
  let w = word;
  for (const [rule, to] of FOLD_RULES) w = w.replace(rule, to);
  return w;
}

let rowA = new Int32Array(32);
let rowB = new Int32Array(32);
let rowC = new Int32Array(32);

/** Damerau–Levenshtein distance (optimal string alignment: swapping two neighbours counts as 1 edit).
 *  With `prefix`, the distance from `a` to the closest PREFIX of `b` (a word still being typed).
 *  Stops early and returns max + 1 once the distance must be over `max`. */
export function editDistance(a: string, b: string, max = Number.MAX_SAFE_INTEGER - 1, prefix = false): number {
  const n = a.length;
  const m = b.length;
  if (prefix ? m < n - max : Math.abs(n - m) > max) return max + 1;
  if (n === 0) return prefix ? 0 : Math.min(m, max + 1);
  if (rowA.length <= m) {
    rowA = new Int32Array(m + 1);
    rowB = new Int32Array(m + 1);
    rowC = new Int32Array(m + 1);
  }
  let before = rowA; // row i - 2
  let prev = rowB; // row i - 1
  let cur = rowC; // row i
  for (let j = 0; j <= m; j++) prev[j] = j;
  let prevMin = 0;
  for (let i = 1; i <= n; i++) {
    cur[0] = i;
    let rowMin = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= m; j++) {
      const bj = b.charCodeAt(j - 1);
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ai === bj ? 0 : 1));
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === bj) v = Math.min(v, before[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    // Every later cell comes from this row, or from the previous row + 1: both are over max.
    if (rowMin > max && prevMin >= max) return max + 1;
    prevMin = rowMin;
    const t = before;
    before = prev;
    prev = cur;
    cur = t;
  }
  let d = prev[m];
  if (prefix) for (let j = 0; j < m; j++) if (prev[j] < d) d = prev[j];
  return d > max ? max + 1 : d;
}

// ---------------------------------------------------------------------------------------------------------------
// Index: built once per product list

const FIELD_NAMES = ["name", "content", "company"] as const;
export type MatchField = (typeof FIELD_NAMES)[number];

type Entry = {
  product: Product;
  /** normalized name, and without spaces */
  name: string;
  compactName: string;
  /** name, content, company lowercased: the old search's text, so no old result is lost */
  lower: [string, string, string];
  /** vocabulary ids of the words of name, content, company ("10tab" also adds "10" and "tab") */
  words: [number[], number[], number[]];
  /** position in name A–Z order */
  alpha: number;
};

export type SearchIndex = {
  products: Product[];
  entries: Entry[];
  /** every distinct word, and its fold */
  vocab: string[];
  folded: string[];
};

const nameCollator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function buildSearchIndex(products: Product[]): SearchIndex {
  const vocab: string[] = [];
  const ids = new Map<string, number>();
  const idOf = (w: string) => {
    let id = ids.get(w);
    if (id === undefined) {
      id = vocab.length;
      ids.set(w, id);
      vocab.push(w);
    }
    return id;
  };
  const wordIds = (normalized: string) => {
    const set = new Set<number>();
    for (const w of normalized.split(" ")) {
      if (!w) continue;
      set.add(idOf(w));
      for (const part of alnumParts(w) ?? []) set.add(idOf(part));
    }
    return [...set];
  };

  const order = products.map((_, i) => i).sort((a, b) => nameCollator.compare(products[a].name, products[b].name) || a - b);
  const alpha = new Array<number>(products.length);
  order.forEach((i, rank) => (alpha[i] = rank));

  const entries = products.map((p, i): Entry => {
    const name = normalize(p.name);
    return {
      product: p,
      name,
      compactName: name.replace(/ /g, ""),
      lower: [p.name.toLowerCase(), p.content.toLowerCase(), p.companyName.toLowerCase()],
      words: [wordIds(name), wordIds(normalize(p.content)), wordIds(normalize(p.companyName))],
      alpha: alpha[i],
    };
  });
  return { products, entries, vocab, folded: vocab.map(fold) };
}

const indexCache = new WeakMap<Product[], SearchIndex>();

/** buildSearchIndex, once per list: the same array always gets the same index. */
export function searchIndexFor(products: Product[]): SearchIndex {
  let index = indexCache.get(products);
  if (!index) {
    index = buildSearchIndex(products);
    indexCache.set(products, index);
  }
  return index;
}

// ---------------------------------------------------------------------------------------------------------------
// Search

const TIER_NAMES = ["exact", "starts", "word", "part", "typo"] as const;
export type MatchTier = (typeof TIER_NAMES)[number];
const EXACT = 0;
const STARTS = 1;
const WORD = 2;
const PART = 3;
const TYPO = 4;

export type RankedProduct = { product: Product; tier: MatchTier; field: MatchField; edits: number };
export type SearchResult = { strict: Product[]; typo: Product[] };

/** How one query word matched: tier (WORD, PART or TYPO), field (0 name, 1 content, 2 company), typo edits. */
type Hit = { tier: number; field: number; edits: number };

const better = (a: Hit, b: Hit) => a.tier - b.tier || a.field - b.field || a.edits - b.edits;

/** Typo edits allowed for a query word: none for 1–3 letters or any word with a digit, 1 for 4–6, 2 for 7+. */
const allowanceOf = (q: string) => (/[0-9]/.test(q) || q.length <= 3 ? 0 : q.length <= 6 ? 1 : 2);

/** One pass over the vocabulary for one query word: tier per word id (-1 = no match) and typo edits. */
function scanVocab(index: SearchIndex, q: string) {
  const { vocab, folded } = index;
  const tiers = new Int8Array(vocab.length).fill(-1);
  const edits = new Uint8Array(vocab.length);
  const letters = !/[0-9]/.test(q);
  let allowance = allowanceOf(q);
  const fq = allowance ? fold(q) : "";
  if (fq.length < 4) allowance = 0; // "zzzz" folds to "s": too short to compare by sound or typos
  for (let i = 0; i < vocab.length; i++) {
    const w = vocab[i];
    if (w.startsWith(q)) tiers[i] = WORD;
    else if (letters && q.length >= 4 && w.includes(q)) tiers[i] = PART;
    else if (allowance) {
      const fw = folded[i];
      if (fw.startsWith(fq) || fw.includes(fq)) tiers[i] = TYPO;
      else {
        const d = editDistance(fq, fw, allowance, q.length >= 5);
        if (d <= allowance) {
          tiers[i] = TYPO;
          edits[i] = d;
        }
      }
    }
  }
  return { tiers, edits };
}

/** The ways a query word can match, each a list of words that must all match: the word itself, its short-form
 *  expansions, and for "droziver80" / "500mg" its letter and digit runs. */
function alternativesOf(word: string): string[][] {
  const alts = expandShortForms(word).map((w, i) => (i === 0 ? [w] : tokenize(w))).filter((a) => a.length > 0);
  const parts = alnumParts(word);
  if (parts && parts.every((p) => p.length >= 2)) alts.push(parts);
  return alts;
}

/** All matching products, best first, with how each one matched. */
export function rankProducts(index: SearchIndex, query: string): RankedProduct[] {
  const raw = query.trim().toLowerCase();
  if (!raw) return index.products.map((product) => ({ product, tier: "exact", field: "name", edits: 0 }));
  const nq = normalize(query);
  const cq = nq.replace(/ /g, "");
  const words = nq ? nq.split(" ") : [];

  const scans = new Map<string, ReturnType<typeof scanVocab>>();
  const scanOf = (w: string) => {
    let s = scans.get(w);
    if (!s) scans.set(w, (s = scanVocab(index, w)));
    return s;
  };
  const alternatives = words.map(alternativesOf);

  const bestWordIn = (e: Entry, w: string): Hit | null => {
    const { tiers, edits } = scanOf(w);
    let best: Hit | null = null;
    for (let f = 0; f < 3; f++) {
      for (const id of e.words[f]) {
        const t = tiers[id];
        if (t < 0) continue;
        const hit = { tier: t, field: f, edits: edits[id] };
        if (!best || better(hit, best) < 0) best = hit;
      }
    }
    return best;
  };

  const n = index.entries.length;
  const ranked: { r: RankedProduct; score: number }[] = [];
  for (const e of index.entries) {
    let best: Hit | null = null;
    const offer = (hit: Hit) => {
      if (!best || better(hit, best) < 0) best = hit;
    };

    // Every query word, through its best alternative. The product's hit is the weakest word's tier and field.
    if (words.length) {
      let all: Hit | null = { tier: WORD, field: 0, edits: 0 };
      for (const alts of alternatives) {
        let wordBest: Hit | null = null;
        for (const alt of alts) {
          let sum: Hit | null = { tier: WORD, field: 0, edits: 0 };
          for (const w of alt) {
            const h = bestWordIn(e, w);
            if (!h) {
              sum = null;
              break;
            }
            sum = { tier: Math.max(sum.tier, h.tier), field: Math.max(sum.field, h.field), edits: sum.edits + h.edits };
          }
          if (sum && (!wordBest || better(sum, wordBest) < 0)) wordBest = sum;
        }
        if (!wordBest) {
          all = null;
          break;
        }
        all = { tier: Math.max(all.tier, wordBest.tier), field: Math.max(all.field, wordBest.field), edits: all.edits + wordBest.edits };
      }
      if (all) offer(all);
    }
    if (nq) {
      if (e.name === nq || e.compactName === cq) offer({ tier: EXACT, field: 0, edits: 0 });
      else if (e.name.startsWith(nq) || e.compactName.startsWith(cq)) offer({ tier: STARTS, field: 0, edits: 0 });
      else if (cq.length >= 5 && e.compactName.includes(cq)) offer({ tier: PART, field: 0, edits: 0 });
    }
    // The old search: the whole query inside a field. Kept (4+ characters) so nothing it found goes missing.
    if (raw.length >= 4) {
      const f = e.lower.findIndex((text) => text.includes(raw));
      if (f >= 0) offer({ tier: PART, field: f, edits: 0 });
    }

    const hit = best as Hit | null;
    if (!hit) continue;
    const score = ((hit.tier * 3 + hit.field) * 64 + Math.min(hit.edits, 63)) * n + e.alpha;
    ranked.push({ r: { product: e.product, tier: TIER_NAMES[hit.tier], field: FIELD_NAMES[hit.field], edits: hit.edits }, score });
  }
  ranked.sort((a, b) => a.score - b.score);
  return ranked.map((x) => x.r);
}

/** strict = exact, starts, word and part matches (best first); typo = sound-alike and typo matches.
 *  An empty query returns the whole list in its own order. */
export function searchProducts(index: SearchIndex, query: string): SearchResult {
  if (!query.trim()) return { strict: index.products, typo: [] };
  const strict: Product[] = [];
  const typo: Product[] = [];
  for (const r of rankProducts(index, query)) (r.tier === "typo" ? typo : strict).push(r.product);
  return { strict, typo };
}
