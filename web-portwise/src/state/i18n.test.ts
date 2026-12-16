import test from "node:test";
import assert from "node:assert/strict";
import { EN, VI } from "./translations";
import type { TranslationKey } from "./translations";
import { formatDurationLoc, interpolate, parseLocale, translate } from "./i18n";
import {
  txAlert,
  txBootStage,
  txCargo,
  txCustoms,
  txFacility,
  txGraphicsTier,
  txNavStatus,
  txScheduleStatus,
  txTruckStatus,
  txWeatherImpacts,
} from "./domainI18n";
import { FACILITIES } from "../data/facilities";
import { ALERTS } from "../data/port";

test("parseLocale normalizes valid locale strings and rejects unknown", () => {
  assert.equal(parseLocale("vi"), "vi");
  assert.equal(parseLocale("vi-VN"), "vi");
  assert.equal(parseLocale("EN-us"), "en");
  assert.equal(parseLocale("fr"), null);
  assert.equal(parseLocale(null), null);
});

test("interpolate replaces all named placeholders cleanly", () => {
  assert.equal(interpolate("Berth {n} · {count} active", { n: 3, count: 11 }), "Berth 3 · 11 active");
  assert.equal(interpolate("No placeholders", { x: 1 }), "No placeholders");
});

test("EN and VI dictionaries have 100% key and placeholder parity", () => {
  const enKeys = Object.keys(EN) as TranslationKey[];
  const viKeys = Object.keys(VI) as TranslationKey[];
  assert.deepEqual(viKeys.sort(), [...enKeys].sort(), "EN and VI must have identical keys");

  const placeholderRe = /\{(\w+)\}/g;
  for (const key of enKeys) {
    assert.ok(EN[key].trim().length > 0, `EN[${key}] must not be empty`);
    assert.ok(VI[key].trim().length > 0, `VI[${key}] must not be empty`);
    const enParams = Array.from(EN[key].matchAll(placeholderRe), (m) => m[1]).sort();
    const viParams = Array.from(VI[key].matchAll(placeholderRe), (m) => m[1]).sort();
    assert.deepEqual(viParams, enParams, `Placeholder mismatch for key "${key}"`);
  }
});

test("international maritime/port codes are preserved in Vietnamese translations", () => {
  assert.ok(translate("vi", "kpi.teuToday").includes("TEU"));
  assert.equal(translate("vi", "kpi.movesPerHour"), "moves/h");
  assert.equal(translate("vi", "vessel.imo"), "IMO");
  assert.equal(translate("vi", "vessel.eta"), "ETA");
  assert.equal(translate("vi", "vessel.etb"), "ETB");
  assert.equal(translate("vi", "vessel.etd"), "ETD");
  assert.equal(translate("vi", "ais.mmsi"), "MMSI");
  assert.equal(translate("vi", "ais.sog"), "SOG");
  assert.equal(translate("vi", "ais.cog"), "COG");
  assert.equal(translate("vi", "ais.hdg"), "HDG");
  assert.equal(translate("vi", "ais.rot"), "ROT");
  assert.equal(translate("vi", "shipment.cutOff"), "Cut-off");
  assert.equal(translate("vi", "sky.aqiUs"), "AQI (US)");
});

test("formatDurationLoc formats Vietnamese and English durations", () => {
  assert.equal(formatDurationLoc(42, "vi"), "42 giây");
  assert.equal(formatDurationLoc(42, "en"), "42 s");
  assert.equal(formatDurationLoc(720, "vi"), "12 phút");
  assert.equal(formatDurationLoc(5400, "vi"), "1 giờ 30 phút");
  assert.equal(formatDurationLoc(5400, "en"), "1 h 30 min");
});

test("all facilities and alerts translate cleanly to Vietnamese", () => {
  for (const f of FACILITIES) {
    const vi = txFacility(f, "vi");
    assert.ok(vi.name.length > 0);
    assert.ok(vi.summary.length > 0);
    assert.notEqual(vi.group, f.group, `Facility ${f.id} group "${f.group}" should be localized`);
    assert.notEqual(vi.summary, f.summary, `Facility ${f.id} summary should be localized`);
  }
  for (const a of ALERTS) {
    const vi = txAlert(a, "vi");
    assert.ok(vi.title.length > 0);
    assert.notEqual(vi.title, a.title, `Alert ${a.id} title should be localized`);
  }
});

test("dynamic truck, customs, cargo, AIS, schedule, graphics, boot and weather helpers localize properly", () => {
  assert.equal(txTruckStatus("Queued", "vi"), "Đang xếp hàng");
  assert.equal(txTruckStatus("Loading at STS-02", "vi"), "Đang xếp hàng tại STS-02");
  assert.equal(txTruckStatus("Grounding at B5", "vi"), "Đang hạ bãi tại B5");
  assert.equal(txTruckStatus("Loading at STS-02", "en"), "Loading at STS-02");

  assert.equal(txCustoms("Cleared", "vi"), "Đã thông quan");
  assert.equal(txCustoms("Inspection hold", "vi"), "Giữ kiểm hóa");
  assert.equal(txCargo("Frozen seafood", "vi"), "Thủy sản đông lạnh");
  assert.equal(txNavStatus(5, "Moored", "vi"), "Đã buộc dây tại cầu");
  assert.equal(txScheduleStatus("Discharging · 65%", "vi"), "Đang dỡ · 65%");
  assert.equal(txGraphicsTier("balanced", "vi").label, "Cân bằng");
  assert.equal(txBootStage("scene", "vi").label, "Cảng, khu hậu cần & lưu lượng eo biển");

  const stormImpacts = txWeatherImpacts(
    {
      kind: "storm",
      label: "Thunderstorm",
      tempC: 27,
      humidity: 90,
      windMs: 14,
      gustMs: 22,
      windDir: 200,
      rainMmH: 24,
      cloudCover: 95,
      visibilityKm: 0.8,
      aqi: 60,
      updatedAt: 0,
    },
    "vi",
  );
  assert.ok(stormImpacts.some((s) => s.title.includes("cẩu STS")));
});
