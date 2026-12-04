import { useCallback, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { useFileImport } from "../hooks/useFileImport";
import { usePointerDownOutside } from "../hooks/usePointerDownOutside";
import { CameraIcon, PlusIcon, UploadIcon } from "../icons/ui";

const FILE_TYPES = ".pdf,.txt,application/pdf,text/plain";

function nextIndex(key: string, current: number, count: number): number | undefined {
  switch (key) {
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return undefined;
  }
}

export function AddMenu() {
  const { t } = useTranslation();
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const focusPlus = useCallback(() => {
    plusRef.current?.focus();
  }, []);
  const importFile = useFileImport(focusPlus);

  const close = useCallback(() => {
    setOpen(false);
  }, []);
  usePointerDownOutside(wrapRef, open, close);

  const openAt = (index: number) => {
    flushSync(() => {
      setOpen(true);
    });
    itemRefs.current.at(index)?.focus();
  };

  const closeAndFocusPlus = () => {
    flushSync(() => {
      setOpen(false);
    });
    focusPlus();
  };

  const onPlusKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    openAt(event.key === "ArrowDown" ? 0 : -1);
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAndFocusPlus();
      return;
    }
    if (event.key === "Tab") {
      close();
      return;
    }
    const items = itemRefs.current.filter((item) => item !== null);
    const current = items.findIndex((item) => item === event.target);
    const target = nextIndex(event.key, current, items.length);
    if (target === undefined) return;
    event.preventDefault();
    items[target]?.focus();
  };

  const chooseFile = () => {
    closeAndFocusPlus();
    fileRef.current?.click();
  };

  return (
    <div className="plus-wrap" ref={wrapRef}>
      <button
        ref={plusRef}
        type="button"
        className="icon-btn"
        aria-label={t("add")}
        title={t("add")}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          if (open) close();
          else openAt(0);
        }}
        onKeyDown={onPlusKeyDown}
      >
        <PlusIcon />
      </button>
      <div
        className="menu"
        id={menuId}
        role="menu"
        aria-label={t("add")}
        hidden={!open}
        onKeyDown={onMenuKeyDown}
      >
        <button
          ref={(element) => {
            itemRefs.current[0] = element;
          }}
          type="button"
          role="menuitem"
          tabIndex={-1}
          onClick={chooseFile}
        >
          <UploadIcon />
          <span>{t("upload")}</span>
        </button>
        <button
          ref={(element) => {
            itemRefs.current[1] = element;
          }}
          type="button"
          role="menuitem"
          tabIndex={-1}
          aria-disabled="true"
        >
          <CameraIcon />
          <span>{t("photo")}</span>
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        className="sr"
        tabIndex={-1}
        aria-hidden="true"
        accept={FILE_TYPES}
        onChange={(event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          input.value = "";
          if (file) void importFile(file);
        }}
      />
    </div>
  );
}
