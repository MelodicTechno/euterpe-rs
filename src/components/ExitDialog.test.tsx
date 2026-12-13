import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExitDialog } from './ExitDialog';

function setup(overrides: { busy?: boolean } = {}) {
  const onSaveAndExit = vi.fn();
  const onExit = vi.fn();
  const onCancel = vi.fn();
  render(
    <ExitDialog
      onSaveAndExit={onSaveAndExit}
      onExit={onExit}
      onCancel={onCancel}
      busy={overrides.busy}
    />,
  );
  return { onSaveAndExit, onExit, onCancel };
}

describe('ExitDialog', () => {
  it('renders three actions and routes each one', async () => {
    const user = userEvent.setup();
    const handlers = setup();

    expect(screen.getByText('退出前保存？')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '保存并退出' }));
    expect(handlers.onSaveAndExit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: '直接退出' }));
    expect(handlers.onExit).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(handlers.onCancel).toHaveBeenCalledTimes(1);

    expect(handlers.onExit).toHaveBeenCalledTimes(1);
    expect(handlers.onSaveAndExit).toHaveBeenCalledTimes(1);
  });

  it('exposes dialog semantics tied to its title', () => {
    setup();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'exit-dialog-title');
    expect(dialog).toHaveAttribute('aria-describedby', 'exit-dialog-message');
    expect(screen.getByRole('dialog')).toHaveAccessibleName('退出前保存？');
  });

  it('stacks above every other modal', () => {
    setup();
    // Anything below z-50 could be covered by another dialog's backdrop.
    expect(screen.getByRole('dialog').parentElement).toHaveClass('z-50');
  });

  it('treats Escape as cancel only', () => {
    const handlers = setup();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(handlers.onCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onExit).not.toHaveBeenCalled();
    expect(handlers.onSaveAndExit).not.toHaveBeenCalled();
  });

  it('disables every action while a save is in flight', () => {
    setup({ busy: true });

    for (const name of ['保存并退出', '直接退出', '取消']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });
});
