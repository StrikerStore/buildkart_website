import { BadgeCheck, Banknote, Zap } from 'lucide-react';
import { currentDeliveryTerms, currentOutside } from '@/lib/location';
import { tr, type Locale } from '@/lib/i18n';

/**
 * Three reasons to buy, as equal tiles under the options. Phones only.
 *
 * Every one is the shop's own setting or standing claim, never typed for this
 * page: the hours are the area's, cash on delivery goes when it is switched
 * off, and a visitor we do not deliver to is promised no delivery.
 */
export async function AssuranceTiles({
  fallbackHours,
  codEnabled,
  locale,
}: {
  fallbackHours: number;
  codEnabled: boolean;
  locale: Locale;
}) {
  const [terms, outside] = await Promise.all([currentDeliveryTerms(), currentOutside()]);
  const hours = (terms?.serviced === true ? terms.promiseHours : null) ?? fallbackHours;

  const tiles = [
    ...(outside ? [] : [{ icon: Zap, label: tr(locale, 'trust.fastDelivery', { hours }) }]),
    ...(codEnabled && !outside ? [{ icon: Banknote, label: tr(locale, 'trust.cod') }] : []),
    { icon: BadgeCheck, label: tr(locale, 'trust.genuine') },
  ];

  return (
    <ul className="-mx-2 flex gap-2 md:hidden">
      {tiles.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="flex min-w-0 flex-1 flex-col items-center gap-2 rounded-card bg-surface px-2 py-3 text-center"
        >
          <span className="grid size-9 place-items-center rounded-pill bg-brand-tint">
            <Icon className="size-5 text-brand-text" aria-hidden />
          </span>
          <span className="text-body4 font-medium text-ink">{label}</span>
        </li>
      ))}
    </ul>
  );
}
