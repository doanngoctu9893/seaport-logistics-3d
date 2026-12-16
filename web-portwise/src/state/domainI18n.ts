import type { Facility, FacilityGroup } from "../data/facilities";
import type { ShipClass, ShipClassMeta } from "../data/shipClasses";
import type { CargoLine, StorageProfile, StorageZone } from "../data/storage";
import type { Alert, BlockCategory, Container } from "../data/types";
import type { Impact, WeatherKind, WeatherState } from "./environment";
import { CRANE_GUST_LIMIT, craneHoldReason, weatherImpacts } from "./environment";
import type { GraphicsTier } from "./graphics";
import type { BootStage } from "./boot";
import type { Locale } from "./i18n";
import { formatDurationLoc, formatNumber, translate } from "./i18n";

/* ------------------------------------------------------------------ */
/* Facilities                                                          */
/* ------------------------------------------------------------------ */

interface FacilityCopy {
  name: string;
  short: string;
  summary: string;
  utilLabel?: string;
  stats: Array<{ k: string; v: string }>;
}

const FACILITY_VI: Record<string, FacilityCopy> = {
  "rail-icd": {
    name: "Ga đường sắt trung chuyển Tuas ITH",
    short: "Ga đường sắt ITH",
    summary: "Tuyến tàu sắt trung chuyển giữa Pasir Panjang và Tuas Mega Port. Hai cẩu giàn RMG làm hàng trực tiếp trên hai tuyến đường ray cạnh nhau.",
    utilLabel: "tỷ lệ khai thác ray",
    stats: [
      { k: "Cẩu RMG", v: "2 đang hoạt động" },
      { k: "Chuyến/ngày", v: "6 cặp chuyến · mỗi tàu 32 TEU" },
      { k: "Tuyến đích", v: "Tuas Mega Port" },
      { k: "Thời gian hành trình", v: "25 phút" },
    ],
  },
  cfs: {
    name: "Kho gom hàng lẻ Seastar CFS",
    short: "Seastar CFS",
    summary: "Kho tách container hàng lẻ LCL nhập khẩu và đóng gom hàng xuất khẩu ngay sát cổng cảng. 12 cửa dock nhận/trả hàng liên tục.",
    utilLabel: "cửa dock đang làm việc",
    stats: [
      { k: "Diện tích sàn", v: "18.000 m²" },
      { k: "Cửa dock", v: "12 cửa (10 đang hoạt động)" },
      { k: "Thời gian xử lý LCL", v: "4,5 giờ" },
      { k: "Cut-off hàng xuất", v: "16:00 hàng ngày" },
    ],
  },
  bonded: {
    name: "Kho ngoại quan FTZ Pasir Panjang",
    short: "Kho ngoại quan FTZ",
    summary: "Khu lưu kho miễn thuế trong khu thương mại tự do FTZ, phục vụ hàng trung chuyển, đóng gói lại và giữ hàng chờ thông quan. Giám sát hải quan 24/7.",
    utilLabel: "sức chứa kho",
    stats: [
      { k: "Sức chứa", v: "9.600 pallet" },
      { k: "Lưu kho trung bình", v: "11 ngày" },
      { k: "Chế độ thuế", v: "Tạm hoãn thuế & GST" },
      { k: "An ninh", v: "Rào kín · CCTV" },
    ],
  },
  "cold-hub": {
    name: "Trung tâm chuỗi lạnh Jurong",
    short: "Chuỗi lạnh",
    summary: "6 phòng lạnh bảo quản từ −25 °C đến +4 °C cho thủy sản, thực phẩm và dược phẩm. Phía sau có 24 ổ cắm container Reefer cùng sàn cross-dock kín nhiệt.",
    utilLabel: "công suất kho lạnh",
    stats: [
      { k: "Dải nhiệt độ", v: "−25 °C … +4 °C" },
      { k: "Phòng lạnh", v: "6 (tất cả ổn định)" },
      { k: "Ổ cắm Reefer", v: "24 (19 đang cấp điện)" },
      { k: "Tiêu chuẩn", v: "HACCP · GDP dược phẩm" },
    ],
  },
  customs: {
    name: "Trạm kiểm tra & soi chiếu Hải quan ICA",
    short: "Hải quan ICA",
    summary: "Làn soi chiếu X-ray nguyên container cho hàng có rủi ro cao cùng mái che kiểm hóa thực tế. Miễn phí kiểm tra trực tiếp cho container được chỉ định.",
    utilLabel: "lưu lượng làn soi",
    stats: [
      { k: "Tốc độ soi X-ray", v: "1 xe / 70 giây" },
      { k: "Thời gian chờ TB", v: "6 phút" },
      { k: "Tỷ lệ kiểm hóa hôm nay", v: "3,4% lượng qua cổng" },
      { k: "Số làn kiểm tra", v: "2 làn" },
    ],
  },
  staging: {
    name: "Bãi đệm điều phối xe đầu kéo",
    short: "Bãi đệm xe",
    summary: "110 vị trí đỗ chờ cho xe đầu kéo trước khung giờ vào cổng theo lịch Portnet, giúp giảm ùn tắc trên trục PSA Avenue.",
    utilLabel: "vị trí đang đỗ",
    stats: [
      { k: "Số vị trí đỗ", v: "110" },
      { k: "Đang chờ gọi cổng", v: "82 xe" },
      { k: "Thời gian chờ TB", v: "14 phút" },
      { k: "Gọi xe vào cổng", v: "Lịch hẹn Portnet" },
    ],
  },
  "truck-stop": {
    name: "Trạm nhiên liệu & dịch vụ PSA Avenue",
    short: "Trạm dầu & LNG",
    summary: "Mái che tiếp nhiên liệu diesel và LNG, cân điện tử và khu nghỉ tài xế ngay giao lộ vào cảng.",
    utilLabel: "trụ bơm đang hoạt động",
    stats: [
      { k: "Trụ bơm", v: "6 Diesel · 4 LNG" },
      { k: "Cân xe", v: "2 bàn cân (80 tấn)" },
      { k: "Thời gian hoạt động", v: "24/7" },
    ],
  },
  "seastar-dc": {
    name: "Trung tâm phân phối Seastar Logistics",
    short: "Trung tâm PP Seastar",
    summary: "Kho phân phối khu vực của Seastar Lines rộng 62.000 m² với hệ thống điện mặt trời áp mái, 24 cửa dock hoạt động cả ngày và khu hoàn tất đơn hàng thương mại điện tử.",
    utilLabel: "tỷ lệ lấp đầy",
    stats: [
      { k: "Diện tích sàn", v: "62.000 m²" },
      { k: "Cửa dock", v: "24 (18 đang bốc xếp)" },
      { k: "Điện mặt trời mái", v: "4,2 MWp" },
      { k: "Đơn hàng xuất hôm nay", v: "18.420" },
    ],
  },
  mnr: {
    name: "Depot vỏ rỗng & xưởng M&R container",
    short: "Depot M&R",
    summary: "Bãi tập kết vỏ rỗng, xưởng hàn sửa kết cấu, 4 khoang rửa áp lực cao và khu chạy thử PTI cho container Reefer trước khi cấp rỗng đóng hàng.",
    utilLabel: "sức chứa depot",
    stats: [
      { k: "Vỏ rỗng tồn bãi", v: "2.940 TEU" },
      { k: "Xưởng sửa chữa", v: "6 khoang (đang dùng 5)" },
      { k: "Khoang PTI Reefer", v: "12" },
      { k: "Thời gian quay vòng", v: "18 giờ" },
    ],
  },
  electronics: {
    name: "Nhà máy vi điện tử Merlion Microelectronics",
    short: "Merlion Micro",
    summary: "Cơ sở đóng gói và kiểm thử linh kiện bán dẫn. Nhận wafer nhập khẩu qua cầu cảng và xuất container hàng giá trị cao đi châu Âu, Bắc Mỹ.",
    utilLabel: "công suất dây chuyền",
    stats: [
      { k: "Xuất khẩu/tuần", v: "48 TEU" },
      { k: "Phòng sạch", v: "ISO Class 5" },
      { k: "Ca làm việc", v: "3 ca (24/7)" },
    ],
  },
  garments: {
    name: "Nhà máy đóng gói dược phẩm Straits Pharma",
    short: "Straits Pharma",
    summary: "Cơ sở đóng gói hoàn thiện dược phẩm và cung ứng vật tư y tế xuất khẩu theo tuyến vận tải lạnh qua container Reefer.",
    utilLabel: "công suất dây chuyền",
    stats: [
      { k: "Xuất khẩu/tuần", v: "32 TEU (chủ yếu Reefer)" },
      { k: "Chứng nhận", v: "EU GMP · HSA" },
      { k: "Ca làm việc", v: "2 ca" },
    ],
  },
  seafood: {
    name: "Nhà máy thực phẩm Lion City Foods",
    short: "Lion City Foods",
    summary: "Nhà máy chế biến và cấp đông thủy sản. Container Reefer xuất xưởng trực tiếp từ bãi lạnh của nhà máy ra Gate A.",
    utilLabel: "công suất nhà máy",
    stats: [
      { k: "Xuất khẩu/tuần", v: "64 TEU (Reefer)" },
      { k: "Kho cấp đông sâu", v: "−28 °C" },
      { k: "Xe lạnh chạy tuyến", v: "14 xe/ngày" },
    ],
  },
  steel: {
    name: "Nhà máy thép Jurong Steel Works",
    short: "Thép Jurong",
    summary: "Nhà máy cán thép sử dụng lò hồ quang điện. Nhập phế liệu từ các cầu hàng rời và xuất thép cuộn ra cảng hoặc bằng sà lan.",
    utilLabel: "tải lò luyện",
    stats: [
      { k: "Sản lượng", v: "1.450 tấn/ngày" },
      { k: "Nhiệt độ lò", v: "1.580 °C" },
      { k: "Vận chuyển", v: "Xe đầu kéo sàn phẳng + sà lan" },
    ],
  },
  grain: {
    name: "Nhà máy bột mì & Silo Straits Flour",
    short: "Silo Straits Flour",
    summary: "8 silo bê tông sức chứa 40.000 tấn cùng tháp xay nghiền, tiếp nhận lúa mì từ cầu hàng rời và đóng bao xuất khẩu.",
    utilLabel: "mức đầy silo",
    stats: [
      { k: "Sức chứa silo", v: "40.000 tấn (8 silo)" },
      { k: "Công suất xay", v: "600 tấn/ngày" },
      { k: "Mặt hàng", v: "Lúa mì · bột mì đóng bao" },
    ],
  },
  fuel: {
    name: "Kho cảng nhiên liệu hàng hải Pasir Panjang",
    short: "Kho xăng dầu cảng",
    summary: "Cụm bồn chứa nhiên liệu hàng hải phục vụ cấp dầu (bunkering) cho tàu cập cầu và tàu neo tại khu neo phía Tây. Một tàu dầu đang nhận hàng tại cầu cảng.",
    utilLabel: "tổng tồn kho bồn",
    stats: [
      { k: "Sức chứa bồn", v: "186.000 m³ (11 bồn)" },
      { k: "Cầu xuất tàu dầu", v: "1 đang bơm (STRAITS SPIRIT)" },
      { k: "Chủng loại", v: "VLSFO 0,5% · MGO · Diesel" },
    ],
  },
};

