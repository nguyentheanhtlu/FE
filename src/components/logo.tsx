import { branding } from "@/config/branding";
import Image from "next/image";

type LogoProps = {
  /** Chỉ icon (menu mobile / header hẹp). */
  compact?: boolean;
};

export function Logo({ compact = false }: LogoProps) {
  if (compact) {
    return (
      <Image
        src="/images/logo/logo-icon.svg"
        width={32}
        height={32}
        alt=""
        className="shrink-0"
        role="presentation"
        priority
      />
    );
  }

  return (
    <div className="flex max-w-[13rem] items-center gap-3">
      <Image
        src="/images/logo/logo-icon.svg"
        width={36}
        height={36}
        alt=""
        className="shrink-0"
        role="presentation"
        priority
      />
      <div className="min-w-0 leading-tight">
        <span className="block truncate text-lg font-bold tracking-tight text-dark dark:text-white">
          {branding.siteName}
        </span>
        <span className="block truncate text-xs font-medium text-dark-6">
          {branding.siteShortTagline}
        </span>
      </div>
    </div>
  );
}
