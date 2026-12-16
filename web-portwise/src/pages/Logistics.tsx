import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, ChevronRight, Network, ScanLine, TrainFront, Truck as TruckIcon, X } from "lucide-react";
import { HudLayout } from "@/components/hud/HudLayout";
import { DefRow, IconButton, Panel, PanelHeader, ProgressBar, StatusChip } from "@/components/hud/primitives";
import { FacilityIcon } from "@/components/hud/FacilityIcon";
import { StoragePanel } from "@/components/hud/StoragePanel";
import { fillTone, storageAt } from "@/sim/storage";
import { truckStatusTone } from "@/components/hud/TruckCard";
import { FACILITIES, FACILITY_GROUPS, facilityById } from "@/data/facilities";
import type { Facility } from "@/data/facilities";
import { DRAYAGE_TRUCKS } from "@/data/drayage";
import { cn } from "@/lib/utils";
import { TRAIN, facilityLive, scanLine, trainLine } from "@/sim/logistics";
import { sim, simT, useSimTick } from "@/sim/simStore";
import { usePort } from "@/state/PortProvider";
import { useLocale, useT } from "@/state/i18n";
import { txFacility, txFacilityGroup, txFacilityLiveLabel, txScanLine, txTrainLine, txTruckStatus } from "@/state/domainI18n";

const pct = (v: number): string => `${Math.round(v * 100)}%`;

