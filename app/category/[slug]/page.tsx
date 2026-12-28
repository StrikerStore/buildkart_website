import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { api, categoryNav } from '@/lib/api/server';
import { categorySide } from '@/lib/category-side';
import { currentLocale } from '@/lib/locale';
import { currentPoint } from '@/lib/location';
import { buildHref, readQuery, type SearchParams } from '@/lib/list-query';
import { Breadcrumb } from '@/components/catalog/breadcrumb';
import { CategoryBar } from '@/components/catalog/category-bar';
import { CategoryFilters } from '@/components/catalog/category-filters';
import { CategorySide } from '@/components/catalog/category-side';
import { ListingResults } from '@/components/catalog/listing-results';

/*
 * `params` and `searchParams` are Promises in this version of Next — they are
 * awaited, not destructured. See `node_modules/next/dist/docs`, which the
 * generated AGENTS.md in this directory points at.
 */
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

/**
 * Title and description from the owner's SEO fields, falling back to the
 * category's own name. `generateMetadata` runs its own query rather than
 * sharing the page's, which is one extra call — the alternative is hoisting the
 * fetch into a module-level cache keyed by slug, and a wrong cache key here
 * would serve one category's title on another's page.
 */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, search, locale] = await Promise.all([
    params,
    searchParams,
    currentLocale(),
  ]);

  const page = await (await api()).storefront.category.query({
    slug,
    ...readQuery(search),
  });
  if (!page) return {};

  const name = (locale === 'hi' && page.category.nameHi) || page.category.nameEn;
  const description =
    page.category.seoDescription ??
    ((locale === 'hi' && page.category.descriptionHi) || page.category.descriptionEn);

  return {
    title: page.category.seoTitle ?? name,
    description: description ?? undefined,
    alternates: { canonical: `/category/${slug}` },
    /*
     * Page 2 and any filtered view are noindex. They are real, linkable URLs —
     * that is why pagination uses links — but they are also near-duplicates of
     * page 1, and letting a crawler index forty filter permutations of the same
     * twenty products is how a small catalogue buries itself.
     *
     * Spread rather than `robots: undefined`: Next merges every key a page
     * returns, an undefined one included, so that would wipe the layout's
     * site-wide noindex while the shop is closed to crawlers.
     */
    ...(Object.keys(search).length > 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, search, locale, point, tree] = await Promise.all([
    params,
    searchParams,
    currentLocale(),
    currentPoint(),
    // The header asks for the same list, so this is not a second call. Without
    // it the page loses its side list, not its products.
    categoryNav().catch(() => []),
  ]);

  const side = categorySide(tree, slug, search.all === '1');
  // Temporary: which sub-category comes first is the owner's to change.
  if (side.redirectSlug) redirect(buildHref(`/category/${side.redirectSlug}`, search, {}));

  const page = await (await api()).storefront.category.query({
    slug,
    ...readQuery(search),
    ...point,
  });

  // The API answers a missing category with `null` rather than throwing, so
  // the route can render the real 404 rather than translate an exception.
  if (!page) notFound();

  const hi = locale === 'hi';
  const name = (hi && page.category.nameHi) || page.category.nameEn;
  const description = (hi && page.category.descriptionHi) || page.category.descriptionEn;
  const pathname = `/category/${slug}`;

  return (
    <>
      <CategoryBar name={name} locale={locale} />

      <div className="page-w flex items-start md:px-6 lg:gap-6">
        {side.entries.length > 0 && <CategorySide entries={side.entries} locale={locale} />}

        <div className="min-w-0 flex-1 px-2 pb-6 md:px-3 lg:px-0 lg:py-5">
          <div className="hidden md:mt-4 md:block lg:mt-0">
            <Breadcrumb
              trail={page.ancestors.map((step) => ({
                href: `/category/${step.slug}`,
                label: (hi && step.nameHi) || step.nameEn,
              }))}
              current={name}
              locale={locale}
            />
          </div>
          {/* The slim bar shows the name on a phone. */}
          <h1 className="text-heading2 text-ink max-md:sr-only md:mb-3">{name}</h1>
          {description && (
            <p className="mb-3 hidden max-w-2xl text-body2 text-ink-muted md:block">{description}</p>
          )}

          <CategoryFilters pathname={pathname} params={search} result={page} locale={locale} />
          <ListingResults
            pathname={pathname}
            params={search}
            result={page}
            locale={locale}
            list={{ id: `category_${slug}`, name: page.category.nameEn }}
            emptyAction={{ href: '/', label: hi ? 'होम' : 'Back to home' }}
            stacked
          />
        </div>
      </div>
    </>
  );
}