export function txFacility(f: Facility, locale: Locale): { name: string; short: string; group: string; summary: string; utilLabel?: string; stats: Array<[string, string]> } {
  const group = txFacilityGroup(f.group, locale);
  if (locale === "en") return { name: f.name, short: f.short, group, summary: f.summary, utilLabel: f.utilLabel, stats: f.stats };
  const vi = FACILITY_VI[f.id];
  if (!vi) return { name: f.name, short: f.short, group, summary: f.summary, utilLabel: f.utilLabel, stats: f.stats };
  return {
    name: vi.name,
    short: vi.short,
    group,
    summary: vi.summary,
    utilLabel: vi.utilLabel ?? f.utilLabel,
    stats: vi.stats.map((s) => [s.k, s.v] as [string, string]),
  };
}

export function txFacilityGroup(g: FacilityGroup, locale: Locale): string {
  const map: Record<FacilityGroup, string> = {
    Intermodal: translate(locale, "logistics.groupIntermodal"),
    Warehousing: translate(locale, "logistics.groupWarehousing"),
    "Customs & services": translate(locale, "logistics.groupGate"),
    "Industry & energy": translate(locale, "logistics.groupIndustry"),
  };
  return map[g] ?? g;
}

/* ------------------------------------------------------------------ */
/* Alerts                                                              */
/* ------------------------------------------------------------------ */

const ALERT_VI: Record<string, { title: string; detail: string }> = {
  "al-wind": {
    title: "Mưa dông Sumatra 14 m/s – STS-04 tạm dừng",
    detail: "Cơn dông Sumatra quét qua eo biển với gió giật vượt ngưỡng an toàn 13 m/s. STS-04 đã nâng cần và chờ gió giảm.",
  },
  "al-gate": {
    title: "Ùn tắc Gate B · chờ 18 phút",
    detail: "3 xe đầu kéo đang xếp hàng tại làn vào Gate B. Đề xuất điều tiết sang Gate A.",
  },
  "al-late": {
    title: "MV ORIENT LOTUS đến trễ 40 phút",
    detail: "Tàu đang chờ tại Khu neo phía Tây, ETB mới 09:50. Cầu 3 và cẩu STS-05 đang trực sẵn.",
  },
  "al-block": {
    title: "Block B5 gần đầy · 92%",
    detail: "Đề xuất điều hướng container hàng nhập từ SEASTAR 07 sang Block C1.",
  },
  "al-maint": {
    title: "Cầu 4 sửa đệm va đến 13:00",
    detail: "STS-06 đang dừng đỗ. JAKARTA EXPRESS giữ nguyên khung giờ cập cầu 15:30.",
  },
  "al-merlion": {
    title: "MERLION STAR hoàn tất dỡ hàng",
    detail: "Đã dỡ 620/620 TEU. Đang xếp hàng xuất, dự kiến rời cầu 09:51.",
  },
};

export function txBerthBookingLabel(label: string, locale: Locale): string {
  if (locale === "en") return label;
  if (label === "Fender repair") return "Sửa đệm va";
  return label;
}

