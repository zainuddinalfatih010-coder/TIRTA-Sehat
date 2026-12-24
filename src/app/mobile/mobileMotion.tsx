import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domMax, m } from "motion/react";
import { CaretDown, Check, X } from "@phosphor-icons/react";
import { t } from "../../i18n";

export const MOBILE_EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING_SNAPPY = { type: "spring" as const, stiffness: 520, damping: 34, mass: 0.8 };
export const SPRING_POP = { type: "spring" as const, stiffness: 460, damping: 28 };

export function MobileMotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/**
 * Directional GPU slide for switching pages/tabs without flicker or duplicate exit DOM.
 */
export function DirectionalPane({
  paneKey,
  direction = 1,
  className = "tm-motion-pane",
  children,
}: {
  paneKey: string;
  direction?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <m.div
      key={paneKey}
      className={className}
      initial={{ opacity: 0.72, x: direction >= 0 ? 22 : -22 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: MOBILE_EASE }}
    >
      {children}
    </m.div>
  );
}

/**
 * Animate UI-inspired Morphing Text: shared letters glide smoothly into their new positions
 * while incoming/outgoing letters pop cleanly on GPU transforms.
 */
export function MorphText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const chars = Array.from(text);
  const seen: Record<string, number> = {};
  const tokens = chars.map((ch) => {
    const keyChar = ch.toLowerCase();
    const count = (seen[keyChar] ?? 0) + 1;
    seen[keyChar] = count;
    return { id: `${keyChar}-${count}`, ch };
  });

  return (
    <span className={className ? `tm-morph-text ${className}` : "tm-morph-text"}>
      <span className="tm-sr-only">{t(text)}</span>
      <span className="tm-morph-track" aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {tokens.map(({ id, ch }) => (
            <m.span
              key={id}
              layout="position"
              className="tm-morph-char"
              initial={{ opacity: 0, y: 7, scale: 0.84 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -7, scale: 0.84 }}
              transition={{ duration: 0.22, ease: MOBILE_EASE }}
            >
              {ch === " " ? "\u00A0" : t(ch)}
            </m.span>
          ))}
        </AnimatePresence>
      </span>
    </span>
  );
}

/**
 * Animate UI-inspired Input with GPU focus underline, typing micro-pulse, and spring clear button.
 */
export function AnimatedInput({
  value,
  onChange,
  onClear,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
}) {
  const [focused, setFocused] = useState(false);
  const [pulse, setPulse] = useState(0);

  return (
    <div className={`tm-anim-input-wrap${focused ? " is-focused" : ""}${value ? " has-value" : ""}`}>
      <input
        {...rest}
        className={className}
        value={value}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setPulse((p) => p + 1);
        }}
      />
      <AnimatePresence>
        {value.length > 0 && onClear && (
          <m.button
            key="clear-btn"
            type="button"
            className="tm-input-clear"
            aria-label={t("Hapus teks")}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={SPRING_POP}
            whileTap={{ scale: 0.86 }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClear}
          >
            <X size={12} weight="bold" aria-hidden="true" />
          </m.button>
        )}
      </AnimatePresence>
      <m.span
        key={focused ? `bar-${pulse}` : "bar-idle"}
        className="tm-input-accent-bar"
        aria-hidden="true"
        initial={focused && pulse > 0 ? { scaleX: 0.94, opacity: 0.85 } : false}
        animate={{ scaleX: focused ? 1 : 0, opacity: focused ? 1 : 0 }}
        transition={{ duration: 0.18, ease: MOBILE_EASE }}
      />
    </div>
  );
}

export type DropdownOption = {
  id: string;
  label: string;
  sublabel?: string;
  active?: boolean;
  dividerBefore?: boolean;
  onSelect: () => void;
};

/**
 * Animate UI-inspired Spring Dropdown Menu with rotating caret and staggered options.
 */
export function AnimatedDropdown({
  triggerLabel,
  triggerAriaLabel,
  triggerIcon,
  triggerClassName = "tm-rain-pill",
  options,
}: {
  triggerLabel: string;
  triggerAriaLabel: string;
  triggerIcon?: ReactNode;
  triggerClassName?: string;
  options: DropdownOption[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="tm-dropdown-root">
      <m.button
        type="button"
        className={triggerClassName}
        aria-label={t(triggerAriaLabel)}
        aria-expanded={open}
        aria-haspopup="menu"
        whileTap={{ scale: 0.96 }}
        transition={{ duration: 0.12 }}
        onClick={() => setOpen((prev) => !prev)}
      >
        {triggerIcon}
        <MorphText text={triggerLabel} />
        <m.span
          className="tm-dropdown-caret"
          aria-hidden="true"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2, ease: MOBILE_EASE }}
        >
          <CaretDown size={13} weight="bold" />
        </m.span>
      </m.button>

      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            className="tm-dropdown-menu"
            initial={{ opacity: 0, scale: 0.94, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.16, ease: MOBILE_EASE }}
          >
            {options.map((opt, idx) => (
              <m.button
                key={opt.id}
                type="button"
                role="menuitem"
                className={`tm-dropdown-item${opt.active ? " is-active" : ""}${opt.dividerBefore ? " has-divider" : ""}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.14, delay: Math.min(idx, 5) * 0.025, ease: MOBILE_EASE }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setOpen(false);
                  opt.onSelect();
                }}
              >
                <span className="tm-dropdown-item-text">
                  <strong>{t(opt.label)}</strong>
                  {opt.sublabel && <small>{t(opt.sublabel)}</small>}
                </span>
                {opt.active && <Check size={14} weight="bold" className="tm-dropdown-check" aria-hidden="true" />}
              </m.button>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Shared layoutId spring underline for `.tm-underline-tabs` buttons. */
export function TabUnderline({ layoutId }: { layoutId: string }) {
  return (
    <m.span
      layoutId={layoutId}
      className="tm-tab-underline"
      aria-hidden="true"
      transition={SPRING_SNAPPY}
    />
  );
}

/** Shared layoutId spring pill for `.tm-seg` buttons. */
export function SegPill({ layoutId, className = "tm-seg-active-pill" }: { layoutId: string; className?: string }) {
  return (
    <m.span
      layoutId={layoutId}
      className={className}
      aria-hidden="true"
      transition={SPRING_SNAPPY}
    />
  );
}

/**
 * Animate UI-inspired rolling digit counter: only the active digit lives in the DOM
 * (preserving clean textContent & minimal nodes) while sliding vertically on change.
 */
export function SlidingNumber({ value }: { value: string }) {
  return (
    <span className="tm-sliding-num">
      {Array.from(value).map((ch, idx) => {
        const isDigit = ch >= "0" && ch <= "9";
        if (!isDigit) {
          return (
            <span key={`sep-${idx}-${ch}`} className="tm-slide-sep">
              {t(ch)}
            </span>
          );
        }
        return (
          <span key={`pos-${value.length - idx}`} className="tm-slide-digit">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span
                key={ch}
                className="tm-slide-cell"
                initial={{ y: "85%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-85%", opacity: 0 }}
                transition={{ duration: 0.22, ease: MOBILE_EASE }}
              >
                {t(ch)}
              </m.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}

/** Animate UI-inspired SVG stroke-draw checkmark. */
export function AnimatedCheckIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <m.path
        d="M2.8 7.3L5.7 10.2L11.4 3.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.2, ease: MOBILE_EASE }}
      />
    </svg>
  );
}

export { AnimatePresence, m };
