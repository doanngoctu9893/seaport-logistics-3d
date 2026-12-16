import { Link } from "react-router-dom";
import { Truck as TruckIcon, X } from "lucide-react";
import { truckById } from "@/data/port";
import { sim, simElapsedMin, useSimTick } from "@/sim/simStore";
import { usePort } from "@/state/PortProvider";
import { useLocale, useT } from "@/state/i18n";
import { txTruckStatus, txTruckTrip } from "@/state/domainI18n";
import { DefRow, IconButton, Panel, PanelHeader, StatusChip } from "./primitives";
import type { Tone } from "./primitives";

export const truckStatusTone = (status: string): Tone => {
  if (status === "Queued") return "amber";
  if (status === "Exiting" || status === "Departed" || status === "Back to terminal") return "moss";
  if (status === "Handling" || /^(Loading|Unloading|Grounding|Picking|Delivering)/.test(status)) return "signal";
  return "harbor";
};

export function TruckCard({ id }: { id: string }) {
  useSimTick();
  const { closeOverride } = usePort();
  const locale = useLocale();
  const t = useT();
  const truck = truckById(id);
  if (!truck) return null;
  const status = sim.truckStatus[truck.id] ?? "—";
  const minutes = Math.max(0, Math.round((truck.baseWait ?? 1) + simElapsedMin()));

  return (
    <Panel className="w-full p-4" aria-label={t("truck.aria", { plate: truck.plate })}>
      <PanelHeader
        eyebrow={
          truck.kind === "itv"
            ? t("truck.itvEyebrow")
            : truck.kind === "drayage"
              ? t("truck.drayageEyebrow")
              : t("truck.externalEyebrow", { gate: truck.gate ?? "" })
        }
        title={<span className="font-mono">{truck.plate}</span>}
        icon={<TruckIcon className="h-5 w-5" />}
        right={
          <IconButton label={t("common.close")} onClick={closeOverride}>
            <X className="h-4 w-4" />
          </IconButton>
        }
      />
      <div className="mt-3 flex items-center gap-2 pl-[52px]">
        <StatusChip tone={truckStatusTone(status)}>{txTruckStatus(status, locale)}</StatusChip>
        <span className="text-[12px] text-slate">{t("truck.following")}</span>
      </div>
      <dl className="mt-4">
        <DefRow label={t("truck.haulier")} mono={false}>
          {truck.carrier}
        </DefRow>
        <DefRow label={t("truck.driver")} mono={false}>
          {truck.driver}
        </DefRow>
        {truck.trip ? (
          <DefRow label={t("truck.run")} mono={false}>
            {truck.facilityId ? (
              <Link to={`/logistics/${truck.facilityId}`} className="text-harbor underline-offset-2 hover:underline">
                {txTruckTrip(truck.trip, locale)}
              </Link>
            ) : (
              txTruckTrip(truck.trip, locale)
            )}
          </DefRow>
        ) : null}
        {truck.gate ? <DefRow label={t("truck.gateLane")} mono={false}>{truck.gate}</DefRow> : null}
        {truck.kind === "drayage" ? null : (
          <DefRow label={t("truck.timeInTerminal")}>
            {minutes} {t("kpi.min")}
          </DefRow>
        )}
        <DefRow label={t("truck.type")}>{truck.kind === "itv" ? t("truck.itvType") : t("truck.chassisType")}</DefRow>
        {truck.shipmentId ? (
          <DefRow label={t("truck.shipment")}>
            <Link to={`/shipments/${truck.shipmentId}`} className="text-harbor underline-offset-2 hover:underline">
              #{truck.shipmentId}
            </Link>
          </DefRow>
        ) : null}
      </dl>
    </Panel>
  );
}