export function txAlert(a: Alert, locale: Locale): { title: string; detail: string; time: string } {
  if (locale === "en") return { title: a.title, detail: a.detail, time: a.time };
  const time = a.time === "Now" ? "Hiện tại" : a.time;
  if (a.id === "wx-hold") {
    const mGust = /gusts\s*([\d.]+)\s*m\/s/.exec(a.detail);
    const isWindAndLightning = a.detail.includes("Wind & lightning");
    const detail = isWindAndLightning && mGust
      ? `Tạm dừng do gió & sét · gió giật ${mGust[1]} m/s. Toàn bộ cẩu STS đã nâng cần.`
      : mGust
        ? `Tạm dừng do gió mạnh · gió giật ${mGust[1]} m/s. Toàn bộ cẩu STS đã nâng cần.`
        : "Tạm dừng do cảnh báo sét. Toàn bộ cẩu STS đã nâng cần.";
    return { title: "Tạm dừng do thời tiết – toàn bộ cẩu STS ngừng hoạt động", detail, time };
  }
  if (a.id === "wx-rain") {
    const labelEn = a.title.split(" – ")[0] ?? "Rain";
    return {
      title: `${txWeatherLabel(labelEn, locale)} – năng suất cẩu giảm −15%`,
      detail: "Khóa gù (twistlock) trơn ướt làm chậm mỗi chu kỳ cẩu.",
      time,
    };
  }
  if (a.id === "wx-fog") {
    const mVis = /visibility\s*([\d.]+)\s*km/.exec(a.title);
    return {
      title: `Sương mù – tầm nhìn ${mVis ? mVis[1] : "< 1"} km`,
      detail: "Hoa tiêu dẫn tàu hỗ trợ bằng radar VTS.",
      time,
    };
  }
  if (a.id === "wx-haze") {
    const mAqi = /AQI\s*(\d+)/.exec(a.title);
    return {
      title: `Mù khô – AQI ${mAqi ? mAqi[1] : "100+"}`,
      detail: "Khuyến nghị khẩu trang N95 cho nhân sự làm việc ngoài trời.",
      time,
    };
  }
  const vi = ALERT_VI[a.id];
  if (!vi) return { title: a.title, detail: a.detail, time };
  return { title: vi.title, detail: vi.detail, time };
}

/* ------------------------------------------------------------------ */
/* Weather, Crane Reasons & Environmental Impacts                      */
/* ------------------------------------------------------------------ */

export function txWeatherKind(kind: WeatherKind, locale: Locale): string {
  const map: Record<WeatherKind, string> = {
    clear: translate(locale, "sky.clear"),
    cloudy: translate(locale, "sky.cloudy"),
    rain: translate(locale, "sky.rainKind"),
    storm: translate(locale, "sky.storm"),
    fog: translate(locale, "sky.fog"),
    haze: translate(locale, "sky.haze"),
  };
  return map[kind];
}

export function txWeatherLabel(label: string, locale: Locale): string {
  if (locale === "en") return label;
  const exact: Record<string, string> = {
    Clear: "Quang mây",
    "Mainly clear": "Trời quang",
    "Partly cloudy": "Ít mây",
    Overcast: "Nhiều mây",
    Fog: "Sương mù",
    "Rime fog": "Sương mù dày",
    Drizzle: "Mưa phùn",
    "Freezing drizzle": "Mưa phùn lạnh",
    Rain: "Mưa",
    "Light rain": "Mưa nhỏ",
    "Heavy rain": "Mưa lớn",
    "Rain showers": "Mưa rào",
    "Heavy showers": "Mưa rào lớn",
    Thunderstorm: "Dông bão",
    Squall: "Mưa dông giật",
    Haze: "Mù khô",
    "Haze · overcast": "Mù khô · nhiều mây",
    Snow: "Tuyết",
  };
  return exact[label] ?? label;
}

export function txCraneReason(reason: string | undefined, locale: Locale): string {
  if (!reason) return translate(locale, "crane.idle");
  if (locale === "en") return reason;
  if (reason === "Idle") return "Đang chờ";
  if (reason === "Squall stop") return "Dừng do gió giật";
  if (reason === "Awaiting vessel") return "Chờ tàu cập cầu";
  if (reason === "Berth maintenance") return "Bảo trì cầu bến";
  if (reason === "Cargo complete") return "Hoàn tất làm hàng";
  if (reason === "Vessel unberthing") return "Tàu đang rời cầu";
  if (reason === "Weather hold") return "Tạm dừng do thời tiết";
  if (reason === "Lightning hold") return "Tạm dừng do sét";
  const nextM = /^Next:\s*(.+)$/.exec(reason);
  if (nextM) return `Tàu kế tiếp: ${nextM[1]}`;
  const gustM = /^Wind & lightning hold · gusts (.+)$/.exec(reason);
  if (gustM) return `Tạm dừng do gió & sét · gió giật ${gustM[1]}`;
  const windHoldM = /^Wind hold · gusts (.+)$/.exec(reason);
  if (windHoldM) return `Tạm dừng do gió · gió giật ${windHoldM[1]}`;
  const windM = /^Wind hold\s*\((.+)\)$/.exec(reason);
  if (windM) return `Tạm dừng do gió (${windM[1]})`;
  return reason;
}

const f1Loc = (v: number, locale: Locale): string =>
  v.toLocaleString(locale === "vi" ? "vi-VN" : "en-US", { maximumFractionDigits: 1, minimumFractionDigits: v < 10 ? 1 : 0 });

export function txWeatherImpacts(w: WeatherState, locale: Locale): Impact[] {
  if (locale === "en") return weatherImpacts(w);
  const out: Impact[] = [];
  const hold = craneHoldReason(w);
  if (hold) {
    out.push({
      tone: "brick",
      title: "Toàn bộ cẩu STS tạm dừng",
      detail:
        w.gustMs >= CRANE_GUST_LIMIT
          ? `Gió giật ${f1Loc(w.gustMs, locale)} m/s vượt ngưỡng ${CRANE_GUST_LIMIT} m/s. Cần cẩu đã nâng, khóa ngáng cẩu.`
          : "Có sét trong khu vực. Cần cẩu giữ ở trạng thái nâng đến 15 phút sau tia sét cuối.",
    });
  }
  if (w.kind === "storm") {
    out.push({ tone: "brick", title: "Quy trình cảnh báo sét", detail: "Tổ chằng buộc và nhân sự cầu tàu rút vào vị trí trú ẩn; tạm dừng kiểm tra Reefer." });
    out.push({ tone: "amber", title: "Tạm hoãn hoa tiêu lên tàu", detail: "Hoa tiêu MPA tạm chờ tại khu đón trả phía Tây. Tàu đến neo chờ ngoài luồng." });
  }
  if (w.kind === "rain") {
    out.push({ tone: "amber", title: "Năng suất cẩu giảm −15%", detail: "Khóa gù ướt và nước mưa trên kính cabin làm chậm mỗi chu kỳ cẩu." });
    out.push({ tone: "slate", title: "Giới hạn tốc độ bãi 15 km/h", detail: "Áp dụng tốc độ trời mưa cho xe đầu kéo ITV trong khu vực cảng." });
  }
  if (w.kind === "fog") {
    out.push({ tone: "amber", title: "Tầm nhìn hạn chế", detail: `Tầm nhìn ${f1Loc(w.visibilityKm, locale)} km. Hoa tiêu dẫn tàu bằng radar VTS, phát tín hiệu sương mù.` });
    out.push({ tone: "amber", title: "Năng suất cẩu giảm −7%", detail: "Tài xế cẩu giảm tốc ở tầm với xa do tầm nhìn thấp." });
  }
  if ((w.aqi ?? 0) > 100) {
    out.push({ tone: "amber", title: `Mù khô · AQI ${Math.round(w.aqi ?? 0)}`, detail: "Không khí kém. Khuyến nghị đeo khẩu trang N95 và rút ngắn ca ngoài trời." });
  }
  if (!out.length) {
    out.push({
      tone: "moss",
      title: "Mọi hoạt động bình thường",
      detail: `Gió ${f1Loc(w.windMs, locale)} m/s, tầm nhìn ${f1Loc(Math.min(w.visibilityKm, 20), locale)} km. Trong ngưỡng khai thác cẩu và hoa tiêu.`,
    });
  }
  return out;
}

