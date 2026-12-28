'use client';

import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { buttonClass } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';

/**
 * A chip on a phone that opens a bottom sheet of links.
 *
 * What is in the sheet is drawn on the server and handed in, so it stays the
 * same links the computer's drop-downs use and re-renders with each pick.
 */
export function SheetButton({
  title,
  className,
  label,
  closeLabel,
  doneLabel,
  children,
}: {
  title: string;
  className?: string;
  label: React.ReactNode;
  closeLabel: string;
  /** Shows a button that closes the sheet. Without one, a pick closes it. */
  doneLabel?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // Stable, because the sheet's keydown and scroll-lock effect depends on it.
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={className}
      >
        {label}
      </button>
      {open &&
        createPortal(
          <Sheet
            title={title}
            onClose={close}
            closeLabel={closeLabel}
            footer={
              doneLabel && (
                <button type="button" onClick={close} className={buttonClass({ block: true })}>
                  {doneLabel}
                </button>
              )
            }
          >
            <div
              className="bg-surface p-4"
              onClick={(event) => {
                if (!doneLabel && (event.target as Element).closest('a')) close();
              }}
            >
              {children}
            </div>
          </Sheet>,
          document.body,
        )}
    </>
  );
}
