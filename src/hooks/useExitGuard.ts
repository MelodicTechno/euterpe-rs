import { useCallback, useEffect, useRef, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

export interface ExitGuardOptions {
  /** Whether a close request must be intercepted and confirmed. */
  shouldBlock: () => boolean;
}

export interface ExitGuard {
  /** True while a close request is waiting for the user's decision. */
  pending: boolean;
  /** Lets the pending close through. */
  confirmExit: () => void;
  /** Dismisses the pending close and keeps the window open. */
  cancelExit: () => void;
}

interface CloseRequestEvent {
  preventDefault: () => void;
}

/**
 * Intercepts window close requests (title-bar X, Alt+F4) and `File > Exit`
 * (which calls `window.close()`), so an unsaved session is never dropped
 * without asking.
 */
export function useExitGuard({ shouldBlock }: ExitGuardOptions): ExitGuard {
  const shouldBlockRef = useRef(shouldBlock);
  shouldBlockRef.current = shouldBlock;

  const allowCloseRef = useRef(false);
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    if (!isTauri()) {
      return;
    }

    let disposed = false;
    let unlisten: (() => void) | null = null;

    const subscribe = async () => {
      const stop = await getCurrentWindow().onCloseRequested(
        (event: CloseRequestEvent) => {
          if (allowCloseRef.current) {
            return;
          }
          if (!shouldBlockRef.current()) {
            return;
          }

          event.preventDefault();
          // A second request while the dialog is open must not stack dialogs.
          if (pendingRef.current) {
            return;
          }
          pendingRef.current = true;
          setPending(true);
        },
      );

      if (disposed) {
        stop();
        return;
      }
      unlisten = stop;
    };

    void subscribe().catch((error: unknown) => {
      console.error('[exit-guard] 无法监听窗口关闭请求', error);
    });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const closeWindow = useCallback(() => {
    allowCloseRef.current = true;
    pendingRef.current = false;
    setPending(false);
    // Never fail silently: a rejected close leaves the window unclosable.
    void getCurrentWindow()
      .close()
      .catch((error: unknown) => {
        console.error('[exit-guard] 关闭窗口失败', error);
      });
  }, []);

  const cancelExit = useCallback(() => {
    pendingRef.current = false;
    setPending(false);
  }, []);

  return { pending, confirmExit: closeWindow, cancelExit };
}
