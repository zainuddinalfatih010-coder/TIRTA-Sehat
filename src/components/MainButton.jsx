import { Icon } from "./Icon.jsx";

/** Tombol aprikot. Hanya satu di setiap layar. */
export function MainButton({ children, className = "", ...props }) {
  return (
    <button type="button" className={`main-button ${className}`} {...props}>
      <span key={typeof children === "string" ? children : "isi"}>{children}</span>
      <Icon name="arrow" />
    </button>
  );
}
