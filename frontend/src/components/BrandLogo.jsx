import logoLight from "../assets/logo-light.png";
import logoDark from "../assets/logo-dark.png";
import { SITE_CONFIG } from "../config/siteConfig";

/**
 * Logo 1:1 JimbaranDrive yang otomatis menyesuaikan tema Light & Dark Mode.
 */
export default function BrandLogo({ className = "h-9 w-9" }) {
  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10 shadow-sm shrink-0 bg-[#F4F6FB] dark:bg-[#111B33] ${className}`}
    >
      <img
        src={logoLight}
        alt={`Logo ${SITE_CONFIG.brandName}`}
        className="h-full w-full object-cover dark:hidden"
      />
      <img
        src={logoDark}
        alt={`Logo ${SITE_CONFIG.brandName}`}
        className="hidden h-full w-full object-cover dark:block"
      />
    </div>
  );
}
