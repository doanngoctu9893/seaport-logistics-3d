import { Link } from "react-router-dom";
import { Wind, X } from "lucide-react";
import { craneById, vesselById } from "@/data/port";
import { craneStatusAt, sim, simT, useSimTick } from "@/sim/simStore";
import { usePort } from "@/state/PortProvider";
import { formatNumber, useLocale, useT } from "@/state/i18n";
import { txCraneReason } from "@/state/domainI18n";
import { CraneGlyph, DefRow, IconButton, Panel, PanelHeader, ProgressBar, StatusChip } from "./primitives";

export function CraneCard({ id }: { id: string }) {
  useSimTick();
  const { closeOverride } = usePort();
  const locale = useLocale();
  const t = useT();
  const crane = craneById(id);
  if (!crane) return null;
  const vessel = crane.vesselId ? vesselById(crane.vesselId) : undefined;
  const st = craneStatusAt(crane, simT());
  const active = st.state === "active";
  const loading = vessel?.status === "loading";
  const live = vessel ? sim.vessels[vessel.id] : undefined;
  const progress = vessel && live ? (loading ? live.loaded / vessel.loadTotal : live.discharged / vessel.dischargeTotal) : 0;
  const rate = crane.movesPerHour || 28;

  return (
    <Panel className="w-full p-4" aria-label={t("crane.aria", { id: crane.id })}>
      <PanelHeader
        eyebrow={t("crane.eyebrow", { n: crane.berth })}
        title={<span className="font-mono">{crane.id}</span>}
        icon={<CraneGlyph className="h-6 w-6" />}
        right={
          <IconButton label={t("common.close")} onClick={closeOverride}>
            <X className="h-4 w-4" />
          </IconButton>
        }
      />
      <p className="mt-1 pl-[52px] text-[12.5px] text-slate">
        {crane.model} · {crane.operator}
      </p>
      <div className="mt-3 pl-[52px]">
        {st.state === "paused" ? (
          <StatusChip tone="brick" pulse>
            {txCraneReason(st.reason, locale)}
          </StatusChip>
        ) : active ? (
          <StatusChip tone="moss">{loading ? t("crane.loading") : t("crane.discharging")}</StatusChip>
        ) : (
          <StatusChip tone="amber">{txCraneReason(st.reason, locale)}</StatusChip>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-[10px] bg-sand/70 p-3">
          <p className="eyebrow">{t("crane.productivity")}</p>
          <p className="mt-1 font-mono text-[22px] font-bold text-ink tnum">
            {active ? rate : 0}
            <span className="ml-1 font-sans text-[12px] font-medium text-slate">{t("kpi.movesPerHour")}</span>
          </p>
        </div>
        <div className="rounded-[10px] bg-sand/70 p-3">
          <p className="eyebrow">{t("crane.movesToday")}</p>
          <p className="mt-1 font-mono text-[22px] font-bold text-ink tnum">{formatNumber(sim.craneMoves[crane.id], locale)}</p>
        </div>
      </div>

      {vessel ? (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[13px]">
            <span className="font-semibold text-ink">{loading ? t("crane.loadingProgress") : t("crane.dischargeProgress")}</span>
            <span className="font-mono font-semibold text-ink tnum">{Math.round(progress * 100)}%</span>
          </div>
          <ProgressBar value={progress} live={active} />
        </div>
      ) : null}

      <dl className="mt-3">
        <DefRow label={t("crane.servingVessel")} mono={false}>
          {vessel ? (
            <Link to={`/vessels/${vessel.id}`} className="text-harbor underline-offset-2 hover:underline">
              {vessel.name}
            </Link>
          ) : (
            "—"
          )}
        </DefRow>
        <DefRow label={t("crane.outreach")}>{t("crane.outreachVal")}</DefRow>
        <DefRow label={t("crane.liftCapacity")}>{crane.model.includes("70t") ? "70 t" : crane.model.includes("60t") ? "60 t" : "65 t"}</DefRow>
        <DefRow
          label={
            <span className="inline-flex items-center gap-1.5">
              <Wind className="h-3.5 w-3.5" /> {t("crane.windAtBoom")}
            </span>
          }
        >
          <span className={st.state === "paused" ? "text-brick" : ""}>{st.state === "paused" ? "14 m/s" : "11 m/s"}</span>
        </DefRow>
      </dl>
    </Panel>
  );
}
