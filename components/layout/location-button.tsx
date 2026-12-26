import { ChevronDown, MapPin, MapPinOff, Zap } from 'lucide-react';
import { currentLocation, currentOutside, locationLabel, outsideLabel } from '@/lib/location';
import { tr, type Locale } from '@/lib/i18n';
import { LocationTrigger } from './location-trigger';

/**
 * The header's address-and-ETA control.
 *
 * A Server Component reading the cookie, not a client one reading
 * `localStorage`. That is the whole reason the area is stored in a cookie: the
 * first HTML the customer receives already names their area and the delivery
 * promise, instead of flashing "Set your location" and correcting itself after
 * hydration. On a budget Android phone on site that flash is most of the page's
 * perceived load.
 *
 * The lightning bolt and the hour count are the site's central claim, so they
 * sit in the header on every page rather than only on the home page.
 *
 * It opens the location **sheet**, not `/location`. Changing where an order is
 * going should not cost the page somebody was reading — losing a half-scrolled
 * category or a filled cart to a navigation is the friction the sheet removes.
 * `LocationTrigger` is the thin client wrapper that reaches the provider; the
 * label stays server-rendered.
 */
export async function LocationButton({
  locale,
  promiseHours,
}: {
  locale: Locale;
  promiseHours: number;
}) {
  const [location, outside] = await Promise.all([currentLocation(), currentOutside()]);
  const hi = locale === 'hi';
  const notHere = hi ? 'यहाँ अभी डिलीवरी नहीं' : 'Not delivering here yet';
  const outsidePlace = outside ? (outsideLabel(outside) ?? (hi ? 'भारत से बाहर' : 'Outside India')) : null;

  return (
    <LocationTrigger
      label={
        location
          ? `${tr(locale, 'header.deliverTo')}: ${locationLabel(location)}`
          : outsidePlace
            ? `${notHere}: ${outsidePlace}`
            : tr(locale, 'header.setLocation')
      }
    >
      {outsidePlace ? (
        <MapPinOff className="size-5 shrink-0 text-warning" aria-hidden />
      ) : (
        <MapPin className="size-5 shrink-0 text-ink-muted" aria-hidden />
      )}

      <span className="min-w-0">
        {/*
         * Out of area: where they are, and that we do not deliver there — in
         * place of the hours promise, which would be a promise we cannot keep.
         */}
        {!location && outsidePlace ? (
          <>
            <span className="block text-heading9 text-warning">{notHere}</span>
            <span className="clamp-1 block text-heading7 text-ink">{outsidePlace}</span>
          </>
        ) : location ? (
          <>
            <span className="flex items-center gap-1 text-heading9 text-success">
              <Zap className="size-3 fill-current" aria-hidden />
              {tr(locale, 'delivery.inHours', { hours: promiseHours })}
            </span>
            <span className="clamp-1 block text-heading7 text-ink">
              {locationLabel(location)}
            </span>
          </>
        ) : (
          <>
            <span className="block text-heading9 text-ink-muted">
              {tr(locale, 'header.deliverTo')}
            </span>
            <span className="clamp-1 block text-heading7 text-ink">
              {tr(locale, 'header.setLocation')}
            </span>
          </>
        )}
      </span>

      <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
    </LocationTrigger>
  );
}