export function txAqiLabel(aqi: number, locale: Locale): string {
  if (aqi <= 50) return translate(locale, "sky.aqiGood");
  if (aqi <= 100) return translate(locale, "sky.aqiModerate");
  if (aqi <= 150) return translate(locale, "sky.aqiUsg");
  if (aqi <= 200) return translate(locale, "sky.aqiUnhealthy");
  if (aqi <= 300) return translate(locale, "sky.aqiVeryUnhealthy");
  return translate(locale, "sky.aqiHazardous");
}

/* ------------------------------------------------------------------ */
/* Trucks & Logistics Live Lines                                       */
/* ------------------------------------------------------------------ */

export function txTruckStatus(status: string, locale: Locale): string {
  if (locale === "en") return status;
  const exact: Record<string, string> = {
    Queued: "Đang xếp hàng",
    "Called from staging": "Đã gọi từ bãi đệm",
    Arriving: "Đang vào cổng",
    Entering: "Đang qua cổng",
    Handling: "Đang xếp dỡ",
    Exiting: "Đang ra cổng",
    Departed: "Đã rời cảng",
    "To yard": "Đang vào bãi",
    "Back to crane": "Quay lại cẩu STS",
    "Back to yard": "Quay lại bãi",
    "Back to terminal": "Quay lại cảng",
    "Entering Gate A": "Đang vào Gate A",
    "—": "—",
  };
  if (exact[status]) return exact[status];

  const loadAt = /^Loading at (.+)$/.exec(status);
  if (loadAt) return `Đang xếp hàng tại ${loadAt[1]}`;
  const unloadAt = /^Unloading at (.+)$/.exec(status);
  if (unloadAt) return `Đang dỡ hàng tại ${unloadAt[1]}`;
  const groundAt = /^Grounding at (.+)$/.exec(status);
  if (groundAt) return `Đang hạ bãi tại ${groundAt[1]}`;
  const pickAt = /^Picking at (.+)$/.exec(status);
  if (pickAt) return `Đang lấy hàng tại ${pickAt[1]}`;
  const deliverTo = /^Delivering to (.+)$/.exec(status);
  if (deliverTo) return `Đang giao đến ${deliverTo[1]}`;
  const toTarget = /^To (.+)$/.exec(status);
  if (toTarget) return `Đang đi đến ${toTarget[1]}`;
  return status;
}

export function txTruckTrip(trip: string | undefined, locale: Locale): string {
  if (!trip) return "";
  if (locale === "en") return trip;
  return trip.replace(/^Terminal ⇄ /, "Cảng ⇄ ");
}

export function txTrainLine(label: string, locale: Locale): string {
  if (locale === "en") return label;
  const arr = /^Train (\S+) arriving · (.+)$/.exec(label);
  if (arr) return `Tàu ${arr[1]} đang vào ga · ${txDurationFragment(arr[2], locale)}`;
  const unl = /^Unloading (\d+)\/(\d+) boxes$/.exec(label);
  if (unl) return `Đang dỡ ${unl[1]}/${unl[2]} container`;
  const load = /^Loading (\d+)\/(\d+) for (.+)$/.exec(label);
  if (load) return `Đang xếp ${load[1]}/${load[2]} đi ${load[3]}`;
  const dep = /^Train (\S+) departed · (.+)$/.exec(label);
  if (dep) return `Tàu ${dep[1]} đã rời ga · ${dep[2]}`;
  const next = /^Next train (.+)$/.exec(label);
  if (next) return `Chuyến kế tiếp ${next[1]}`;
  return label;
}

export function txScanLine(label: string, locale: Locale): string {
  if (locale === "en") return label;
  const xray = /^X-ray scanning (.+)$/.exec(label);
  if (xray) return `Đang soi X-ray xe ${xray[1]}`;
  const phys = /^Physical check · (.+)$/.exec(label);
  if (phys) return `Kiểm hóa thực tế · ${phys[1]}`;
  const q = /^Queue (\d+) trucks · avg (\d+) min$/.exec(label);
  if (q) return `Hàng đợi ${q[1]} xe · TB ${q[2]} phút`;
  return label;
}

export function txFacilityLiveLabel(id: string, label: string, locale: Locale): string {
  if (locale === "en") return label;
  if (id === "rail-icd") return txTrainLine(label, locale);
  if (id === "customs") return txScanLine(label, locale);
  if (id === "staging") {
    const m = /^(\d+) trucks waiting/.exec(label);
    return m ? `${m[1]} xe đang chờ · gọi vào mỗi 2 phút` : label;
  }
  if (id === "truck-stop") {
    const m = /^(\d+\/\d+) pumps busy/.exec(label);
    return m ? `${m[1]} trụ bơm đang hoạt động` : label;
  }
  if (id === "cfs") {
    const m = /^(\d+\/\d+) doors working/.exec(label);
    return m ? `${m[1]} cửa dock hoạt động · tách hàng LCL` : label;
  }
  if (id === "bonded") {
    const m = /^([\d,]+) pallets released today/.exec(label);
    return m ? `${m[1].replace(/,/g, ".")} pallet xuất kho hôm nay` : label;
  }
  if (id === "cold-hub") {
    const m = /^(−\d+\.\d °C)/.exec(label);
    return m ? `${m[1]} · các phòng lạnh ổn định` : label;
  }
  if (id === "seastar-dc") {
    const m = /^([\d,]+) orders shipped today/.exec(label);
    return m ? `${m[1].replace(/,/g, ".")} đơn hàng xuất hôm nay` : label;
  }
  if (id === "mnr") {
    const m = /^(\d+) repairs today/.exec(label);
    return m ? `${m[1]} ca sửa chữa hôm nay · 4 khoang rửa` : label;
  }
  if (id === "electronics") return "Đang chạy · 3 dây chuyền · chuyến nhập 10:20";
  if (id === "garments") return "Đang đóng pallet vắc-xin cho SEASTAR 07";
  if (id === "seafood") {
    const m = /(\d+) reefers out/.exec(label);
    return m ? `Kho đông −28 °C · ${m[1]} cont Reefer xuất xưởng` : label;
  }
  if (id === "steel") {
    const m = /([\d,]+) t today/.exec(label);
    return m ? `Lò 1.580 °C · ${m[1].replace(/,/g, ".")} tấn hôm nay` : label;
  }
  if (id === "grain") return "Dây chuyền xay nghiền đang hoạt động";
  if (id === "fuel") return "Tàu dầu đang nhận hàng tại cầu cảng";
  if (label === "Operating") return "Đang hoạt động";
  return label;
}

function txDurationFragment(s: string, locale: Locale): string {
  if (locale === "en") return s;
  return s.replace(/\bs\b/g, "giây").replace(/\bmin\b/g, "phút").replace(/\bh\b/g, "giờ");
}

