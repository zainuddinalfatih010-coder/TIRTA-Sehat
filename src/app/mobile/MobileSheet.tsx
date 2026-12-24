import { useEffect, useRef, type ReactNode } from "react";
import { X } from "@phosphor-icons/react";
import { t } from "../../i18n";

export function MobileSheet({
  title,
  subtitle,
  onClose,
  footer,
  tall = false,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  tall?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open && typeof el.showModal === "function") {
      try {
        el.showModal();
      } catch {
        // Fallback when unit-test DOM stubs omit showModal.
      }
    }
    return () => {
      if (el.open && typeof el.close === "function") el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-label={t(title)}
      className={`tm-sheet${tall ? " is-tall" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tm-sheet-panel">
        <div className="tm-sheet-grab" aria-hidden="true" />
        <header className="tm-sheet-head">
          <div className="tm-sheet-titles">
            <h2>{t(title)}</h2>
            {subtitle && <p>{t(subtitle)}</p>}
          </div>
          <button type="button" className="tm-icon-btn" aria-label={t("Tutup panel")} onClick={onClose}>
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </header>
        <div className="tm-sheet-body">{children}</div>
        {footer && <footer className="tm-sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}

/**
 * Centered setup / decision modal (visually distinct from bottom-sheet edits)
 * used for mandatory first-time inputs or quick conflict resolution.
 */
export function MobileCenterModal({
  kicker,
  title,
  subtitle,
  onClose,
  dismissible = true,
  footer,
  children,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  dismissible?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open && typeof el.showModal === "function") {
      try {
        el.showModal();
      } catch {
        // Fallback when unit-test DOM stubs omit showModal.
      }
    }
    return () => {
      if (el.open && typeof el.close === "function") el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-modal="true"
      aria-label={t(title)}
      className="tm-center-dialog"
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible && onClose) onClose();
      }}
      onClick={(e) => {
        if (dismissible && onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tm-center-card">
        <header className="tm-center-head">
          <div className="tm-sheet-titles">
            {kicker && <span className="tm-center-kicker">{t(kicker)}</span>}
            <h2>{t(title)}</h2>
            {subtitle && <p>{t(subtitle)}</p>}
          </div>
          {dismissible && onClose && (
            <button type="button" className="tm-icon-btn" aria-label={t("Tutup dialog")} onClick={onClose}>
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
        </header>
        <div className="tm-center-body">{children}</div>
        {footer && <footer className="tm-center-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
