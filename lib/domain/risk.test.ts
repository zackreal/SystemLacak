import { test } from "node:test";
import assert from "node:assert/strict";
import { computeRisk, etaSlipDays, maxRisk } from "./risk";

const d = (s: string) => new Date(s);
const base = { etaInitial: d("2027-01-10T00:00:00Z"), etaCurrent: d("2027-01-10T00:00:00Z"), openIssueSeverities: [] as string[], isDelayFlagged: false };

test("hijau bila ETA tidak bergeser dan tidak ada kendala", () => {
  assert.equal(computeRisk(base), "green");
});

test("ETA mundur 3 hari masih hijau, 4 hari kuning, 8 hari merah", () => {
  assert.equal(computeRisk({ ...base, etaCurrent: d("2027-01-13T00:00:00Z") }), "green");
  assert.equal(computeRisk({ ...base, etaCurrent: d("2027-01-14T00:00:00Z") }), "yellow");
  assert.equal(computeRisk({ ...base, etaCurrent: d("2027-01-18T00:00:00Z") }), "red");
});

test("issue medium tidak pernah menurunkan order merah", () => {
  assert.equal(computeRisk({ ...base, etaCurrent: d("2027-01-20T00:00:00Z"), openIssueSeverities: ["medium"] }), "red");
});

test("issue high selalu merah walau ETA tepat", () => {
  assert.equal(computeRisk({ ...base, openIssueSeverities: ["low", "high"] }), "red");
});

test("tandai terlambat menaikkan hijau ke kuning dan bisa dimatikan", () => {
  assert.equal(computeRisk({ ...base, isDelayFlagged: true }), "yellow");
  assert.equal(computeRisk({ ...base, isDelayFlagged: false }), "green");
});

test("ETA maju (lebih cepat) tidak dianggap berisiko", () => {
  assert.equal(etaSlipDays(base.etaInitial, d("2027-01-05T00:00:00Z")), -5);
  assert.equal(computeRisk({ ...base, etaCurrent: d("2027-01-05T00:00:00Z") }), "green");
});

test("maxRisk memilih level tertinggi", () => {
  assert.equal(maxRisk("yellow", "green"), "yellow");
  assert.equal(maxRisk("yellow", "red"), "red");
});