function FacilityList({ activeId }: { activeId?: string }) {
  const { setHovered } = usePort();
  const locale = useLocale();
  const t = useT();
  const nowT = simT();
  return (
    <Panel className="flex min-h-0 flex-col p-3" aria-label={t("logistics.aria")}>
      <div className="flex items-center gap-2 px-1.5 pb-1 pt-1">
        <Network className="h-5 w-5 text-ink" />
        <h1 className="whitespace-nowrap text-[16px] font-bold text-ink">{t("logistics.title")}</h1>
        <span className="ml-auto whitespace-nowrap font-mono text-[11.5px] text-slate">{t("logistics.sitesCount", { count: FACILITIES.length })}</span>
      </div>
      <p className="px-1.5 text-[12px] text-slate">{t("logistics.subtitle")}</p>
      <div className="scroll-thin mt-1 min-h-0 flex-1 overflow-y-auto">
        {FACILITY_GROUPS.map((g) => (
          <div key={g}>
            <p className="eyebrow px-2 pb-1 pt-3">{txFacilityGroup(g, locale)}</p>
            <ul>
              {FACILITIES.filter((f) => f.group === g).map((f) => {
                const lf = txFacility(f, locale);
                const live = facilityLive(f.id, nowT);
                const store = storageAt(f.id, nowT);
                const active = f.id === activeId;
                return (
                  <li key={f.id}>
                    <Link
                      to={`/logistics/${f.id}`}
                      onMouseEnter={() => setHovered({ kind: "facility", id: f.id })}
                      onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered({ kind: "facility", id: f.id })}
                      onBlur={() => setHovered(null)}
                      className={cn("group flex items-center gap-3 rounded-[11px] border px-2.5 py-2 transition-colors", active ? "border-signal/50 bg-signal-soft/60" : "border-transparent hover:bg-sand/70")}
                    >
                      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[10px]", active ? "bg-signal text-paper" : "bg-sand text-ink")}>
                        <FacilityIcon kind={f.kind} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-ink">{lf.name}</span>
                          <span className="shrink-0 font-mono text-[11px] text-slate tnum">{f.fromGateKm.toFixed(1)} km</span>
                        </span>
                        <span className={cn("mt-0.5 flex items-center gap-1.5 truncate text-[11.5px]", live.tone === "signal" ? "text-[#B8441A]" : "text-slate")}>
                          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", `bg-${live.tone === "slate" ? "slate" : live.tone}`)} />
                          <span className="truncate">{txFacilityLiveLabel(f.id, live.label, locale)}</span>
                        </span>
                        {store ? (
                          <span className="mt-1 flex items-center gap-2">
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-sand">
                              <span className={cn("block h-full rounded-full transition-[width] duration-700", `bg-${fillTone(store.fill)}`)} style={{ width: `${Math.min(100, store.fill * 100)}%` }} />
                            </span>
                            <span className="shrink-0 font-mono text-[10.5px] font-semibold text-ink tnum">{t("logistics.fullPct", { pct: pct(store.fill) })}</span>
                          </span>
                        ) : null}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function DrayageRows({ facilityId }: { facilityId?: string }) {
  const { open, selection } = usePort();
  const locale = useLocale();
  const list = DRAYAGE_TRUCKS.filter((d) => !facilityId || d.facilityId === facilityId);
  if (!list.length) return null;
  return (
    <ul className="mt-1">
      {list.map((d) => {
        const status = sim.truckStatus[d.id] ?? "—";
        const f = d.facilityId ? facilityById(d.facilityId) : undefined;
        const fShort = f ? txFacility(f, locale).short : undefined;
        const active = selection?.kind === "truck" && selection.id === d.id;
        return (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => open({ kind: "truck", id: d.id })}
              className={cn("flex w-full items-center gap-2.5 rounded-[9px] px-1.5 py-1.5 text-left transition-colors hover:bg-sand/70", active && "bg-signal-soft/60")}
            >
              <span className="h-3 w-5 shrink-0 rounded-[3px]" style={{ background: d.containerColor }} aria-hidden="true" />
              <span className="w-[84px] shrink-0 font-mono text-[12px] font-semibold text-ink">{d.plate}</span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] text-slate">{fShort}</span>
              <StatusChip tone={truckStatusTone(status)} className="max-w-[160px] truncate">
                {txTruckStatus(status, locale)}
              </StatusChip>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function FlowsPanel() {
  const { open } = usePort();
  const locale = useLocale();
  const t = useT();
  const nowT = simT();
  const train = trainLine(nowT);
  const scan = scanLine(nowT);
  return (
    <Panel className="w-full p-4" aria-label={t("logistics.flowsAria")}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[16px] font-bold text-ink">{t("logistics.flowsTitle")}</h2>
        <span className="text-[11.5px] text-slate">{t("logistics.portToSg")}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          [t("logistics.shareTransship"), "85%", "harbor"],
          [t("logistics.shareRoad"), "13%", "moss"],
          [t("logistics.shareRail"), "2%", "amber"],
        ].map(([k, v, tone]) => (
          <div key={k} className="rounded-[10px] bg-sand/70 px-2.5 py-2">
            <p className="truncate text-[11px] font-medium text-slate">{k}</p>
            <p className={cn("font-mono text-[18px] font-bold tnum", tone === "moss" ? "text-moss" : tone === "harbor" ? "text-harbor" : "text-[#9A6A08]")}>{v}</p>
          </div>
        ))}
      </div>

      <button type="button" onClick={() => open({ kind: "facility", id: "rail-icd" })} className="mt-3 w-full rounded-[11px] border border-hairline p-3 text-left transition-colors hover:bg-sand/60">
        <span className="flex items-center gap-2">
          <TrainFront className="h-4 w-4 text-harbor" />
          <span className="text-[13px] font-bold text-ink">{t("logistics.railShuttleId", { id: TRAIN.id })}</span>
          <span className="ml-auto text-[11.5px] text-slate">Pasir Panjang ⇄ {TRAIN.to}</span>
        </span>
        <span className="mt-2 flex items-center gap-2">
          <StatusChip tone={train.tone} pulse={train.tone !== "slate"}>
            {txTrainLine(train.label, locale)}
          </StatusChip>
        </span>
        <ProgressBar value={train.progress} tone="harbor" height="h-1.5" className="mt-2" live={train.tone === "moss"} />
      </button>

      <button type="button" onClick={() => open({ kind: "facility", id: "customs" })} className="mt-2 flex w-full items-center gap-2 rounded-[11px] border border-hairline p-3 text-left transition-colors hover:bg-sand/60">
        <ScanLine className="h-4 w-4 text-signal" />
        <span className="text-[13px] font-bold text-ink">{t("logistics.customsScanner")}</span>
        <StatusChip tone={scan.tone} pulse={scan.tone === "signal"} className="ml-auto">
          {txScanLine(scan.label, locale)}
        </StatusChip>
      </button>

      <p className="eyebrow mt-4 flex items-center gap-1.5 pb-0.5">
        <TruckIcon className="h-3.5 w-3.5" /> {t("logistics.drayageTrucksCount", { count: DRAYAGE_TRUCKS.length })}
      </p>
      <DrayageRows />
    </Panel>
  );
}

function FacilityCard({ f }: { f: Facility }) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = useT();
  const nowT = simT();
  const lf = txFacility(f, locale);
  const live = facilityLive(f.id, nowT);
  const hasTrucks = DRAYAGE_TRUCKS.some((d) => d.facilityId === f.id);
  const isStorage = storageAt(f.id, nowT) !== null;
  return (
    <Panel className="w-full p-4" aria-label={lf.name}>
      <PanelHeader
        eyebrow={lf.group}
        title={lf.name}
        icon={<FacilityIcon kind={f.kind} className="h-5 w-5" />}
        right={
          <IconButton label={t("common.close")} onClick={() => navigate("/logistics")}>
            <X className="h-4 w-4" />
          </IconButton>
        }
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 pl-[52px]">
        <StatusChip tone={live.tone} pulse={live.tone === "signal" || live.tone === "harbor"}>
          {txFacilityLiveLabel(f.id, live.label, locale)}
        </StatusChip>
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-slate">{lf.summary}</p>
      {live.progress !== undefined ? <ProgressBar value={live.progress} tone="harbor" height="h-1.5" className="mt-3" live /> : null}
      {isStorage ? (
        <StoragePanel facilityId={f.id} t={nowT} />
      ) : (
        <div className="mt-4">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="text-slate">{lf.utilLabel}</span>
            <span className="font-mono font-bold text-ink tnum">{pct(f.util)}</span>
          </div>
          <ProgressBar value={f.util} tone={f.util >= 0.85 ? "brick" : f.util >= 0.7 ? "amber" : "moss"} height="h-2" className="mt-1.5" />
        </div>
      )}
      {isStorage ? <p className="eyebrow mt-4">{t("logistics.siteSection")}</p> : null}
      <dl className={isStorage ? "mt-1" : "mt-3"}>
        <DefRow label={t("logistics.operator")} mono={false}>
          {f.operator}
        </DefRow>
        {lf.stats.map(([k, v]) => (
          <DefRow key={k} label={k}>
            {v}
          </DefRow>
        ))}
        <DefRow label={t("logistics.roadDist")}>{f.fromGateKm.toFixed(1)} km</DefRow>
      </dl>
      {hasTrucks ? (
        <>
          <p className="eyebrow mt-3">{t("logistics.trucksOnRun")}</p>
          <DrayageRows facilityId={f.id} />
        </>
      ) : null}
      {f.id === "electronics" ? (
        <Link to="/shipments/SHP-20931" className="mt-3 flex items-center justify-between rounded-[11px] bg-ink px-3.5 py-2.5 text-[13px] font-semibold text-paper transition-transform active:scale-[0.98]">
          {t("logistics.inboundShipment")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </Panel>
  );
}

export default function Logistics() {
  useSimTick();
  const { id } = useParams<{ id: string }>();
  const f = id ? facilityById(id) : undefined;
  const { setPageSelection, setView } = usePort();
  useEffect(() => {
    setView("logistics");
    setPageSelection(f ? { kind: "facility", id: f.id } : null);
  }, [f, setPageSelection, setView]);

  return (
    <HudLayout
      wideLeft
      left={<FacilityList activeId={f?.id} />}
      right={f ? <FacilityCard key={f.id} f={f} /> : <FlowsPanel />}
      sheetOrder={f ? ["right", "left"] : ["left", "right"]}
    />
  );
}
