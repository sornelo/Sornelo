import React, { useEffect } from 'react';
import './ConfirmActionDialog.css';

export default function ConfirmActionDialog({
  eyebrow,
  title,
  message,
  confirmText,
  cancelText = 'Cancel',
  errorMessage = '',
  isPending = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isPending) onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isPending, onCancel]);

  return (
    <div
      className="sornelo-confirm-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) onCancel();
      }}
    >
      <section
        className="sornelo-confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="sornelo-confirm-title"
        aria-describedby="sornelo-confirm-message"
      >
        {eyebrow && <span className="sornelo-confirm-eyebrow">{eyebrow}</span>}
        <h2 id="sornelo-confirm-title">{title}</h2>
        <p id="sornelo-confirm-message">{message}</p>
        {errorMessage && <p className="sornelo-confirm-error" role="alert">{errorMessage}</p>}
        <div className="sornelo-confirm-actions">
          <button type="button" className="sornelo-confirm-cancel" onClick={onCancel} disabled={isPending} autoFocus>
            {cancelText}
          </button>
          <button type="button" className="sornelo-confirm-submit" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Please wait...' : confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
