// Admins can pick an exact shade (stored as hex, e.g. "#1A1A1A"). Customers
// should see a friendly name ("Black", "Navy Blue"), so hex values are mapped
// to the nearest named colour. Names typed by the admin are shown as-is.

const PALETTE: [string, string][] = [
  ["Black", "#000000"], ["Jet Black", "#1C1C1C"], ["Charcoal", "#36454F"],
  ["Dark Grey", "#555555"], ["Grey", "#808080"], ["Silver", "#C0C0C0"],
  ["Light Grey", "#D3D3D3"], ["White", "#FFFFFF"], ["Off White", "#FAF9F6"],
  ["Ivory", "#FFFFF0"], ["Cream", "#FFFDD0"], ["Beige", "#F5F5DC"],
  ["Red", "#FF0000"], ["Dark Red", "#8B0000"], ["Maroon", "#800000"],
  ["Wine", "#722F37"], ["Crimson", "#DC143C"], ["Rust", "#B7410E"],
  ["Pink", "#FFC0CB"], ["Light Pink", "#FFB6C1"], ["Hot Pink", "#FF69B4"],
  ["Rani Pink", "#E0218A"], ["Magenta", "#C2185B"], ["Peach", "#FFDAB9"],
  ["Coral", "#FF7F50"], ["Orange", "#FFA500"], ["Dark Orange", "#FF8C00"],
  ["Mustard", "#E1AD01"], ["Yellow", "#FFFF00"], ["Light Yellow", "#FFFFE0"],
  ["Gold", "#D4AF37"], ["Brown", "#8B4513"], ["Dark Brown", "#5C4033"],
  ["Tan", "#D2B48C"], ["Copper", "#B87333"], ["Olive", "#808000"],
  ["Green", "#008000"], ["Dark Green", "#006400"], ["Bottle Green", "#006A4E"],
  ["Light Green", "#90EE90"], ["Mint", "#98FF98"], ["Lime", "#32CD32"],
  ["Teal", "#008080"], ["Turquoise", "#40E0D0"], ["Sky Blue", "#87CEEB"],
  ["Light Blue", "#ADD8E6"], ["Blue", "#0000FF"], ["Royal Blue", "#4169E1"],
  ["Dark Blue", "#00008B"], ["Navy Blue", "#000080"], ["Purple", "#800080"],
  ["Dark Purple", "#4B0150"], ["Lavender", "#E6E6FA"], ["Lilac", "#C8A2C8"],
  ["Violet", "#8F00FF"],
];

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

function toRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const PALETTE_RGB = PALETTE.map(([name, hex]) => [name, toRgb(hex)] as const);
const cache = new Map<string, string>();

/** Friendly colour name for display. Hex → nearest named colour; names pass through. */
export function colorName(value?: string | null): string {
  if (!value) return "";
  const v = value.trim();
  if (!HEX_RE.test(v)) return v;
  const key = v.toUpperCase();
  const hit = cache.get(key);
  if (hit) return hit;

  const [r, g, b] = toRgb(v);
  let best = PALETTE_RGB[0][0];
  let bestDist = Infinity;
  for (const [name, [pr, pg, pb]] of PALETTE_RGB) {
    // "redmean" weighted distance — closer to perceived difference than plain RGB.
    const rm = (r + pr) / 2;
    const dr = r - pr, dg = g - pg, db = b - pb;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestDist) { bestDist = d; best = name; }
  }
  cache.set(key, best);
  return best;
}