/* ------------------------------------------------------------------ */
/* Containers, Shipments & Yard Categories                             */
/* ------------------------------------------------------------------ */

export function txCategory(cat: BlockCategory, locale: Locale): string {
  const map: Record<BlockCategory, string> = {
    import: translate(locale, "yard.catImport"),
    export: translate(locale, "yard.catExport"),
    reefer: translate(locale, "yard.catReefer"),
  };
  return map[cat] ?? cat;
}

export function txCustoms(customs: Container["customs"], locale: Locale): string {
  if (customs === "Cleared") return translate(locale, "yard.customsCleared");
  if (customs === "Inspection hold") return translate(locale, "yard.customsHold");
  return translate(locale, "yard.customsPending");
}

const CARGO_VI: Record<string, string> = {
  "Empty container": "Container rỗng",
  "Frozen seafood": "Thủy sản đông lạnh",
  "Fresh fruit": "Trái cây tươi",
  Pharmaceuticals: "Dược phẩm",
  "Dairy products": "Sản phẩm từ sữa",
  "Electronic components": "Linh kiện điện tử",
  "Garments & footwear": "May mặc & giày dép",
  "Auto parts": "Phụ tùng ô tô",
  "Machinery parts": "Linh kiện máy móc",
  "Polymer resin": "Hạt nhựa nguyên sinh",
  "Medical supplies": "Vật tư y tế",
  "Packaged foods": "Thực phẩm đóng gói",
  "Household goods": "Hàng gia dụng",
};

export function txCargo(cargo: string, locale: Locale): string {
  if (locale === "en") return cargo;
  return CARGO_VI[cargo] ?? cargo;
}

export function txDwell(dwell: string, locale: Locale): string {
  if (locale === "en") return dwell;
  return dwell.replace(/\bd\b/g, "ngày").replace(/\bh\b/g, "giờ");
}

const STEP_VI: Record<string, string> = {
  "Discharged from vessel": "Đã dỡ khỏi tàu",
  "Yard block": "Hạ tại bãi container",
  "Customs cleared": "Đã thông quan hải quan",
  "Gate A — pickup in progress": "Gate A — đang lấy hàng",
  "Gate A — scheduled pickup": "Gate A — hẹn lấy hàng",
  "Delivered to consignee": "Giao đến người nhận hàng",
  "Delivered to Jurong Cold Chain Hub": "Giao đến Trung tâm chuỗi lạnh Jurong",
  "Delivered to Jurong Industrial": "Giao đến Khu công nghiệp Jurong",
  "Inland drayage": "Vận tải chặng ngắn nội địa",
  "Discharged from MV SEASTAR 07": "Đã dỡ từ MV SEASTAR 07",
  "Yard block B5": "Hạ tại Block B5",
  "Yard block A1": "Hạ tại Block A1",
  "Yard block B1": "Hạ tại Block B1",
  "Customs inspection hold": "Đang giữ kiểm hóa hải quan",
  "Gate A — awaiting release": "Gate A — chờ giải phóng",
  "Delivered to Tuas Electronics Park": "Giao đến Khu công nghiệp điện tử Tuas",
  "Delivered to Tuas Logistics Park": "Giao đến Khu hậu cần Tuas",
  "Delivered to Changi South Warehouse": "Giao đến Kho Changi South",
  "Delivered to Woodlands Pharma Hub": "Giao đến Trung tâm dược phẩm Woodlands",
};

export function txShipmentStep(label: string, time: string, locale: Locale): { label: string; time: string } {
  if (locale === "en") return { label, time };
  let l = STEP_VI[label];
  if (!l) {
    const dis = /^Discharged from (.+)$/.exec(label);
    const blk = /^Yard block (.+)$/.exec(label);
    const del = /^Delivered to (.+)$/.exec(label);
    if (dis) l = `Đã dỡ từ ${dis[1]}`;
    else if (blk) l = `Hạ tại Block ${blk[1]}`;
    else if (del) l = `Giao đến ${del[1]}`;
    else l = label;
  }
  const tStr = time
    .replace(/^Live$/, "Trực tiếp")
    .replace(/^Pending$/, "Đang chờ")
    .replace(/^On hold$/, "Đang giữ")
    .replace(/^Est\.\s*/, "Dự kiến ")
    .replace(/^Today\s+/, "Hôm nay ");
  return { label: l, time: tStr };
}

/* ------------------------------------------------------------------ */
/* AIS, Schedule, Port Events & Activity                               */
/* ------------------------------------------------------------------ */

const NAV_STATUS_VI: Record<number, string> = {
  0: "Đang hành trình bằng máy",
  1: "Đang neo đậu",
  2: "Mất khả năng điều động",
  3: "Hạn chế khả năng điều động",
  4: "Hạn chế bởi mớn nước",
  5: "Đã buộc dây tại cầu",
  6: "Mắc cạn",
  7: "Đang đánh bắt cá",
  8: "Đang chạy buồm",
  15: "Chưa xác định",
};

export function txNavStatus(code: number, fallbackEn: string, locale: Locale): string {
  if (locale === "en") return fallbackEn;
  return NAV_STATUS_VI[code] ?? fallbackEn;
}

export function txShipType(code: number, locale: Locale): string {
  if (locale === "en") {
    return code >= 70 && code <= 79 ? "Cargo" : code >= 80 && code <= 89 ? "Tanker" : code === 52 ? "Tug" : "Other";
  }
  if (code >= 70 && code <= 79) return "Tàu hàng";
  if (code >= 80 && code <= 89) return "Tàu dầu";
  if (code === 52) return "Tàu lai";
  return "Khác";
}

export function txShipClassLabel(cls: ShipClass, locale: Locale): { label: string; one: string } {
  if (cls === "container") return { label: translate(locale, "shipFilter.container"), one: translate(locale, "shipFilter.containerOne") };
  if (cls === "tanker") return { label: translate(locale, "shipFilter.tanker"), one: translate(locale, "shipFilter.tankerOne") };
  return { label: translate(locale, "shipFilter.bulk"), one: translate(locale, "shipFilter.bulkOne") };
}

export function txShipClassMeta(m: ShipClassMeta, locale: Locale): { label: string; short: string; one: string; blurb: string } {
  if (locale === "en") return { label: m.label, short: m.short, one: m.one, blurb: m.blurb };
  if (m.id === "container") {
    return { label: "Tàu container", short: "Container", one: "Tàu container", blurb: "Tàu mẹ & tàu feeder tại cầu bến và trên eo biển" };
  }
  if (m.id === "tanker") {
    return { label: "Tàu dầu", short: "Tàu dầu", one: "Tàu dầu", blurb: "Tàu dầu thô, dầu thành phẩm & tàu cấp dầu" };
  }
  return { label: "Tàu hàng rời", short: "Hàng rời", one: "Tàu hàng rời", blurb: "Tàu chở ngũ cốc, than đá & quặng" };
}

export function txEtaLabel(etaLabel: string, locale: Locale): string {
  if (locale === "en") return etaLabel;
  if (etaLabel === "ETA anchorage") return "ETA khu neo";
  if (etaLabel === "Port limit") return "Ranh giới cảng";
  return etaLabel; // Keep ETB, ETD, ETA
}

