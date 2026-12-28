import Link from 'next/link';
import { MapPinOff, Search, User, Zap } from 'lucide-react';
import { OpenLocationButton } from '@/components/location/open-location-button';
import { HeaderWallet } from '@/components/layout/header-wallet';
import { storeSettings } from '@/lib/api/server';
import { currentLocation, currentOutside, locationLabel, outsideLabel } from '@/lib/location';
import { currentCustomer } from '@/lib/session';
import { tr, type Locale } from '@/lib/i18n';
import { BackLink } from './back-link';

const ICON =
  'grid size-11 shrink-0 place-items-center rounded-box text-ink active:bg-surface-muted';

/**
 * A category's header on a phone: back, its name, wallet, search and account,
 * over a thin row saying how soon and to where.
 *
 * In place of the site header, the strip above it and the out-of-area strip
 * below it: `data-category-bar` is what hides those (see globals.css). Its
 * height is `--category-top`, which the list and the filters stick under.
 */
export async function CategoryBar({ name, locale }: { name: string; locale: Locale }) {
  const hi = locale === 'hi';
  const [settings, customer, location, outside] = await Promise.all([
    storeSettings(),
    currentCustomer(),
    currentLocation(),
    currentOutside(),
  ]);

  return (
    <div
      data-category-bar
      className="sticky top-0 z-40 h-[var(--category-top)] border-b border-hairline bg-surface md:hidden print:hidden"
    >
      <div className="flex h-14 items-center gap-0.5 px-1.5">
        <BackLink href="/" label={hi ? 'वापस' : 'Back'} className={ICON} />
        {/* The page's own heading says this too; here it is only a reminder. */}
        <p aria-hidden className="clamp-2 mr-auto min-w-0 text-label text-ink">
          {name}
        </p>
        <HeaderWallet locale={locale} variant="header" className="ml-1 shrink-0" />
        <Link href="/search" aria-label={tr(locale, 'header.search')} className={ICON}>
          <Search className="size-[22px]" aria-hidden />
        </Link>
        <Link
          href={customer ? '/account' : '/login'}
          aria-label={tr(locale, customer ? 'nav.account' : 'header.login')}
          className={ICON}
        >
          <User className="size-[22px]" aria-hidden />
        </Link>
      </div>

      <div className="flex h-10 items-center gap-2 border-t border-hairline px-4 text-body3">
        {!location && outside ? (
          <p className="flex min-w-0 flex-1 items-center gap-1.5 text-warning-fg">
            <MapPinOff className="size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {hi ? 'यहाँ अभी डिलीवरी नहीं' : 'Not delivering here yet'}
              {outsideLabel(outside) && ` · ${outsideLabel(outside)}`}
            </span>
          </p>
        ) : (
          <p className="flex min-w-0 flex-1 items-center gap-1.5 text-ink-muted">
            <Zap className="size-4 shrink-0 fill-current text-success" aria-hidden />
            <span className="shrink-0 font-semibold text-ink">
              {hi
                ? `${settings.commerce.promiseHours} घंटे`
                : `${settings.commerce.promiseHours} hours`}
            </span>
            {location && <span className="truncate">· {locationLabel(location)}</span>}
          </p>
        )}
        <OpenLocationButton className="h-full shrink-0 text-cta2 text-buy">
          {location || outside ? (hi ? 'बदलें' : 'Change') : tr(locale, 'header.setLocation')}
        </OpenLocationButton>
      </div>
    </div>
  );
}
