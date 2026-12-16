import { Link } from "react-router-dom";
import { useT } from "@/state/i18n";

const NotFound = () => {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="panel max-w-sm p-8 text-center">
        <p className="font-mono text-[44px] font-bold text-signal">{t("app.notFoundTitle")}</p>
        <h1 className="mt-1 text-[18px] font-bold text-ink">{t("app.notFoundHeading")}</h1>
        <p className="mt-1 text-[13px] text-slate">{t("app.notFoundDesc")}</p>
        <Link to="/" className="mt-5 inline-flex h-10 items-center rounded-[11px] bg-ink px-4 text-[13.5px] font-semibold text-paper hover:bg-ink/90">
          {t("app.returnHome")}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
