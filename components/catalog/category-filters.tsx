import Link from 'next/link';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { StorefrontListResultDto } from '@StrikerStore/contract';
import { activeFilterCount, buildHref, type SearchParams } from '@/lib/list-query';
import { cn } from '@/lib/cn';
import type { Locale } from '@/lib/i18n';
import { Dropdown } from './dropdown';
import { FilterPanel, Option } from './filter-panel';
import { SheetButton } from './sheet-button';
import { SORT_LABELS } from './sort-menu';

const CHIP =
  'inline-flex h-10 items-center gap-1.5 rounded-box border border-hairline-strong bg-surface px-3 text-body3 font-medium whitespace-nowrap text-ink';

/**
 * A category's filters and sort order, in a row above its products.
 *
 * Drop-downs on a computer. On a phone and a small tablet, one row that scrolls
 * sideways: all filters in a sheet, the sort order in another, then the brands
 * most products here have. Every choice is a link, as in `FilterPanel`.
 */
export function CategoryFilters({
  pathname,
  params,
  result,
  locale,
}: {
  pathname: string;
  params: SearchParams;
  result: StorefrontListResultDto;
  locale: Locale;
}) {
  const hi = locale === 'hi';
  const { facets, total } = result;
  const active = activeFilterCount(params);
  const brands = new Set([params.brand ?? []].flat());
  const options = new Set([params.opt ?? []].flat());
  const stockOn = params.stock === '1';
  const sort =
    typeof params.sort === 'string' && SORT_LABELS[params.sort] ? params.sort : 'relevance';
  const sortName = SORT_LABELS[sort]![locale];
  const products = hi ? 'सामान' : total === 1 ? 'product' : 'products';

  const sortLinks = (
    <ul>
      {Object.entries(SORT_LABELS).map(([value, label]) => (
        <li key={value}>
          <Link
            href={buildHref(pathname, params, { sort: value })}
            aria-current={value === sort ? 'true' : undefined}
            className="flex min-h-11 items-center justify-between gap-2 rounded-box px-2 text-body2 text-ink hover:bg-surface-muted"
          >
            {label[locale]}
            {value === sort && <Check className="size-4 text-buy" aria-hidden />}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {/* --- phone and small tablet --- */}
      <div className="rail sticky top-[var(--category-top)] z-20 -mx-2 mb-1 flex gap-2 bg-surface-warm px-2 py-2 [--rail-pad:8px] lg:hidden">
        <SheetButton
          title={hi ? 'फ़िल्टर' : 'Filters'}
          className={cn(CHIP, active > 0 && 'border-buy bg-success-bg text-success-fg')}
          closeLabel={hi ? 'बंद करें' : 'Close'}
          doneLabel={hi ? `${total} ${products} देखें` : `Show ${total} ${products}`}
          label={
            <>
              <SlidersHorizontal className="size-4" aria-hidden />
              {hi ? 'फ़िल्टर' : 'Filter'}
              {active > 0 && ` (${active})`}
            </>
          }
        >
          <FilterPanel pathname={pathname} params={params} facets={facets} locale={locale} />
        </SheetButton>

        <SheetButton
          title={hi ? 'क्रम' : 'Sort by'}
          className={CHIP}
          closeLabel={hi ? 'बंद करें' : 'Close'}
          label={
            <>
              {sort === 'relevance' ? (hi ? 'क्रम' : 'Sort') : sortName}
              <ChevronDown className="size-4 text-ink-muted" aria-hidden />
            </>
          }
        >
          {sortLinks}
        </SheetButton>

        {/* One brand is every product here, so choosing it would do nothing. */}
        {facets.brands.length > 1 &&
          facets.brands.slice(0, 6).map((brand) => (
            <Link
              key={brand.slug}
              href={buildHref(pathname, params, { brand: brand.slug })}
              aria-pressed={brands.has(brand.slug)}
              className={cn(
                CHIP,
                brands.has(brand.slug) && 'border-buy bg-success-bg text-success-fg',
              )}
            >
              {brand.name}
            </Link>
          ))}
      </div>

      {/* --- computer --- */}
      <div className="mb-4 hidden items-start justify-between gap-4 lg:flex">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-body2 text-ink-muted">{hi ? 'फ़िल्टर:' : 'Filter:'}</span>

          <Dropdown label={hi ? 'उपलब्धता' : 'Availability'} count={stockOn ? 1 : 0}>
            <ul>
              <Option
                href={buildHref(pathname, params, { stock: !stockOn })}
                checked={stockOn}
                label={hi ? 'सिर्फ़ स्टॉक में' : 'In stock only'}
              />
            </ul>
          </Dropdown>

          {facets.brands.length > 0 && (
            <Dropdown
              label={hi ? 'ब्रांड' : 'Brand'}
              count={facets.brands.filter((brand) => brands.has(brand.slug)).length}
            >
              <ul>
                {facets.brands.map((brand) => (
                  <Option
                    key={brand.slug}
                    href={buildHref(pathname, params, { brand: brand.slug })}
                    checked={brands.has(brand.slug)}
                    label={brand.name}
                    count={brand.count}
                  />
                ))}
              </ul>
            </Dropdown>
          )}

          {facets.options.map((axis) => {
            const token = (value: string) => `${axis.name}:${value}`;
            return (
              <Dropdown
                key={axis.name}
                label={axis.name}
                count={axis.values.filter(({ value }) => options.has(token(value))).length}
              >
                <ul>
                  {axis.values.map(({ value, count }) => (
                    <Option
                      key={value}
                      href={buildHref(pathname, params, { opt: token(value) })}
                      checked={options.has(token(value))}
                      label={value}
                      count={count}
                    />
                  ))}
                </ul>
              </Dropdown>
            );
          })}

          {active > 0 && (
            <Link
              href={buildHref(pathname, params, { clear: true })}
              className="inline-flex h-10 items-center rounded-box px-2.5 text-cta3 text-buy underline underline-offset-2"
            >
              {hi ? 'सब हटाएँ' : 'Clear all'}
            </Link>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <p className="text-body2 whitespace-nowrap text-ink-muted">
            {total} {products}
          </p>
          <Dropdown
            boxed
            closeOnPick
            align="right"
            label={
              <>
                <span className="text-ink-muted">{hi ? 'क्रम:' : 'Sort by:'}</span> {sortName}
              </>
            }
          >
            {sortLinks}
          </Dropdown>
        </div>
      </div>
    </>
  );
}
