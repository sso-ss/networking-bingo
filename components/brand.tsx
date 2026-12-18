import { t } from "@/lib/i18n";
import { BRAND } from "@/lib/config";
import { participantPath } from "@/lib/client-api";
export function Brand({ admin = false }: { admin?: boolean }) {
  return <header className="topbar"><a className="brand" href={participantPath()} aria-label={`${BRAND.name} ${t("참가 화면")}`}><span className="brand-placeholder">{BRAND.logoText}</span><span className="brand-sub">{BRAND.eventLabel}</span></a>{admin && <span className="edition">HOST CONTROL</span>}</header>;
}
