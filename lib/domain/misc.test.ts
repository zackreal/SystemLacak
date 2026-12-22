import { test } from "node:test";
import assert from "node:assert/strict";
import { formatSequence } from "./sequence";
import { normalizeIncoterm, normalizeProductLine } from "./constants";
import { escapeCsvCell } from "./csv";
import { formatDate, formatDateTime, fromWibInputValue, toWibInputValue } from "../format";

test("nomor urut 3 digit dan tetap benar setelah 999", () => {
  assert.equal(formatSequence("RFQ-2026", 5), "RFQ-2026-005");
  assert.equal(formatSequence("BC-2026", 1000), "BC-2026-1000");
});

test("Incoterm dinormalisasi", () => {
  assert.equal(normalizeIncoterm("CFR / CNF"), "CFR");
  assert.equal(normalizeIncoterm("cnf"), "CFR");
  assert.equal(normalizeIncoterm("CIF"), "CIF");
  assert.equal(normalizeIncoterm(undefined), "FOB");
});

test("lini produk dinormalisasi", () => {
  assert.equal(normalizeProductLine("Hexagonal with centre hole"), "hexagonal");
  assert.equal(normalizeProductLine("Cube 25 mm"), "cube");
  assert.equal(normalizeProductLine("Something else (see notes)"), "custom");
  // nilai lama tetap terbaca
  assert.equal(normalizeProductLine("BBQ Charcoal"), "hexagonal");
  assert.equal(normalizeProductLine("shisha"), "cube");
});

test("CSV menetralkan formula dan meng-escape kutip", () => {
  assert.equal(escapeCsvCell("=HYPERLINK(\"x\")"), `"'=HYPERLINK(""x"")"`);
  assert.equal(escapeCsvCell("Al-Baraka"), `"Al-Baraka"`);
  assert.equal(escapeCsvCell(null), `""`);
});

test("format tanggal memakai WIB secara eksplisit", () => {
  // 2026-12-07 20:00 UTC = 2026-12-08 03:00 WIB
  assert.equal(formatDate("2026-12-07T20:00:00Z"), "08 Dec 2026");
  assert.equal(formatDateTime("2026-12-07T20:00:00Z"), "08 Dec 2026, 03:00 WIB");
});

test("input datetime-local WIB bolak-balik ke UTC", () => {
  const utc = new Date("2026-12-07T02:30:00Z");
  assert.equal(toWibInputValue(utc), "2026-12-07T09:30");
  assert.equal(fromWibInputValue("2026-12-07T09:30").toISOString(), "2026-12-07T02:30:00.000Z");
});
