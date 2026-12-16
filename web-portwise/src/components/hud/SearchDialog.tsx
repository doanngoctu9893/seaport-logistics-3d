import { useMemo, useState } from "react";
import { Boxes, Container as ContainerIcon, Package, Ship, Truck } from "lucide-react";
import { FACILITIES } from "@/data/facilities";
import { FacilityIcon } from "./FacilityIcon";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { QUAY_CRANES, TRUCKS, VESSELS, YARD_BLOCKS } from "@/data/port";
import { CONTAINERS, FEATURED_SHIPMENT_IDS, shipmentById } from "@/data/containers";
import type { Selection } from "@/data/types";
import { usePort } from "@/state/PortProvider";
import { useLocale, useT } from "@/state/i18n";
import { txFacility } from "@/state/domainI18n";
import { CraneGlyph } from "./primitives";

const norm = (s: string): string => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[\s.\-#]/g, "");

export function SearchDialog() {
  const { searchOpen, setSearchOpen, open } = usePort();
  const locale = useLocale();
  const t = useT();
  const [q, setQ] = useState<string>("");
  const nq = norm(q);

  const results = useMemo(() => {
    const has = (s: string) => nq.length === 0 || norm(s).includes(nq);
    const containers = nq.length >= 2 ? CONTAINERS.filter((c) => norm(c.id).includes(nq) || norm(c.position).includes(nq)).slice(0, 8) : CONTAINERS.filter((c) => c.shipmentId === "SHP-20931");
    const shipmentIds = new Set<string>(FEATURED_SHIPMENT_IDS.filter((id) => has(id)));
    const m = /(\d{5})/.exec(q);
    if (m && shipmentById(`SHP-${m[1]}`)) shipmentIds.add(`SHP-${m[1]}`);
    return {
      vessels: VESSELS.filter((v) => has(v.name) || has(v.imo) || has(v.line)),
      cranes: QUAY_CRANES.filter((c) => has(c.id)),
      trucks: TRUCKS.filter((tr) => has(tr.plate) || has(tr.carrier)),
      blocks: YARD_BLOCKS.filter((b) => has(`block ${b.id}`) || has(b.id)),
      facilities:
        nq.length >= 2
          ? FACILITIES.filter((f) => {
              const vi = txFacility(f, "vi");
              return has(f.name) || has(f.short) || has(f.operator) || has(f.group) || has(vi.name) || has(vi.short) || has(vi.group);
            })
          : [],
      containers,
      shipments: Array.from(shipmentIds),
    };
  }, [nq, q]);

  const go = (sel: Selection) => {
    setSearchOpen(false);
    setQ("");
    open(sel);
  };

  return (
    <CommandDialog open={searchOpen} onOpenChange={setSearchOpen} shouldFilter={false}>
      <CommandInput placeholder={t("search.placeholder")} value={q} onValueChange={setQ} />
      <CommandList className="max-h-[min(420px,calc(100dvh-140px))] overscroll-contain">
        <CommandEmpty>{t("search.empty", { q })}</CommandEmpty>
        {results.vessels.length ? (
          <CommandGroup heading={t("search.vessels")}>
            {results.vessels.map((v) => (
              <CommandItem key={v.id} value={`vessel-${v.id}`} onSelect={() => go({ kind: "vessel", id: v.id })}>
                <Ship className="mr-2 h-4 w-4 text-slate" />
                <span className="font-semibold">{v.name}</span>
                <span className="ml-auto text-xs text-slate">{t("search.berthEta", { berth: v.berth, eta: v.eta })}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results.facilities.length ? (
          <CommandGroup heading={t("search.facilities")}>
            {results.facilities.map((f) => {
              const lf = txFacility(f, locale);
              return (
                <CommandItem key={f.id} value={`facility-${f.id}`} onSelect={() => go({ kind: "facility", id: f.id })}>
                  <FacilityIcon kind={f.kind} className="mr-2 h-4 w-4 text-slate" />
                  <span className="font-semibold">{lf.name}</span>
                  <span className="ml-auto text-xs text-slate">{lf.group}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ) : null}
        {results.containers.length ? (
          <CommandGroup heading={t("search.containers")}>
            {results.containers.map((c) => (
              <CommandItem key={c.id} value={`container-${c.id}`} onSelect={() => go({ kind: "container", id: c.id })}>
                <ContainerIcon className="mr-2 h-4 w-4 text-slate" />
                <span className="font-mono font-semibold">{c.code}</span>
                <span className="ml-auto font-mono text-xs text-slate">{c.position}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results.shipments.length ? (
          <CommandGroup heading={t("search.shipments")}>
            {results.shipments.map((id) => {
              const s = shipmentById(id);
              return (
                <CommandItem key={id} value={`shipment-${id}`} onSelect={() => go({ kind: "shipment", id })}>
                  <Package className="mr-2 h-4 w-4 text-slate" />
                  <span className="font-mono font-semibold">#{id}</span>
                  <span className="ml-auto truncate text-xs text-slate">{s?.destination}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ) : null}
        {results.trucks.length ? (
          <CommandGroup heading={t("search.trucks")}>
            {results.trucks.map((tr) => (
              <CommandItem key={tr.id} value={`truck-${tr.id}`} onSelect={() => go({ kind: "truck", id: tr.id })}>
                <Truck className="mr-2 h-4 w-4 text-slate" />
                <span className="font-mono font-semibold">{tr.plate}</span>
                <span className="ml-auto text-xs text-slate">{tr.carrier}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results.cranes.length ? (
          <CommandGroup heading={t("search.cranes")}>
            {results.cranes.map((c) => (
              <CommandItem key={c.id} value={`crane-${c.id}`} onSelect={() => go({ kind: "crane", id: c.id })}>
                <CraneGlyph className="mr-2 h-4 w-4 text-slate" />
                <span className="font-mono font-semibold">{c.id}</span>
                <span className="ml-auto text-xs text-slate">{t("berth.berthN", { n: c.berth })}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
        {results.blocks.length ? (
          <CommandGroup heading={t("search.blocks")}>
            {results.blocks.map((b) => (
              <CommandItem key={b.id} value={`block-${b.id}`} onSelect={() => go({ kind: "block", id: b.id })}>
                <Boxes className="mr-2 h-4 w-4 text-slate" />
                <span className="font-semibold">{t("yard.blockTitle", { id: b.id })}</span>
                <span className="ml-auto font-mono text-xs text-slate">{Math.round(b.fill * 100)}%</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
