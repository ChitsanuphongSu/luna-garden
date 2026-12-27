import React, { useEffect, useRef } from 'react';

const openModalStack: symbol[] = [];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null
  );
}

export interface ModalShellProps {
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  maxWidthClass?: string;
  panelClassName?: string;
  backdropClassName?: string;
  zIndexClass?: string;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  onClose,
  ariaLabel,
  ariaLabelledBy,
  maxWidthClass = 'max-w-3xl',
  panelClassName = '',
  backdropClassName = '',
  zIndexClass = 'z-50',
  closeOnBackdrop = true,
  closeOnEsc = true,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const closeOnEscRef = useRef(closeOnEsc);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscRef.current = closeOnEsc;
  }, [onClose, closeOnEsc]);

  useEffect(() => {
    const modalToken = Symbol('modal');
    openModalStack.push(modalToken);
    const previousActive = document.activeElement as HTMLElement | null;

    const panel = panelRef.current;
    if (panel) {
      const preferred =
        panel.querySelector<HTMLElement>('[data-modal-initial-focus]') ??
        panel.querySelector<HTMLElement>('[data-modal-close]') ??
        getFocusableElements(panel)[0] ??
        panel;
      preferred.focus({ preventScroll: true });
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (openModalStack[openModalStack.length - 1] !== modalToken) return;

      if (e.key === 'Escape') {
        if (closeOnEscRef.current) {
          e.preventDefault();
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (e.key === 'Tab') {
        const container = panelRef.current;
        if (!container) return;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus({ preventScroll: true });
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!active || active === first || !container.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !container.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      const idx = openModalStack.lastIndexOf(modalToken);
      if (idx !== -1) openModalStack.splice(idx, 1);
      if (previousActive && previousActive.isConnected) {
        previousActive.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-2.5 sm:p-4 bg-[#3d2e24]/50 backdrop-blur-[2px] animate-modal ${backdropClassName}`}
      onMouseDown={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        tabIndex={-1}
        className={`storybook-panel w-full ${maxWidthClass} max-h-[90dvh] flex flex-col overflow-hidden outline-none ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
};
