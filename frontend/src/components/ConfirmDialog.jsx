import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "./ConfirmDialog.css";

/**
 * Модальне вікно (замість window.confirm / window.alert).
 * showCancel={false}: інформаційне вікно з однією кнопкою.
 * Закривається по Escape, кліку на фон і кнопці «Скасувати».
 * Рендериться в document.body, тому не залежить від батьківських елементів.
 */
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Підтвердити",
  cancelLabel = "Скасувати",
  danger = false,
  showCancel = true,
  loading = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const confirmRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const loadingRef = useRef(loading);

  // Свіжі значення без перезапуску ефекту (інакше фокус збивався б при кожному рендері)
  useEffect(() => {
    onCancelRef.current = onCancel;
    loadingRef.current = loading;
  });

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    (cancelRef.current ?? confirmRef.current)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loadingRef.current) onCancelRef.current();
    };

    // Блокуємо прокрутку сторінки під вікном
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="confirm-overlay"
      // Portal не заважає React-подіям спливати до батьківських компонентів
      // (наприклад, до клікабельної картки оголошення), тому зупиняємо їх тут
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <div className={`confirm-icon${danger ? " danger" : ""}`} aria-hidden="true">
          {danger ? "!" : "?"}
        </div>

        <h2 id="confirm-dialog-title">{title}</h2>
        {message && <p id="confirm-dialog-message">{message}</p>}

        <div className="confirm-actions">
          {showCancel && (
            <button
              type="button"
              className="confirm-btn confirm-btn-secondary"
              onClick={onCancel}
              disabled={loading}
              ref={cancelRef}
            >
              {cancelLabel}
            </button>
          )}

          <button
            type="button"
            className={`confirm-btn ${danger ? "confirm-btn-danger" : "confirm-btn-primary"}`}
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading}
            ref={confirmRef}
          >
            {loading && <span className="btn-spinner" aria-hidden="true" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ConfirmDialog;
