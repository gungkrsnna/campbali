/**
 * Editor markers: in the admin's visual editor, every dictionary text carries its path
 * (e.g. "home.titleLead") in invisible characters, so the editor can tell which text on
 * the page is which without any component knowing about the editor.
 *
 *   OPEN + path (base-4 digits) + MID + text + CLOSE
 *
 * Markers are only added in Draft Mode (the editor), so they never reach normal visitors.
 * In the editor they stay in the page: they are invisible, and leaving the DOM untouched
 * keeps React's hydration intact.
 */

export const OPEN = "⁣"; // invisible separator
export const MID = "⁤"; // invisible plus
export const CLOSE = "⁡"; // function application
const DIGITS = ["​", "‌", "‍", "⁢"]; // zero-width space / non-joiner / joiner, invisible times

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function encodePath(path: string) {
  let out = "";
  for (const byte of encoder.encode(path)) for (let shift = 6; shift >= 0; shift -= 2) out += DIGITS[(byte >> shift) & 3];
  return out;
}

function decodePath(encoded: string) {
  const bytes: number[] = [];
  for (let i = 0; i + 3 < encoded.length; i += 4) {
    let byte = 0;
    for (let j = 0; j < 4; j++) byte = (byte << 2) | DIGITS.indexOf(encoded[i + j]);
    bytes.push(byte);
  }
  return decoder.decode(new Uint8Array(bytes));
}

export const markText = (path: string, text: string) => `${OPEN}${encodePath(path)}${MID}${text}${CLOSE}`;

/**
 * Marks every string in a dictionary with its path. `skip` lists paths whose texts are
 * managed elsewhere in the admin (e.g. the timeline, which comes from Milestones).
 */
export function markDictionary<T>(value: T, skip: string[] = [], path = ""): T {
  if (skip.includes(path)) return value;
  if (typeof value === "string") return markText(path, value) as T;
  if (Array.isArray(value)) return value.map((item, i) => markDictionary(item, skip, `${path}.${i}`)) as T;
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, markDictionary(child, skip, path ? `${path}.${key}` : key)]),
    ) as T;
  return value;
}

export type Segment = string | { path: string; text: string };

const pattern = new RegExp(`${OPEN}([${DIGITS.join("")}]*)${MID}([^${CLOSE}]*)${CLOSE}`, "g");

export const hasMarkers = (text: string) => text.includes(OPEN);

/** Splits marked text into plain parts and marked parts. */
export function parseMarked(text: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) segments.push(text.slice(last, match.index));
    segments.push({ path: decodePath(match[1]), text: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push(text.slice(last));
  return segments;
}

/** The same text with all markers removed. */
export const stripMarkers = (text: string) => text.replace(pattern, "$2");

/** Marked texts in a string, with where each visible text starts and ends (markers excluded). */
export function findMarked(text: string): { path: string; text: string; start: number; end: number }[] {
  return [...text.matchAll(pattern)].map((match) => {
    const end = match.index + match[0].length - CLOSE.length;
    return { path: decodePath(match[1]), text: match[2], start: end - match[2].length, end };
  });
}

/** Replaces the visible text of the given paths, keeping the markers in place. */
export function replaceMarked(text: string, values: Map<string, string>): string {
  return text.replace(pattern, (whole, encoded: string) => {
    const value = values.get(decodePath(encoded));
    return value === undefined ? whole : `${OPEN}${encoded}${MID}${value}${CLOSE}`;
  });
}
