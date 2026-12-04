import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { BRAND_NAME, PRODUCT_NAME } from "../lib/brand";
import "./Logo.css";

export type LogoProps =
  { readonly size: "large" } | { readonly size: "small"; readonly onHome: () => void };

function LogoArt() {
  return (
    <>
      <span className="wordmark" aria-hidden="true" />
      <span className="er" aria-hidden="true">
        {PRODUCT_NAME}
      </span>
    </>
  );
}

function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function SmallLogo({ onHome }: { readonly onHome: () => void }) {
  const { t } = useTranslation();
  return (
    <a
      className="logo logo-small"
      href={import.meta.env.BASE_URL}
      aria-label={`${BRAND_NAME} · ${t("home")}`}
      onClick={(event) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        onHome();
      }}
    >
      <LogoArt />
    </a>
  );
}

export function Logo(props: LogoProps) {
  if (props.size === "small") return <SmallLogo onHome={props.onHome} />;
  return (
    <h1 className="logo">
      <span className="sr">{BRAND_NAME}</span>
      <LogoArt />
    </h1>
  );
}