const PORT_EVENT_VI: Record<string, { marker?: string; text: string }> = {
  "ol-anchor": {
    marker: "ORIENT LOTUS thả neo (AIS: Đang neo)",
    text: "Trạng thái AIS → Đang neo · ORIENT LOTUS neo tại Khu neo phía Tây (AWW), chờ Cầu 3",
  },
  "ol-pilot": {
    text: "Hoa tiêu MPA đã lên tàu ORIENT LOTUS tại Khu đón trả hoa tiêu phía Tây",
  },
  "ol-heave": {
    marker: "ORIENT LOTUS nhổ neo (AIS: Đang hành trình)",
    text: "Trạng thái AIS → Đang hành trình · ORIENT LOTUS nhổ neo, tiến vào Pasir Panjang",
  },
  "ol-tugs": {
    text: "Tàu lai đã bám mạn · ORIENT LOTUS xoay trở vào Cầu 3",
  },
  "ol-berth": {
    marker: "ORIENT LOTUS cập cầu (AIS) · STS-05 khởi động",
    text: "Trạng thái AIS → Đã buộc dây · ORIENT LOTUS cập an toàn Cầu 3 – STS-05 hạ cần",
  },
  "mk-cargo": {
    marker: "MERLION STAR hoàn tất làm hàng",
    text: "MERLION STAR hoàn tất làm hàng · đã xếp 580/580 TEU, STS-01 nâng cần",
  },
  "mk-pilot": {
    text: "Hoa tiêu MPA lên tàu MERLION STAR · tàu lai trực sẵn tại Cầu 1",
  },
  "mk-slip": {
    marker: "MERLION STAR rời cầu (AIS: Đang hành trình)",
    text: "Trạng thái AIS → Đang hành trình · MERLION STAR cởi dây rời Cầu 1",
  },
  "mk-sailed": {
    marker: "MERLION STAR nhập luồng TSS hướng Đông",
    text: "MERLION STAR đã nhập luồng TSS hướng Đông · hoa tiêu rời tàu, hành trình đi Kaohsiung",
  },
  "bm-anchor": {
    marker: "BLUE MARLIN thả neo (AIS: Đang neo)",
    text: "Trạng thái AIS → Đang neo · BLUE MARLIN neo tại Khu neo phía Tây, chờ khung cầu 13:30",
  },
};

export function txPortEventText(id: string, fallback: string, locale: Locale): string {
  if (locale === "en") return fallback;
  return PORT_EVENT_VI[id]?.text ?? fallback;
}

export function txTimelineEventLabel(id: string, fallback: string, locale: Locale): string {
  if (locale === "en") return fallback;
  if (ALERT_VI[id]) return ALERT_VI[id].title;
  if (id.startsWith("ev-")) {
    const key = id.slice(3);
    return PORT_EVENT_VI[key]?.marker ?? fallback;
  }
  return fallback;
}

export function txActivityText(id: string, text: string, locale: Locale): string {
  if (locale === "en") return text;
  if (id === "ev:wind") return "Mưa dông Sumatra, gió giật 14 m/s – STS-04 dừng hoạt động, đã nâng cần";
  if (id.startsWith("ev:")) {
    const key = id.slice(3);
    return PORT_EVENT_VI[key]?.text ?? text;
  }
  const loadM = /^(\S+) loaded (.+) onboard$/.exec(text);
  if (loadM) return `${loadM[1]} xếp ${loadM[2]} lên tàu`;
  const disM = /^(\S+) discharged (.+) → block (\S+)$/.exec(text);
  if (disM) return `${disM[1]} dỡ ${disM[2]} → Block ${disM[3]}`;
  return text;
}

export function txScheduleStatus(status: string, locale: Locale): string {
  if (locale === "en") return status;
  const exact: Record<string, string> = {
    Alongside: "Đã cập cầu",
    "AIS signal lost": "Mất tín hiệu AIS",
    "Berthing · tugs fast": "Đang cập cầu · tàu lai bám mạn",
    "At anchor · pilot on board": "Đang neo · hoa tiêu trên tàu",
    "At anchor": "Đang neo đậu",
    "At anchor · awaiting berth": "Đang neo · chờ cầu bến",
    Approaching: "Đang tiếp cận",
    Expected: "Dự kiến",
    "Unberthing · tugs fast": "Đang rời cầu · tàu lai bám mạn",
    Sailed: "Đã rời cảng",
    "Pilot on board": "Hoa tiêu trên tàu",
    "Cargo complete": "Hoàn tất làm hàng",
    "After arrival": "Sau khi cập cầu",
  };
  if (exact[status]) return exact[status];
  const pilotM = /^Under pilotage · (.+)$/.exec(status);
  if (pilotM) return `Có hoa tiêu dẫn · ${pilotM[1]}`;
  const inbM = /^Inbound · (.+)$/.exec(status);
  if (inbM) return `Vào luồng · ${inbM[1]}`;
  const outM = /^Outbound · (.+)$/.exec(status);
  if (outM) return `Ra luồng · ${outM[1]}`;
  const loadM = /^Loading · (.+)$/.exec(status);
  if (loadM) return `Đang xếp · ${loadM[1]}`;
  const disM = /^Discharging · (.+)$/.exec(status);
  if (disM) return `Đang dỡ · ${disM[1]}`;
  const afterM = /^After arrival · ETB (.+)$/.exec(status);
  if (afterM) return `Sau khi cập cầu · ETB ${afterM[1]}`;
  return status;
}

export function txScheduleDelayReason(reason: string | null, locale: Locale): string | null {
  if (!reason || locale === "en") return reason;
  const parts = reason.split(" · ").map((part) => {
    const map: Record<string, string> = {
      "Late arrival from Hong Kong": "Đến trễ từ Hong Kong",
      "Late from Hong Kong": "Đến trễ từ Hong Kong",
      "waited at anchorage": "chờ tại khu neo",
      "STS-04 squall stop": "STS-04 dừng do gió giật",
      "Crane weather hold": "Cẩu STS tạm dừng do thời tiết",
      "Rain slows cargo work": "Mưa làm chậm tốc độ làm hàng",
      "Pilot boarding suspended": "Tạm hoãn hoa tiêu lên tàu",
      "Restricted visibility": "Tầm nhìn hạn chế",
    };
    return map[part] ?? part;
  });
  return parts.join(" · ");
}

/* ------------------------------------------------------------------ */
/* Graphics Quality & Boot Stages                                      */
/* ------------------------------------------------------------------ */

export function txGraphicsTier(tier: GraphicsTier, locale: Locale): { label: string; shortLabel: string; blurb: string } {
  if (locale === "en") {
    if (tier === "low") return { label: "Low", shortLabel: "Low", blurb: "No shadows · 1× res · Lightest on GPU" };
    if (tier === "balanced") return { label: "Balanced", shortLabel: "Med", blurb: "Core shadows · 1.25× res · Trimmed FX" };
    return { label: "High", shortLabel: "High", blurb: "Crisp 2K shadows · 1.5× res · Full FX" };
  }
  if (tier === "low") return { label: "Nhẹ", shortLabel: "Nhẹ", blurb: "Tắt bóng đổ · 1× · Nhẹ nhất cho GPU" };
  if (tier === "balanced") return { label: "Cân bằng", shortLabel: "Vừa", blurb: "Bóng đổ cốt lõi · 1.25× · Hiệu ứng gọn" };
  return { label: "Cao", shortLabel: "Cao", blurb: "Bóng 2K sắc nét · 1.5× · Đủ hiệu ứng" };
}

