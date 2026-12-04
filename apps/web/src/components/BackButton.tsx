import { useTranslation } from "react-i18next";
import { ArrowLeftIcon } from "../icons/ui";

interface BackButtonProps {
  readonly onClick: () => void;
}

export function BackButton({ onClick }: BackButtonProps) {
  const { t } = useTranslation();
  return (
    <button type="button" className="volver" onClick={onClick}>
      <span className="flecha">
        <ArrowLeftIcon />
      </span>
      {t("nav.back")}
    </button>
  );
}
