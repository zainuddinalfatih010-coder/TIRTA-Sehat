import { Trash } from "@phosphor-icons/react";
import { t } from "../../i18n";
import { MobileCenterModal } from "./MobileSheet";

/** Deleting a project cannot be undone, so it always takes a second, explicit step. */
export function DeleteProjectDialog({
  name,
  onCancel,
  onConfirm,
}: {
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <MobileCenterModal
      title={t("Hapus proyek ini?")}
      subtitle={t('"{0}" dan semua datanya akan dihapus dari perangkat ini. Tindakan ini tidak bisa dibatalkan.', name)}
      onClose={onCancel}
      footer={
        <div className="tm-confirm-actions">
          <button type="button" className="tm-btn-pale" autoFocus onClick={onCancel}>
            {t("Batal")}
          </button>
          <button type="button" className="tm-btn-danger" onClick={onConfirm}>
            <Trash size={16} weight="duotone" aria-hidden="true" />
            <span>{t("Hapus proyek")}</span>
          </button>
        </div>
      }
    >
      <p className="tm-confirm-hint">
        {t("Unduh cadangan dari menu proyek dulu jika datanya masih dibutuhkan.")}
      </p>
    </MobileCenterModal>
  );
}
