import { useEffect } from 'react';

interface ExitDialogProps {
  /** Saves the project, then closes the window. */
  onSaveAndExit: () => void;
  /** Closes the window without writing anything. */
  onExit: () => void;
  /** Keeps the window open. */
  onCancel: () => void;
  /** Disables the buttons while a save is in flight. */
  busy?: boolean;
}

export function ExitDialog({
  onSaveAndExit,
  onExit,
  onCancel,
  busy = false,
}: ExitDialogProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/20 p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-dialog-title"
        aria-describedby="exit-dialog-message"
        className="w-full max-w-md border border-line bg-surface p-5"
      >
        <h2 id="exit-dialog-title" className="text-sm font-semibold text-ink">
          退出前保存？
        </h2>
        <p
          id="exit-dialog-message"
          className="mt-3 text-xs leading-5 text-muted"
        >
          当前有尚未保存到工程的修改。直接退出会丢失这些修改。
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-sm border border-line px-3 py-1.5 text-xs text-ink transition hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted"
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-sm border border-line px-3 py-1.5 text-xs text-error transition hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted"
            onClick={onExit}
          >
            直接退出
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-sm bg-accent px-3 py-1.5 text-xs text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line"
            onClick={onSaveAndExit}
          >
            保存并退出
          </button>
        </div>
      </div>
    </div>
  );
}
