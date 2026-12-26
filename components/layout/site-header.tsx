import Link from 'next/link';
import { User } from 'lucide-react';
import { categoryNav, publishedMenu, storeSettings, myWallet } from '@/lib/api/server';
import { imageUrl, IMAGE } from '@/lib/media';
import { cartCount, currentCart } from '@/lib/cart';
import { currentCustomer } from '@/lib/session';
import { tr, type Locale } from '@/lib/i18n';
import { LocaleToggle } from './locale-toggle';
import { LocationButton } from './location-button';
import { MainNav } from './main-nav';
import { MobileMenu } from './mobile-menu';
import { MiniCart } from '@/components/cart/mini-cart';
import { SearchBox, type SearchCategory } from './search-box';
import type { SuggestionRow } from '@/app/api/suggest/route';
import { recentlyViewed } from '@/lib/recently-viewed';
import { WalletMenu } from './wallet-menu';

/**
 * The sticky header.
 *
 * Zepto's arrangement, because it solves the right problem: the **address and
 * ETA sit second from the left, before the search box** — in quick commerce
 * "where, and how fast" outranks "what" as a question, and burying it in a menu
 * is what makes a delivery site feel like a catalogue.
 *
 * Two rows on a phone rather than one. The search field needs the full width to
 * be tappable, and the alternative — collapsing it to a magnifier icon — hides
 * the single most-used control on the site behind a tap.
 *
 * The owner's menus hang off it at both sizes, and they are two separate menus
 * on purpose — `header` and `mobile` are distinct handles in the admin, because
 * a row that fits eight labels across a desktop is not the list you want on a
 * phone. A desktop gets `header` as a bar under this one; a phone gets `mobile`
 * in a side panel behind the mark left of the logo.
 */