export function txBootStage(id: BootStage, locale: Locale): { label: string; active: string } {
  if (locale === "en") {
    if (id === "fonts") return { label: "Interface type", active: "Loading interface type" };
    if (id === "engine") return { label: "3D engine", active: "Loading the 3D engine" };
    if (id === "scene") return { label: "Terminal, district & strait traffic", active: "Building the terminal and logistics district" };
    if (id === "shaders") return { label: "Shaders & lighting", active: "Compiling shaders and lighting" };
    return { label: "First frames", active: "Rendering the first frames" };
  }
  if (id === "fonts") return { label: "Kiểu chữ giao diện", active: "Đang tải kiểu chữ giao diện" };
  if (id === "engine") return { label: "Nhân đồ họa 3D", active: "Đang tải nhân đồ họa 3D" };
  if (id === "scene") return { label: "Cảng, khu hậu cần & lưu lượng eo biển", active: "Đang dựng bến cảng và khu hậu cần" };
  if (id === "shaders") return { label: "Shader & ánh sáng", active: "Đang biên dịch shader và ánh sáng" };
  return { label: "Khung hình đầu tiên", active: "Đang kết xuất những khung hình đầu tiên" };
}

/* ------------------------------------------------------------------ */
/* Storage Panel Profiles                                              */
/* ------------------------------------------------------------------ */

const STORAGE_UNIT_VI: Record<string, { full: string; short: string }> = {
  pallets: { full: "pallet", short: "plt" },
  "pallet spaces": { full: "vị trí pallet", short: "plt" },
  TEU: { full: "TEU", short: "TEU" },
  t: { full: "tấn", short: "t" },
  "m³": { full: "m³", short: "m³" },
};

const STORAGE_ZONE_LABEL_VI: Record<string, string> = {
  Zones: "Khu lưu trữ",
  Chambers: "Phòng lạnh",
  Areas: "Khu vực",
  Silos: "Silo",
  Tanks: "Bồn chứa",
};

const STORAGE_SOURCE_VI: Record<string, string> = {
  WMS: "WMS",
  "WMS · Customs ledger": "WMS · Sổ hải quan",
  "WMS · temp loggers": "WMS · Cảm biến nhiệt",
  "Depot system": "Hệ thống Depot",
  "Silo level radar": "Radar đo mức silo",
  "Radar tank gauging": "Radar đo mức bồn",
};

const STORAGE_CARGO_VI: Record<string, { label: string; detail: string }> = {
  "cfs:electronics": { label: "Điện tử tiêu dùng", detail: "Hàng lẻ LCL nhập · Shenzhen, Busan" },
  "cfs:apparel": { label: "May mặc & giày dép", detail: "Việt Nam, Bangladesh" },
  "cfs:auto": { label: "Phụ tùng ô tô", detail: "Thái Lan, Nhật Bản" },
  "cfs:furniture": { label: "Nội thất & gia dụng", detail: "Malaysia · đóng kiện phẳng" },
  "cfs:cosmetics": { label: "Mỹ phẩm & chăm sóc cá nhân", detail: "Hàn Quốc · chờ gom hàng" },
  "cfs:parcels": { label: "Kiện thương mại điện tử", detail: "Gom hàng xuất khẩu" },

  "bonded:wine": { label: "Rượu vang & đồ uống có cồn", detail: "Tạm hoãn thuế & GST" },
  "bonded:machinery": { label: "Phụ tùng máy móc", detail: "Tái xuất sang Indonesia" },
  "bonded:semi": { label: "Thiết bị bán dẫn", detail: "Máy quang khắc & kiểm thử" },
  "bonded:fragrance": { label: "Mỹ phẩm & nước hoa", detail: "Tồn kho trung chuyển khu vực" },
  "bonded:tobacco": { label: "Thuốc lá điếu", detail: "Hàng ngoại quan chịu thuế TTĐB" },
  "bonded:luxury": { label: "Đồng hồ & trang sức", detail: "Kho lồng giá trị cao" },

  "cold-hub:seafood": { label: "Thủy sản đông lạnh", detail: "Na Uy, Indonesia · −25 °C" },
  "cold-hub:beef": { label: "Thịt bò & cừu Úc", detail: "Đông lạnh · −22 °C" },
  "cold-hub:fruit": { label: "Trái cây tươi", detail: "Úc, Nam Phi · +2 °C" },
  "cold-hub:dairy": { label: "Sữa & hàng mát", detail: "New Zealand · +4 °C" },
  "cold-hub:dessert": { label: "Kem & món tráng miệng", detail: "Đông lạnh · −25 °C" },
  "cold-hub:vaccines": { label: "Vắc-xin & sinh phẩm", detail: "Dược phẩm GDP · +2 đến +8 °C" },

  "seastar-dc:ecom": { label: "Hoàn tất đơn TMĐT", detail: "Nhà bán hàng Lazada, Shopee" },
  "seastar-dc:electronics": { label: "Điện tử tiêu dùng", detail: "Điện thoại, laptop, phụ kiện" },
  "seastar-dc:fmcg": { label: "Hàng tiêu dùng nhanh (FMCG)", detail: "Bổ sung chuỗi siêu thị" },
  "seastar-dc:home": { label: "Gia dụng & nội thất", detail: "Hàng cồng kềnh" },
  "seastar-dc:beauty": { label: "Sức khỏe & sắc đẹp", detail: "Chuỗi nhà thuốc" },
  "seastar-dc:returns": { label: "Hàng hoàn trả", detail: "Logistics ngược · phân loại" },

  "mnr:hc40": { label: "40' HC khô", detail: "Vỏ rỗng · đạt chuẩn" },
  "mnr:dry20": { label: "20' khô", detail: "Vỏ rỗng · đạt chuẩn" },
  "mnr:reefer": { label: "40' Reefer", detail: "Chờ kiểm tra PTI trước chuyến" },
  "mnr:damaged": { label: "Container hư hỏng", detail: "Chờ sửa chữa" },
  "mnr:special": { label: "Flat rack & Open top", detail: "Hàng quá khổ (OOG)" },
  "mnr:tank": { label: "ISO Tank", detail: "Đã vệ sinh · bồn ISO" },

  "grain:aphw": { label: "Lúa mì cứng Úc", detail: "Bột làm bánh mì" },
  "grain:cwrs": { label: "Lúa mì đỏ xuân Canada", detail: "Hàm lượng đạm cao" },
  "grain:usw": { label: "Lúa mì trắng mềm Mỹ", detail: "Làm mì & bánh ngọt" },
  "grain:flour": { label: "Bột mì đóng bao", detail: "Xuất khẩu · bao 25 kg" },
  "grain:bran": { label: "Cám & phụ phẩm", detail: "Thức ăn chăn nuôi" },

  "fuel:vlsfo": { label: "VLSFO 0,5% S", detail: "Nhiên liệu hàng hải lưu huỳnh thấp" },
  "fuel:hsfo": { label: "HSFO 3,5% S", detail: "Cho tàu có hệ thống lọc khí thải" },
  "fuel:mgo": { label: "Dầu MGO hàng hải", detail: "MGO · chuẩn DMA" },
  "fuel:diesel": { label: "Diesel đường bộ", detail: "Đội xe đầu kéo · họng xuất" },
  "fuel:b24": { label: "Nhiên liệu sinh học B24", detail: "24% FAME · chương trình MPA" },
};

