'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

type Item = { href: string; current: boolean; name: string; src: string | null };

/**
 * The category list: a narrow column of pictures on a phone, rows with names
 * beside them on a computer. It stays put while the products scroll, and
 * scrolls by itself when it is longer than the screen.
 */
export function SideList({ items, label }: { items: Item[]; label: string }) {
  const router = useRouter();
  const nav = useRef<HTMLElement>(null);
  const current = items.find((item) => item.current)?.href;

  // Only the list moves: `scrollIntoView` would take the page with it.
  useEffect(() => {
    const list = nav.current;
    const row = list?.querySelector('[aria-current]');
    if (!list || !row) return;
    const box = list.getBoundingClientRect();
    const at = row.getBoundingClientRect();
    if (at.top >= box.top && at.bottom <= box.bottom) return;
    list.scrollTop += at.top - box.top - (box.height - at.height) / 2;
  }, [current]);

  /*
   * On a phone the list works like tabs, so moving along it does not pile up
   * steps for the back arrow: one tap on that leaves the category.
   */
  function onClick(event: React.MouseEvent, href: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (!window.matchMedia('(max-width: 47.999rem)').matches) return;
    event.preventDefault();
    router.replace(href);
  }

  return (
    <nav
      ref={nav}
      aria-label={label}
      className="sticky top-[var(--category-top)] h-[calc(100dvh-var(--category-top))] w-[84px] shrink-0 overflow-y-auto overscroll-contain bg-surface pb-20 [scrollbar-width:none] md:w-24 lg:mt-5 lg:h-auto lg:max-h-[calc(100dvh-var(--category-top)-1.25rem)] lg:w-60 lg:rounded-card lg:border lg:border-hairline lg:pb-0"
    >
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={(event) => onClick(event, item.href)}
              aria-current={item.current ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center gap-1.5 px-1.5 py-2.5 text-center lg:flex-row lg:gap-3 lg:px-3 lg:text-left',
                item.current
                  ? "bg-success-bg after:absolute after:inset-y-0 after:right-0 after:w-1 after:bg-buy after:content-['']"
                  : 'hover:bg-surface-muted',
              )}
            >
              <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-tint">
                {item.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt="" decoding="async" className="size-full object-cover" />
                ) : (
                  <span className="text-heading3 text-brand-text">{item.name.charAt(0)}</span>
                )}
              </span>
              <span
                className={cn(
                  'w-full min-w-0 text-body5 break-words lg:text-body2',
                  item.current ? 'font-semibold text-ink' : 'text-ink-muted',
                )}
              >
                {item.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
