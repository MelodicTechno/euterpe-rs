import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useExitGuard } from './useExitGuard';

const mocks = vi.hoisted(() => ({
  isTauri: vi.fn(() => true),
  onCloseRequested: vi.fn(),
  close: vi.fn(),
  unlisten: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  isTauri: mocks.isTauri,
}));

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => ({
    onCloseRequested: mocks.onCloseRequested,
    close: mocks.close,
  }),
}));

type CloseHandler = (event: { preventDefault: () => void }) => void;

function lastHandler(): CloseHandler {
  const call = mocks.onCloseRequested.mock.calls.at(-1);
  if (!call) {
    throw new Error('onCloseRequested 未订阅');
  }
  return call[0] as CloseHandler;
}

function fireClose(): { preventDefault: () => void } {
  const event = { preventDefault: vi.fn() };
  lastHandler()(event);
  return event;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isTauri.mockReturnValue(true);
  mocks.onCloseRequested.mockResolvedValue(mocks.unlisten);
  mocks.close.mockResolvedValue(undefined);
});

describe('useExitGuard', () => {
  it('subscribes to close requests inside Tauri and unsubscribes on unmount', async () => {
    const { unmount } = renderHook(() => useExitGuard({ shouldBlock: () => true }));

    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalledTimes(1));
    unmount();
    expect(mocks.unlisten).toHaveBeenCalledTimes(1);
  });

  it('does nothing outside Tauri', async () => {
    mocks.isTauri.mockReturnValue(false);
    renderHook(() => useExitGuard({ shouldBlock: () => true }));

    await Promise.resolve();
    expect(mocks.onCloseRequested).not.toHaveBeenCalled();
  });

  it('lets the close through when there is nothing to block', async () => {
    renderHook(() => useExitGuard({ shouldBlock: () => false }));
    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalled());

    const event = fireClose();

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(mocks.close).not.toHaveBeenCalled();
  });

  it('blocks the close and exposes a pending decision', async () => {
    const { result } = renderHook(() => useExitGuard({ shouldBlock: () => true }));
    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalled());

    const event = fireClose();

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.pending).toBe(true));
    expect(mocks.close).not.toHaveBeenCalled();
  });

  it('ignores extra close requests while the dialog is open', async () => {
    const { result } = renderHook(() => useExitGuard({ shouldBlock: () => true }));
    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalled());

    fireClose();
    await waitFor(() => expect(result.current.pending).toBe(true));
    const second = fireClose();

    // The second request is still prevented, but no second dialog state change happens.
    expect(second.preventDefault).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBe(true);
  });

  it('closes the window once after confirming, without re-prompting', async () => {
    const { result } = renderHook(() => useExitGuard({ shouldBlock: () => true }));
    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalled());
    fireClose();
    await waitFor(() => expect(result.current.pending).toBe(true));

    await act(async () => {
      result.current.confirmExit();
    });

    expect(mocks.close).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBe(false);

    // The guard now lets subsequent close requests through.
    const next = fireClose();
    expect(next.preventDefault).not.toHaveBeenCalled();
  });

  it('keeps the session when cancelling, and prompts again next time', async () => {
    const { result } = renderHook(() => useExitGuard({ shouldBlock: () => true }));
    await waitFor(() => expect(mocks.onCloseRequested).toHaveBeenCalled());
    fireClose();
    await waitFor(() => expect(result.current.pending).toBe(true));

    await act(async () => {
      result.current.cancelExit();
    });
    expect(mocks.close).not.toHaveBeenCalled();
    expect(result.current.pending).toBe(false);

    const again = fireClose();
    expect(again.preventDefault).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.pending).toBe(true));
  });
});
