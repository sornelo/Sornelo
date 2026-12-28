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
      className="davrilo-confirm-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) onCancel();
      }}
    >
      <section
        className="davrilo-confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="davrilo-confirm-title"
        aria-describedby="davrilo-confirm-message"
      >
        {eyebrow && <span className="davrilo-confirm-eyebrow">{eyebrow}</span>}
        <h2 id="davrilo-confirm-title">{title}</h2>
        <p id="davrilo-confirm-message">{message}</p>
        {errorMessage && <p className="davrilo-confirm-error" role="alert">{errorMessage}</p>}
        <div className="davrilo-confirm-actions">
          <button type="button" className="davrilo-confirm-cancel" onClick={onCancel} disabled={isPending} autoFocus>
            {cancelText}
          </button>
          <button type="button" className="davrilo-confirm-submit" onClick={onConfirm} disabled={isPending}>
            {isPending ? 'Please wait...' : confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
