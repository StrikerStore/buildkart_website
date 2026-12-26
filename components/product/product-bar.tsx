'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, ShoppingCart } from 'lucide-react';
import { tr, type Locale } from '@/lib/i18n';

const ICON =
  'grid size-11 shrink-0 place-items-center rounded-box text-ink active:bg-surface-muted';

/**
 * The product page's header on a phone: back, the name, search and the cart.
 *
 * One 56px row in place of the site header's two and the strip above it, so the
 * photo starts at the top of the screen. `data-product-bar` is what hides those
 * (see globals.css).
 */
export function ProductBar({
  name,
  backHref,
  cartCount,
  locale,
}: {
  name: string;
  /** Where back goes for somebody who opened a shared link. */
  backHref: string;
  cartCount: number;
  locale: Locale;
}) {
  const router = useRouter();
  const hi = locale === 'hi';

  /*
   * Back to the list they came from, scroll position and all, when there is
   * one on this site. A browser that cannot say falls back to the length of
   * its history, which is 1 in a tab opened on this page.
   */
  function goBack(event: React.MouseEvent) {
    const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation;
    if (!(nav?.canGoBack ?? window.history.length > 1)) return;
    event.preventDefault();
    router.back();
  }

  return (
    <div
      data-product-bar
      className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-hairline bg-surface px-1.5 md:hidden print:hidden"
    >
      <Link href={backHref} onClick={goBack} aria-label={hi ? 'वापस' : 'Back'} className={ICON}>
        <ArrowLeft className="size-[22px]" aria-hidden />
      </Link>
      {/* The page's own heading says this too; here it is only a reminder. */}
      <p aria-hidden className="min-w-0 flex-1 truncate text-label text-ink">
        {name}
      </p>
      <Link href="/search" aria-label={hi ? 'खोजें' : 'Search'} className={ICON}>
        <Search className="size-[22px]" aria-hidden />
      </Link>
      <Link
        href="/cart"
        aria-label={`${tr(locale, 'header.cart')}: ${cartCount}`}
        className={`${ICON} relative`}
      >
        <ShoppingCart className="size-[22px]" aria-hidden />
        {cartCount > 0 && (
          <span className="absolute top-1 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-buy px-1 text-heading9 text-buy-foreground">
            {cartCount > 99 ? '99+' : cartCount}
          </span>
        )}
      </Link>
    </div>
  );
}
