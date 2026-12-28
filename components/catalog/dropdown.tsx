'use client';

import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * One filter, or the sort order, as a drop-down on a computer.
 *
 * A `<details>`, so it opens before the bundle arrives, and `name` lets the
 * browser keep one open at a time. This only adds what it does not do: closing
 * on Escape and on a click elsewhere. Picking a filter leaves it open, because
 * people pick two brands as often as one.
 */
export function Dropdown({
  label,
  count = 0,
  align = 'left',
  closeOnPick = false,
  boxed = false,
  wide = false,
  children,
}: {
  label: React.ReactNode;
  /** How many of its values are on. */
  count?: number;
  align?: 'left' | 'right';
  closeOnPick?: boolean;
  /** Drawn as a field rather than as text. */
  boxed?: boolean;
  /** Opens across the nearest positioned parent instead of under its label. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => ref.current?.removeAttribute('open');
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !ref.current?.open) return;
      close();
      ref.current.querySelector('summary')?.focus();
    }
    function onPointer(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) close();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, []);

  return (
    <details ref={ref} name="listing-filter" className={cn('group', !wide && 'relative')}>
      <summary
        className={cn(
          'flex h-10 cursor-pointer list-none items-center gap-1.5 rounded-box px-2.5 text-body2 whitespace-nowrap text-ink hover:bg-surface-muted [&::-webkit-details-marker]:hidden',
          boxed && 'border border-hairline-strong bg-surface px-3',
        )}
      >
        {label}
        {count > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-pill bg-buy px-1.5 text-heading9 text-buy-foreground">
            {count}
          </span>
        )}
        <ChevronDown
          className="size-4 text-ink-muted transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div
        onClick={(event) => {
          if (closeOnPick && (event.target as Element).closest('a')) {
            ref.current?.removeAttribute('open');
          }
        }}
        className={cn(
          'absolute top-full z-30 mt-1 max-h-[60vh] overflow-y-auto rounded-card border border-hairline bg-surface p-2 shadow-raised',
          wide ? 'inset-x-0' : align === 'right' ? 'right-0 w-60' : 'left-0 w-60',
        )}
      >
        {children}
      </div>
    </details>
  );
}
