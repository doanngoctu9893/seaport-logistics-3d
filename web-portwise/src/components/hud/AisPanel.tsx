import { useMemo } from "react";
import { Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import { SIM_START_SEC, fmtClock, simT, useSimTick } from "@/sim/simStore";
import { aisDef, aisFix, aisLog, aisReception, newFix } from "@/sim/ais/tracker";
import { NAV_STATUS_LABEL } from "@/sim/ais/nmea";
import { fmtLat, fmtLon, sceneToGeo } from "@/sim/ais/geo";
import { SHIP_TYPE_LABEL } from "@/sim/ais/static";
import { formatDurationLoc, useLocale, useT } from "@/state/i18n";
import { txNavStatus, txShipType } from "@/state/domainI18n";
import { DefRow, StatusChip } from "./primitives";
import type { Tone } from "./primitives";

const statusTone = (s: number): Tone => (s === 0 || s === 8 ? "harbor" : s === 5 ? "moss" : s === 1 ? "amber" : s === 2 || s === 6 ? "brick" : "slate");

/** Live AIS readout for one vessel: decoded Class A report, link health and the raw !AIVDM feed. */
export function AisPanel({ vesselId }: { vesselId: string }) {
  useSimTick();
  const locale = useLocale();
  const t = useT();
  const fix = useMemo(newFix, []);
  const def = aisDef(vesselId);
  if (!def) return <p className="py-3 text-[12.5px] text-slate">{t("ais.noTransponder")}</p>;

  const nowT = simT();
  const f = aisFix(vesselId, nowT, fix);
  const m = f.report?.msg;
  const st = def.static;
  const rx = aisReception(vesselId, nowT, 600);
  const total = rx.received + rx.missed;
  const log = aisLog(vesselId, nowT, 9);
  const pos = m ? { lat: m.Latitude, lon: m.Longitude } : sceneToGeo(f.x, f.z);
  const link = !m || f.lost ? { label: t("ais.targetLost"), tone: "brick" as Tone } : f.stale ? { label: t("ais.signalStale"), tone: "amber" as Tone } : { label: t("ais.receiving"), tone: "moss" as Tone };
  const secUnit = locale === "vi" ? "giây" : "s";

  return (
    <div className="pt-3" aria-label={t("ais.aria")}>
      <div className="flex items-center justify-between gap-2">
        <StatusChip tone={m ? statusTone(m.NavigationalStatus) : "slate"}>
          {m ? txNavStatus(m.NavigationalStatus, NAV_STATUS_LABEL[m.NavigationalStatus] ?? "Not defined", locale) : t("ais.noFix")}
        </StatusChip>
        <span className="flex items-center gap-1.5 text-[11.5px] text-slate">
          <Radio className={cn("h-3.5 w-3.5", link.tone === "moss" ? "text-moss" : link.tone === "amber" ? "text-amber" : "text-brick")} />
          {link.label} · {m ? t("time.ago", { dur: formatDurationLoc(f.age, locale) }) : "—"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {[
          ["SOG", m ? m.Sog.toFixed(1) : "—", "kn"],
          ["COG", m && m.Cog < 360 ? m.Cog.toFixed(1) : "—", "°"],
          ["HDG", m && m.TrueHeading !== 511 ? String(m.TrueHeading) : "—", "°"],
          ["ROT", f.rot !== null && m ? `${f.rot > 0 ? "+" : ""}${f.rot.toFixed(0)}` : "—", "°/min"],
        ].map(([label, value, unit]) => (
          <div key={label} className="rounded-[9px] bg-sand/70 px-2 py-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate">{label}</p>
            <p className="font-mono text-[15px] font-bold leading-tight text-ink tnum">
              {value}
              <span className="ml-0.5 font-sans text-[10px] font-medium text-slate">{unit}</span>
            </p>
          </div>
        ))}
      </div>

      <dl className="mt-2">
        <DefRow label={t("ais.position")}>
          {fmtLat(pos.lat)} {fmtLon(pos.lon)}
        </DefRow>
        <DefRow label={t("ais.mmsiCallSign")}>
          {st.mmsi} · {st.callSign}
        </DefRow>
        <DefRow label={t("ais.typeDraught")}>
          {locale === "vi" ? txShipType(st.shipType, locale) : SHIP_TYPE_LABEL(st.shipType)} ({st.shipType}) · {st.draught.toFixed(1)} m
        </DefRow>
        <DefRow label={t("ais.size")}>
          {st.dimension.A + st.dimension.B} × {st.dimension.C + st.dimension.D} m
        </DefRow>
        <DefRow label={t("ais.destination")}>{st.destination}</DefRow>
        <DefRow label={t("ais.reportInterval")}>
          {f.expected >= 60 ? `${f.expected / 60} ${t("kpi.min")}` : `${Math.round(f.expected * 10) / 10} ${secUnit}`}
        </DefRow>
        <DefRow label={t("ais.reception10m")}>
          {total ? `${Math.round((rx.received / total) * 100)}% · ${rx.received}/${total}` : "—"}
        </DefRow>
      </dl>

      <p className="eyebrow mt-3 pb-1.5">{t("ais.rawFeed")}</p>
      <ol className="space-y-[3px] rounded-[10px] bg-ink px-2.5 py-2">
        {log.map((r, i) => (
          <li key={r.seq} className={cn("flex gap-2 font-mono text-[10.5px] leading-[1.45]", i === 0 && "pw-rise")}>
            <span className="shrink-0 text-paper/45 tnum">{fmtClock(SIM_START_SEC + r.tFix, true)}</span>
            {r.received ? (
              <span className="min-w-0 truncate text-[#BFDCD6]" title={r.sentence}>
                {r.sentence}
              </span>
            ) : (
              <span className="text-[#F59C8F]">{t("ais.slotMissed", { ch: r.channel })}</span>
            )}
          </li>
        ))}
        {!log.length ? <li className="font-mono text-[10.5px] text-paper/50">{t("ais.waitingFirst")}</li> : null}
      </ol>
      <p className="mt-2 text-[11px] leading-snug text-slate">{t("ais.deadReckonNote")}</p>
    </div>
  );
}
