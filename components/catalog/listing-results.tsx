import { STOREFRONT_PAGE_SIZE, type StorefrontListResultDto } from '@StrikerStore/contract';
import { GoogleItemList } from '@/components/analytics/google-item-list';
import { activeFilterCount, buildHref, type SearchParams } from '@/lib/list-query';
import type { Locale } from '@/lib/i18n';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from './pagination';
import { ProductGrid } from './product-grid';

/** The products of a listing, its pages, and what to say when there are none. */
export function ListingResults({
  pathname,
  params,
  result,
  locale,
  emptyAction,
  list,
  stacked = false,
}: {
  pathname: string;
  params: SearchParams;
  result: StorefrontListResultDto;
  locale: Locale;
  /** Where "nothing here" should send someone when no filters are on. */
  emptyAction?: { href: string; label: string };
  /** The list GA4 reports its views and picks under, in English. */
  list?: { id: string; name: string };
  /** Cards for a phone's narrow column. See `ProductCard`. */
  stacked?: boolean;
}) {
  const filtered = activeFilterCount(params) > 0 || Boolean(params.q);

  /*
   * An out-of-range page is not an empty result, and conflating them sends a
   * shopper who followed a stale link — or a crawler that kept an old page 4 —
   * to "nothing here yet" for a category that is full. It has its own state,
   * pointing back at the first page rather than at the home page.
   */
  const outOfRange = result.total > 0 && result.products.length === 0 && result.page > 1;

  return (
    <>
      {result.products.length > 0 ? (
        <>
          {list ? (
            <GoogleItemList
              list={list}
              products={result.products}
              firstIndex={(result.page - 1) * STOREFRONT_PAGE_SIZE}
            >
              <ProductGrid products={result.products} locale={locale} stacked={stacked} />
            </GoogleItemList>
          ) : (
            <ProductGrid products={result.products} locale={locale} stacked={stacked} />
          )}
          <Pagination
            pathname={pathname}
            params={params}
            page={result.page}
            totalPages={result.totalPages}
            locale={locale}
          />
        </>
      ) : outOfRange ? (
        <EmptyState
          title={locale === 'hi' ? 'यह पेज मौजूद नहीं है' : 'That page does not exist'}
          body={
            locale === 'hi'
              ? `यहाँ ${result.totalPages} पेज हैं।`
              : `There ${result.totalPages === 1 ? 'is' : 'are'} ${result.totalPages} page${result.totalPages === 1 ? '' : 's'} of results.`
          }
          actionHref={buildHref(pathname, params, { page: 1 })}
          actionLabel={locale === 'hi' ? 'पहला पेज' : 'Back to the first page'}
        />
      ) : (
        /*
         * Two different empty states, because they have two different
         * causes and two different fixes. Filters that match nothing want
         * "clear them"; a genuinely empty category wants a way out.
         */
        <EmptyState
          title={
            filtered
              ? locale === 'hi'
                ? 'इन फ़िल्टर से कुछ नहीं मिला'
                : 'Nothing matches those filters'
              : locale === 'hi'
                ? 'जल्द आ रहा है'
                : 'Coming soon'
          }
          body={
            filtered
              ? locale === 'hi'
                ? 'कुछ फ़िल्टर हटाकर दोबारा देखें।'
                : 'Try removing a filter or two.'
              : undefined
          }
          actionHref={filtered ? buildHref(pathname, params, { clear: true }) : emptyAction?.href}
          actionLabel={
            filtered ? (locale === 'hi' ? 'फ़िल्टर हटाएँ' : 'Clear filters') : emptyAction?.label
          }
        />
      )}
    </>
  );
}
