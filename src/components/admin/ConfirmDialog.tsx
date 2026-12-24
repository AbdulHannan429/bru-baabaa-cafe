import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  tone?: 'danger' | 'neutral';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  busy = false,
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [busy, onCancel, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !busy && onCancel()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2b1a12]/45 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            key="confirm-panel"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-3xl border border-[var(--bbw-line)] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {tone === 'danger' && (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c67b63]/40 bg-[#fdf2ee] text-[#8a3a22]">
                    <AlertTriangle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                )}
                <h2
                  id="confirm-dialog-title"
                  className="font-playfair m-0 text-[22px] font-bold leading-tight text-[var(--bbw-ink)]"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                aria-label="Close confirmation"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white text-[var(--bbw-cocoa)] hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <p className="mt-3 mb-6 text-[14.5px] leading-[1.55] text-[var(--bbw-cocoa)]">
              {message}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[var(--bbw-line)] bg-white px-5 text-[14px] font-bold text-[var(--bbw-cocoa)] transition-colors hover:border-[var(--bbw-caramel)] hover:bg-[var(--bbw-soft)] disabled:opacity-50 cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className={`inline-flex min-h-[42px] items-center justify-center rounded-full px-5 text-[14px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-55 cursor-pointer ${
                  tone === 'danger' ? 'bg-[#8a3a22]' : 'bg-[var(--bbw-ink)]'
                }`}
              >
                {busy ? 'Working…' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
