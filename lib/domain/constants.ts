export const INCOTERMS = ["FOB", "CFR", "CIF"] as const;
export type Incoterm = (typeof INCOTERMS)[number];

/** Menyeragamkan variasi input ("CFR / CNF", "cnf", "C&F") menjadi kode Incoterm. */
export function normalizeIncoterm(raw?: string | null): Incoterm {
  const v = (raw ?? "").toUpperCase();
  if (v.includes("CIF")) return "CIF";
  if (v.includes("CFR") || v.includes("CNF") || v.includes("C&F")) return "CFR";
  return "FOB";
}

/**
 * Produk dikelompokkan menurut bentuk briket, bukan menurut pemakaian akhir:
 * pembeli memakai briket sesuai kebutuhan mereka sendiri.
 */
export const PRODUCT_LINES = {
  cube: "Cube briquettes",
  hexagonal: "Hexagonal briquettes",
  pillow: "Pillow briquettes",
  flat: "Flat briquettes",
  custom: "Custom shape",
} as const;
export type ProductLine = keyof typeof PRODUCT_LINES;

/**
 * "Cube 25 mm", "Hexagonal with centre hole", "Cube briquettes" → kunci bentuk.
 * Nilai lama ("Shisha Charcoal", "BBQ Charcoal", "shisha", "bbq") tetap dipetakan
 * supaya data yang sudah tersimpan tampil dengan label baru.
 */
export function normalizeProductLine(raw?: string | null): ProductLine {
  const v = (raw ?? "").toLowerCase();
  if (v.includes("hex") || v.includes("bbq")) return "hexagonal";
  if (v.includes("pillow")) return "pillow";
  if (v.includes("flat")) return "flat";
  if (v.includes("cube") || v.includes("shisha")) return "cube";
  return "custom";
}

/** Label bentuk untuk ditampilkan di portal dan ekspor CSV. */
export function productLabel(raw?: string | null): string {
  return PRODUCT_LINES[normalizeProductLine(raw)];
}

export const MILESTONE_CODES = {
  ON_BOARD: "M08_ON_BOARD_BL",
  ARRIVED: "M10_ARRIVED_PORT",
} as const;