export async function SiteHeader({ locale }: { locale: Locale }) {
  const [settings, cart, customer, headerMenu, mobileMenu, categories, recent] = await Promise.all([
    storeSettings(),
    currentCart(),
    currentCustomer(),
    publishedMenu('header'),
    publishedMenu('mobile'),
    searchCategories(locale),
    searchRecent(locale),
  ]);
  const count = cartCount(cart);
  // Only asked for when there is somebody to ask about.
  const wallet = customer && settings.wallet.enabled ? await myWallet() : null;
  const name = settings.store.nameEn;
  const nameHi = settings.store.nameHi;
  const promiseHours = settings.commerce.promiseHours;

  /** The wallet pill and panel, in either of its two placements. */
  const walletMenu = (variant: 'header' | 'bar', className?: string) =>
    settings.wallet.enabled ? (
      <WalletMenu
        locale={locale}
        rules={settings.wallet}
        variant={variant}
        className={className}
        summary={
          wallet
            ? {
                balance: wallet.balance,
                pendingCashback: wallet.pendingCashback,
                expiringSoon: wallet.expiringSoon,
              }
            : null
        }
      />
    ) : null;

  return (
    <header data-site-header className="sticky top-0 z-40 border-b border-hairline bg-surface print:hidden">
      <div className="page-w page-x">
        {/* --- row one: identity, location, search, actions --------------- */}
        <div className="flex h-[var(--header-h)] items-center gap-3">
          {/* Before the logo, and only on a phone: the desktop shows these
              links along the bar below rather than behind a tap. */}
          <MobileMenu items={mobileMenu.items} locale={locale} />

          <Link
            href="/"
            className="flex shrink-0 items-center gap-2"
            aria-label={tr(locale, 'header.home')}
          >
            {/*
              * The mark alone on a phone, the full logo from `sm` up. Row one
              * on a phone already carries the menu, the location pill and three
              * actions, and the wordmark would push the location off the row.
              * Only one of the two is ever displayed, so a screen reader meets
              * exactly one name.
              */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-mark.png"
              alt={locale === 'hi' && nameHi ? nameHi : name}
              width={96}
              height={96}
              className="h-9 w-auto sm:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt={locale === 'hi' && nameHi ? nameHi : name}
              width={318}
              height={96}
              className="hidden h-9 w-auto sm:block lg:h-11"
            />
          </Link>

          {/*
            * The delivery promise, stated as a fact rather than a marketing
            * line. `promiseHours` is the owner's setting — if they change it to
            * six, the header says six.
            */}
          <LocationButton locale={locale} promiseHours={promiseHours} />

          <form
            action="/search"
            role="search"
            className="ml-auto hidden min-w-0 flex-1 md:block md:max-w-md"
          >
            <SearchBox categories={categories} recent={recent} locale={locale} />
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
            <LocaleToggle locale={locale} />

            {/* Desktop: in the top row. The phone's copy is beside the search
                box below — see `walletMenu`. */}
            {walletMenu('header', 'hidden md:block')}

            {/* Icon-only on a phone, labelled from `md` up. Previously hidden
                below `md` altogether, which left no way to reach an account on
                the device almost every customer uses. */}
            {/* Signed in, the control is the account; signed out it is the way
                in. One slot either way, so the header does not reflow when a
                session appears. */}
            <Link
              href={customer ? '/account' : '/login'}
              aria-label={customer ? tr(locale, 'nav.account') : tr(locale, 'header.login')}
              className="inline-flex h-[var(--tap)] items-center gap-2 rounded-box px-2 text-cta2 text-ink hover:bg-surface-muted md:px-3"
            >
              <User className="size-5" aria-hidden />
              <span className="hidden md:inline">
                {customer
                  ? customer.name || `+91 ${customer.phone}`
                  : tr(locale, 'header.login')}
              </span>
            </Link>

            <MiniCart count={count} locale={locale} />
          </div>
        </div>

        {/* --- row two: search, on phones only ---------------------------- */}
        {/*
          * The wallet rides beside the search box on a phone. Row one there
          * already carries the menu, the mark, the location and the language
          * toggle, and a balance squeezed in beside them pushed the delivery
          * pincode out of view — the one thing that row must always show.
          */}
        <div className="flex items-center gap-2 pb-3 md:hidden">
          <form action="/search" role="search" className="min-w-0 flex-1">
            <SearchBox categories={categories} recent={recent} locale={locale} />
          </form>
          {walletMenu('bar')}
        </div>

        {/* --- row three: the owner's menu, on desktop only ---------------- */}
        <MainNav items={headerMenu.items} locale={locale} />
      </div>
    </header>
  );
}

/**
 * The categories behind the search box, or none.
 *
 * Swallowing, like `publishedMenu` and unlike `categoryNav` itself, which
 * throws. The search box is an enhancement: it rotates category names in the
 * placeholder and offers them on focus, and neither is worth taking the header
 * — and therefore every page on the site — down for. With an empty list the
 * box falls back to the static placeholder it always had.
 *
 * Flattened to roots only. A dropdown offering "Cement" and then "OPC Cement"
 * under it is answering a question the shopper has not asked yet; the category
 * page itself is where children belong.
 */
async function searchCategories(locale: Locale): Promise<SearchCategory[]> {
  try {
    const tree = await categoryNav();

    /*
     * Image URLs are resolved here, not in the search box.
     *
     * `lib/media.ts` is `server-only` — it needs the media config — so a Client
     * Component cannot turn an `imageKey` into a URL. The same reason
     * `/api/suggest` resolves its thumbnails before answering.
     */
    return await Promise.all(
      tree.slice(0, 8).map(async (category) => ({
        slug: category.slug,
        name: (locale === 'hi' && category.nameHi) || category.nameEn,
        productCount: category.productCount,
        imageSrc: await imageUrl(category.imageKey, IMAGE.tile),
      })),
    );
  } catch {
    return [];
  }
}

/**
 * Recently viewed, shaped for the search panel.
 *
 * Four, not the twelve the cookie holds: the panel is a dropdown under a text
 * box, and more than four rows pushes the category grid below its fold on a
 * phone. The full shelf is on the home page and the foot of a product page.
 *
 * `recentlyViewed` is `cache`d, so the home page asking for the same cards in
 * the same render costs nothing extra, and it swallows its own failures.
 */
async function searchRecent(locale: Locale): Promise<SuggestionRow[]> {
  const cards = (await recentlyViewed()).slice(0, 4);

  return Promise.all(
    cards.map(async (card) => ({
      handle: card.handle,
      name: (locale === 'hi' && card.nameHi) || card.nameEn,
      brandName: card.brandName,
      imageSrc: await imageUrl(card.imageKey, IMAGE.thumb),
      price: card.price,
      unitLabel: (locale === 'hi' && card.unitLabelHi) || card.unitLabelEn,
    })),
  );
}
