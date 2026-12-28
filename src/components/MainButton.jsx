import { Icon } from "./Icon.jsx";

/** Tombol aprikot. Hanya satu di setiap layar. Ketukan ganda dihitung sekali, supaya layar berikutnya tidak ikut terlewati. */
export function MainButton({ children, className = "", onClick, ...props }) {
  const once = (event) => (event.detail > 1 ? event.preventDefault() : onClick?.(event));
  return (
    <button type="button" className={`main-button ${className}`} {...props} onClick={once}>
      <span key={typeof children === "string" ? children : "isi"}>{children}</span>
      <Icon name="arrow" />
    </button>
  );
}
