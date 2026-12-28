import { useContext } from "react";
import { createPortal } from "react-dom";
import { DockSlot } from "../state/dockSlot.js";
import { PHONE, useMedia } from "../state/useMedia.js";

/** Tombol utama halaman. Di HP pindah ke dalam dok, di laptop tetap di tempatnya, dengan className kalau perlu pembungkus. */
export function DockAction({ className, children }) {
  const slot = useContext(DockSlot);
  const phone = useMedia(PHONE);
  if (phone) return slot && createPortal(children, slot);
  return className ? <div className={className}>{children}</div> : children;
}
