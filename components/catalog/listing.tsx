import { SlidersHorizontal } from 'lucide-react';
import type { StorefrontListResultDto } from '@StrikerStore/contract';
import { activeFilterCount, type SearchParams } from '@/lib/list-query';
import type { Locale } from '@/lib/i18n';
import { FilterPanel } from './filter-panel';
import { ListingResults } from './listing-results';
import { SortMenu } from './sort-menu';

/**
 * The listing layout shared by category, collection and search.
 *
 * All three are the same screen with a different heading and a different source
 * of rows, so they are one component rather than three near-copies that drift —
 * the pagination reset rule in particular is the kind of thing that gets fixed
 * in one of three places.
 *
 * On a phone the filters live inside a `<details>` disclosure. That is a
 * deliberate choice over a JavaScript drawer: it opens with no hydration, works
 * before the bundle arrives, and the browser handles the focus and escape
 * behaviour that a hand-rolled sheet usually gets wrong.
 */
export function Listing({
  pathname,
  params,
  result,
  locale,
  heading,
  description,
  emptyAction,
  list,
}: {
  pathname: string;
  params: SearchParams;
  result: StorefrontListResultDto;
  locale: Locale;
  heading: React.ReactNode;
  description?: string | null;
  /** Where "nothing here" should send someone when no filters are on. */
  emptyAction?: { href: string; label: string };
  /** The list GA4 reports its views and picks under, in English. */
  list?: { id: string; name: string };
}) {
  const active = activeFilterCount(params);

  return (
    <div className="page-w page-x py-5">
      <div className="mb-4">
        {heading}
        {description && <p className="mt-1 max-w-2xl text-body2 text-ink-muted">{description}</p>}
      </div>

      <div className="gap-8 lg:flex">
        {/* --- filters: a sidebar on desktop, a disclosure on a phone ----- */}
        <aside className="mb-4 lg:mb-0 lg:w-56 lg:shrink-0">
          <details className="rounded-card border border-hairline bg-surface lg:hidden">
            <summary className="flex h-[var(--tap)] cursor-pointer list-none items-center gap-2 px-4 text-cta2 text-ink">
              <SlidersHorizontal className="size-4" aria-hidden />
              {locale === 'hi' ? 'फ़िल्टर' : 'Filters'}
              {active > 0 && (
                <span className="ml-auto rounded-pill bg-ink px-2 py-0.5 text-heading9 text-ink-inverted">
                  {active}
                </span>
              )}
            </summary>
            <div className="border-t border-hairline p-4">
              <FilterPanel
                pathname={pathname}
                params={params}
                facets={result.facets}
                locale={locale}
              />
            </div>
          </details>

          <div className="hidden lg:block">
            <FilterPanel
              pathname={pathname}
              params={params}
              facets={result.facets}
              locale={locale}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-body3 text-ink-muted">
              {result.total}{' '}
              {locale === 'hi'
                ? 'सामान'
                : result.total === 1
                  ? 'product'
                  : 'products'}
            </p>
            <SortMenu
              pathname={pathname}
              params={params}
              current={
                typeof params.sort === 'string' ? params.sort : 'relevance'
              }
              locale={locale}
            />
          </div>

          <ListingResults
            pathname={pathname}
            params={params}
            result={result}
            locale={locale}
            emptyAction={emptyAction}
            list={list}
          />
        </div>
      </div>
    </div>
  );
}
