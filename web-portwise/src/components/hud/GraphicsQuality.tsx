import { useEffect } from "react";
import { Check, Gauge, Sparkles, Zap, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GRAPHICS_PROFILES, graphics, useGraphics } from "@/state/graphics";
import type { GraphicsMode, GraphicsTier } from "@/state/graphics";
import { useLocale, useT } from "@/state/i18n";
import { txGraphicsTier } from "@/state/domainI18n";
import { cn } from "@/lib/utils";

const isTypingTarget = (e: KeyboardEvent): boolean =>
  Boolean((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable='true'], [role='dialog']"));

const TIERS: readonly GraphicsTier[] = ["low", "balanced", "high"];

function TierIcon({ mode, className }: { mode: GraphicsMode; className?: string }) {
  if (mode === "low") return <Zap className={className} />;
  if (mode === "balanced") return <Gauge className={className} />;
  if (mode === "high") return <Sparkles className={className} />;
  return <SlidersHorizontal className={className} />;
}

interface OptionProps {
  mode: GraphicsMode;
  title: string;
  blurb: string;
  spec: string;
  isActive: boolean;
}

function Option({ mode, title, blurb, spec, isActive }: OptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isActive}
      onClick={() => graphics.set(mode)}
      className={cn(
        "flex w-full items-center gap-3 rounded-[12px] border px-2.5 py-2 text-left transition-[background-color,border-color] duration-200",
        isActive ? "border-ink bg-ink text-paper" : "border-transparent hover:bg-sand",
      )}
    >
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[9px]", isActive ? "bg-white/10 text-paper" : "bg-sand text-ink")}>
        <TierIcon mode={mode} className="h-[17px] w-[17px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[13.5px] font-bold leading-tight">{title}</span>
          <span className={cn("shrink-0 font-mono text-[11px] font-semibold tnum", isActive ? "text-paper/75" : "text-slate")}>{spec}</span>
        </span>
        <span className={cn("mt-0.5 block text-[11.5px] leading-snug", isActive ? "text-paper/70" : "text-slate")}>{blurb}</span>
      </span>
      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", isActive ? "border-transparent bg-signal text-white" : "border-hairline")}>
        {isActive ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

/**
 * Camera-rail control for 3D graphics quality (Auto / Low / Balanced / High).
 * Applies live without reloading or resetting the camera. Shortcut: G cycles modes.
 */
export function GraphicsQualityButton() {
  const { mode, detected, tier } = useGraphics();
  const locale = useLocale();
  const t = useT();
  const isManual = mode !== "auto";
  const detectedCopy = txGraphicsTier(detected, locale);
  const activeCopy = txGraphicsTier(tier, locale);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.toLowerCase() !== "g" || isTypingTarget(e)) return;
      graphics.cycle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const label = isManual
    ? t("gfx.buttonAria", { tier: activeCopy.label })
    : t("gfx.buttonAutoAria", { tier: detectedCopy.label });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          title={label}
          data-haptic="medium"
          className={cn(
            "flex h-11 items-center justify-center gap-2 rounded-[14px] border shadow-panel transition-[background-color,border-color,width,transform] duration-300 active:scale-95 lg:h-10 lg:rounded-[12px]",
            isManual ? "border-ink bg-ink px-3 text-paper hover:bg-[#1C3157]" : "w-11 border-hairline bg-paper text-ink hover:bg-sand lg:w-10",
          )}
        >
          <Gauge className="h-[18px] w-[18px] shrink-0" />
          {isManual ? <span className="whitespace-nowrap font-mono text-[12px] font-semibold">{activeCopy.shortLabel}</span> : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        sideOffset={10}
        collisionPadding={12}
        className="w-[min(344px,calc(100vw-80px))] rounded-[18px] border-hairline bg-paper p-3 text-ink shadow-lift"
      >
        <div className="flex items-baseline justify-between gap-2 px-1.5 pb-2 pt-0.5">
          <div>
            <p className="eyebrow">{t("gfx.eyebrow")}</p>
            <p className="mt-0.5 text-[15px] font-bold">{t("gfx.title")}</p>
          </div>
          <span className="font-mono text-[11px] font-semibold text-slate tnum">{t("gfx.activeBadge", { tier: activeCopy.label })}</span>
        </div>
        <div role="radiogroup" aria-label={t("gfx.title")} className="flex flex-col gap-1">
          <Option
            mode="auto"
            title={t("gfx.autoPrefix", { tier: detectedCopy.label })}
            blurb={t("gfx.autoDesc")}
            spec={`${GRAPHICS_PROFILES[detected].dprMax}×`}
            isActive={mode === "auto"}
          />
          {TIERS.map((tierId) => {
            const p = GRAPHICS_PROFILES[tierId];
            const copy = txGraphicsTier(tierId, locale);
            const spec = p.shadows ? `${p.shadowMapSize === 2048 ? "2K" : "1K"} · ${p.dprMax}×` : t("gfx.noShadows", { dpr: p.dprMax });
            return <Option key={tierId} mode={tierId} title={copy.label} blurb={copy.blurb} spec={spec} isActive={mode === tierId} />;
          })}
        </div>
        <p className="mt-2.5 border-t border-hairline px-1.5 pt-2.5 text-[11.5px] leading-snug text-slate">
          {t("gfx.hintPre")} <span className="rounded-[5px] bg-sand px-1 font-mono text-[11px] font-semibold text-ink">G</span> {t("gfx.hintPost")}
        </p>
      </PopoverContent>
    </Popover>
  );
}