const STORAGE_ZONE_VI: Record<string, { name: string; note?: string }> = {
  "cfs:strip": { name: "Khu tách hàng nhập", note: "Cửa 1–6" },
  "cfs:consol": { name: "Khu gom hàng xuất", note: "Cửa 7–12" },
  "cfs:hold": { name: "Khu giữ & kiểm hóa", note: "Hải quan gắn cờ" },

  "bonded:a": { name: "Kệ ngoại quan A", note: "Nhiệt độ thường" },
  "bonded:b": { name: "Kệ ngoại quan B", note: "Nhiệt độ thường" },
  "bonded:cage": { name: "Kho lồng giá trị cao", note: "CCTV · khóa kép" },
  "bonded:hold": { name: "Khu giữ hải quan", note: "Chờ giải phóng" },

  "cold-hub:c1": { name: "Phòng lạnh 1", note: "Đông sâu · −25 °C" },
  "cold-hub:c2": { name: "Phòng lạnh 2", note: "Đông sâu · −25 °C" },
  "cold-hub:c3": { name: "Phòng lạnh 3", note: "Đông lạnh · −22 °C" },
  "cold-hub:c4": { name: "Phòng lạnh 4", note: "Làm mát · +2 °C" },
  "cold-hub:c5": { name: "Phòng lạnh 5", note: "Làm mát · +4 °C" },
  "cold-hub:c6": { name: "Phòng lạnh 6", note: "Dược phẩm · +2 đến +8 °C" },

  "seastar-dc:highbay": { name: "Kệ cao tầng", note: "12 m · xe nâng lối hẹp VNA" },
  "seastar-dc:pick": { name: "Tầng lửng soạn hàng", note: "Soạn lẻ từng kiện" },
  "seastar-dc:xdock": { name: "Sàn Cross-dock", note: "Xuất trong ngày" },
  "seastar-dc:returns": { name: "Khu hàng hoàn trả", note: "Phân loại" },

  "mnr:a": { name: "Bãi vỏ rỗng A", note: "Xe nâng reach stacker · 6 tầng" },
  "mnr:b": { name: "Bãi vỏ rỗng B", note: "Xe nâng reach stacker · 6 tầng" },
  "mnr:pti": { name: "Hàng PTI Reefer", note: "Đang cắm điện" },
  "mnr:shop": { name: "Xưởng sửa chữa", note: "Hàn · sơn" },

  "grain:s1": { name: "S1", note: "Lúa mì cứng" },
  "grain:s2": { name: "S2", note: "Lúa mì cứng" },
  "grain:s3": { name: "S3", note: "Lúa mì cứng" },
  "grain:s4": { name: "S4", note: "CWRS" },
  "grain:s5": { name: "S5", note: "CWRS" },
  "grain:s6": { name: "S6", note: "Lúa mì mềm" },
  "grain:s7": { name: "S7", note: "Bột mì" },
  "grain:s8": { name: "S8", note: "Cám" },

  "fuel:t1": { name: "T1", note: "VLSFO" },
  "fuel:t2": { name: "T2", note: "VLSFO" },
  "fuel:t3": { name: "T3", note: "HSFO" },
  "fuel:t4": { name: "T4", note: "MGO" },
  "fuel:t5": { name: "T5", note: "MGO" },
  "fuel:t6": { name: "T6", note: "B24" },
  "fuel:t7": { name: "T7", note: "Diesel" },
  "fuel:t8": { name: "T8", note: "Đang vệ sinh" },
  "fuel:t9": { name: "T9", note: "Cặn dầu" },
};

export function txStorageMeta(p: StorageProfile, locale: Locale): { unit: string; unitShort: string; zoneLabel: string; source: string; dwell: string } {
  if (locale === "en") {
    return {
      unit: p.unit,
      unitShort: p.unit.startsWith("pallet") ? "plt" : p.unit,
      zoneLabel: p.zoneLabel,
      source: p.source,
      dwell: p.dwell,
    };
  }
  const u = STORAGE_UNIT_VI[p.unit] ?? { full: p.unit, short: p.unit };
  return {
    unit: u.full,
    unitShort: u.short,
    zoneLabel: STORAGE_ZONE_LABEL_VI[p.zoneLabel] ?? p.zoneLabel,
    source: STORAGE_SOURCE_VI[p.source] ?? p.source,
    dwell: p.dwell.replace("days", "ngày").replace("day", "ngày").replace(".", ","),
  };
}

export function txStorageCargo(facilityId: string, c: CargoLine, locale: Locale): { label: string; detail: string } {
  if (locale === "en") return { label: c.label, detail: c.detail };
  return STORAGE_CARGO_VI[`${facilityId}:${c.id}`] ?? { label: c.label, detail: c.detail };
}

export function txStorageZone(facilityId: string, z: StorageZone, locale: Locale): { name: string; note?: string } {
  if (locale === "en") return { name: z.name, note: z.note };
  const hit = STORAGE_ZONE_VI[`${facilityId}:${z.id}`];
  return hit ? { name: hit.name, note: hit.note } : { name: z.name, note: z.note };
}

export function txStorageVia(via: string, locale: Locale): string {
  if (locale === "en") return via;
  return via
    .replace(/^Import box /, "Cont nhập ")
    .replace(/^Export box /, "Cont xuất ")
    .replace(/^Transship box /, "Cont trung chuyển ")
    .replace(/^Re-export truck /, "Xe tái xuất ")
    .replace(/^Duty-paid release$/, "Xuất hàng đã nộp thuế")
    .replace(/^Truck /, "Xe ")
    .replace(/^Van fleet · wave /, "Đội xe van · đợt ")
    .replace(/^Empty return /, "Trả rỗng ")
    .replace(/^Damaged box via Gate A$/, "Cont hư hỏng qua Gate A")
    .replace(/^Empty release · export stuffing$/, "Cấp rỗng · đóng hàng xuất")
    .replace(/^Empty release · /, "Cấp rỗng · ")
    .replace(/^Reefer PTI passed$/, "Reefer đạt chuẩn PTI")
    .replace(/^Bulk truck (.+) · wheat$/, "Xe chở rời $1 · lúa mì")
    .replace(/^Flour truck /, "Xe chở bột ")
    .replace(/^Box stuffing · 40 bags$/, "Đóng container · 40 bao")
    .replace(/^Feed truck /, "Xe cám ")
    .replace(/^Pipeline from Jurong Island$/, "Đường ống từ Đảo Jurong")
    .replace(/^Coastal tanker discharge$/, "Tàu dầu ven biển bơm nhập")
    .replace(/^Bunker tanker via jetty$/, "Tàu cấp dầu qua cầu cảng")
    .replace(/^Bunker tanker /, "Tàu cấp dầu ")
    .replace(/^Diesel truck · bay /, "Xe bồn diesel · họng ")
    .replace(/ · hospitals$/, " · bệnh viện");
}

export function txStorageCompactLabel(fill: number, free: number, unit: string, locale: Locale): string {
  const pct = `${Math.round(fill * 100)}%`;
  const u = locale === "vi" ? (STORAGE_UNIT_VI[unit]?.short ?? unit) : unit.startsWith("pallet") ? "plt" : unit;
  return translate(locale, "storage.fillCompact", { pct, free: formatNumber(free, locale), unit: u });
}

export function txCountdown(sec: number, locale: Locale): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (locale === "vi") return `${h} giờ ${String(m).padStart(2, "0")} phút`;
  return `${h} h ${String(m).padStart(2, "0")} min`;
}

export { formatDurationLoc };
