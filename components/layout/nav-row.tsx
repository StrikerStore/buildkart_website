'use client';

import { useEffect, useRef } from 'react';

/**
 * The menu row's list, which hides the entries that do not fit on one line.
 *
 * They are all under "All Categories" anyway. An entry close to the right edge
 * is marked, so its drop-down opens leftwards instead of off the page.
 */
export function NavRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const fit = () => {
      const entries = [...row.children] as HTMLElement[];
      for (const entry of entries) entry.hidden = false;
      const edge = row.getBoundingClientRect().right;
      const boxes = entries.map((entry) => entry.getBoundingClientRect());
      entries.forEach((entry, index) => {
        entry.hidden = boxes[index]!.right > edge + 1;
        entry.toggleAttribute('data-end', boxes[index]!.left + 240 > edge);
      });
      row.dataset.fitted = '';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(row);
    // The labels change width when the brand font arrives.
    void document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [children]);

  return (
    <ul
      ref={ref}
      // Cut off until measured, so nothing spills over the page's edge.
      className="flex min-w-0 flex-1 items-stretch gap-1 [&:not([data-fitted])]:overflow-x-clip"
    >
      {children}
    </ul>
  );
}
