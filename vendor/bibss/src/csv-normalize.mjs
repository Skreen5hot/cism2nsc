import Papa from "../vendor/papaparse.mjs";
import { DIAG, DEFAULT_CONFIG } from "./types.mjs";

const BOM = "\uFEFF";
const QUOTE_CHAR = '"';

// §13 (C-027): a configured delimiter must be a non-empty string free of the characters
// Papa Parse cannot split on. Papa Parse silently ignores such a delimiter and auto-detects
// instead, so BIBSS rejects it rather than pass it through.
function invalidDelimiter(d) {
  return typeof d !== "string" || d === "" || /[\r\n"\uFEFF]/.test(d);
}

/**
 * Detect input format per §6.3.
 * @param {string} input
 * @returns {"csv"|"json"}
 */
export function detectFormat(input) {
  const first = input.trimStart()[0];
  return first === "{" || first === "[" ? "json" : "csv";
}

/**
 * Normalize a CSV string into uniform records per §7.1.1 and §7.1.2.
 * Emits BIBSS-001 on size excess, BIBSS-003 on row mismatch, BIBSS-005 on parse failure,
 * BIBSS-006 on a renamed header (C-029), BIBSS-010 when no delimiter was detected (C-027).
 * @param {string} input  raw CSV string (may contain BOM)
 * @param {Partial<import('./types.mjs').InferConfig>} [config]
 * @returns {{ records: Array<Record<string,unknown>>|null, diagnostics: import('./types.mjs').Diagnostic[],
 *   csv?: { delimiter: string, delimiterSource: "detected"|"fallback"|"configured", quoteChar: string,
 *           renamedHeaders: Array<{column: number, header: string, name: string}> } }}
 */
export function normalizeCSV(input, config) {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  /** @type {import('./types.mjs').Diagnostic[]} */
  const diagnostics = [];

  // BIBSS-001: byte-count warning (§6.1)
  const byteCount = new TextEncoder().encode(input).length;
  if (byteCount > cfg.maxSizeWarning) {
    diagnostics.push({
      level: "warning",
      code: DIAG.SIZE_WARNING,
      message: `Input size ${byteCount} bytes exceeds maxSizeWarning ${cfg.maxSizeWarning}`,
      context: { byteCount, maxSizeWarning: cfg.maxSizeWarning },
    });
  }

  // Strip BOM (§6.1)
  const stripped = input.startsWith(BOM) ? input.slice(1) : input;

  const configured = cfg.delimiter !== undefined;
  if (configured && invalidDelimiter(cfg.delimiter)) {
    diagnostics.push({
      level: "error",
      code: DIAG.CSV_PARSE_FAIL,
      message: "Invalid delimiter: it must be a non-empty string without CR, LF, a double quote or a BOM",
      context: { delimiter: cfg.delimiter },
    });
    return { records: null, diagnostics };
  }

  // Parse (§7.1.1). header: false (C-029): Papa Parse's own header handling splits the raw first
  // line on the delimiter without honouring quotes, and rewrites the input to rename duplicates.
  // That broke quoted duplicate headers, and skipped renaming after leading blank lines, so one
  // column silently overwrote another. BIBSS reads the header row itself (below).
  let result;
  try {
    result = Papa.parse(stripped, {
      header: false,
      dynamicTyping: false,
      skipEmptyLines: "greedy",
      ...(configured ? { delimiter: cfg.delimiter } : {}),
    });
  } catch (e) {
    diagnostics.push({
      level: "error",
      code: DIAG.CSV_PARSE_FAIL,
      message: String(e && e.message ? e.message : e),
    });
    return { records: null, diagnostics };
  }

  // BIBSS-005: non-recoverable parse errors → null.
  // Delimiter/UndetectableDelimiter is recoverable: Papa Parse falls back to comma and
  // continues parsing (reported as BIBSS-010 below). FieldMismatch is listed for safety;
  // with header: false the row-length check below reports mismatches as BIBSS-003.
  const fatalErrors = (result.errors || []).filter(
    (e) => e.type !== "FieldMismatch" && e.type !== "Delimiter"
  );
  if (fatalErrors.length > 0) {
    for (const err of fatalErrors) {
      diagnostics.push({
        level: "error",
        code: DIAG.CSV_PARSE_FAIL,
        message: err.message,
        context: { type: err.type, code: err.code, row: err.row },
      });
    }
    return { records: null, diagnostics };
  }

  // §7.1.1 (C-027): record the delimiter used, and whether it was detected, assumed or configured.
  const delimiter = result.meta.delimiter;
  const fellBack = !configured && (result.errors || []).some((e) => e.type === "Delimiter");
  const delimiterSource = configured ? "configured" : fellBack ? "fallback" : "detected";
  if (fellBack) {
    diagnostics.push({
      level: "warning",
      code: DIAG.CSV_DELIMITER_FALLBACK,
      message: `No delimiter detected; the input was read as ${JSON.stringify(delimiter)}-separated. ` +
        "A one-column file gives this too; otherwise set the delimiter option.",
      context: { delimiter },
    });
  }

  // §7.1.2 (C-029): the first non-empty row is the header. Each header is trimmed; one that repeats
  // an earlier name gets a suffix (a, a → a, a_1; a, a_1, a → a, a_1, a_1_1), and each rename is
  // reported as BIBSS-006 and recorded in renamedHeaders.
  const rows = result.data;
  const written = (rows[0] || []).map((h) => String(h).trim());
  const headers = [];
  const seen = new Map();
  const renamedHeaders = [];
  written.forEach((header, column) => {
    const n = seen.get(header) || 0;
    seen.set(header, n + 1);
    let name = n > 0 ? `${header}_${n}` : header;
    while (headers.includes(name)) name = `${name}_${n}`;
    headers.push(name);
    if (name !== header) renamedHeaders.push({ column, header, name });
  });
  for (const r of renamedHeaders.slice(0, 10)) {
    diagnostics.push({
      level: "warning",
      code: DIAG.KEY_COLLISION,
      message: `Header ${JSON.stringify(r.header)} in column ${r.column} repeats an earlier header; renamed ${JSON.stringify(r.name)}`,
      context: r,
    });
  }

  // Post-parse transforms + BIBSS-003 (§7.1.2)
  let mismatchEmitted = 0;
  const records = rows.slice(1).map((row, i) => {
    const out = {};
    // A row longer or shorter than the header is truncated or padded with null.
    const mismatch = row.length !== headers.length;

    headers.forEach((key, column) => {
      if (column < row.length) {
        let val = row[column];
        // (1) Trim strings
        if (typeof val === "string") val = val.trim();
        // (2) Empty string → null
        if (cfg.emptyStringAsNull && val === "") val = null;
        out[key] = val;
      } else {
        out[key] = null;
      }
    });

    if (mismatch && mismatchEmitted < 10) {
      diagnostics.push({
        level: "warning",
        code: DIAG.CSV_ROW_MISMATCH,
        message: `Row ${i} field count does not match header; adjusted to match`,
        context: { row: i },
      });
      mismatchEmitted++;
    }

    return out;
  });

  return {
    records,
    diagnostics,
    csv: { delimiter, delimiterSource, quoteChar: QUOTE_CHAR, renamedHeaders },
  };
}
