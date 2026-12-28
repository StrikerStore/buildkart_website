import type { StorefrontCardDto, StorefrontSectionDto } from '@StrikerStore/contract';
import type { Locale } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { SectionHeader } from '@/components/ui/section-header';
import { CategoryTile } from '@/components/catalog/category-tile';
import { ProductCard } from '@/components/catalog/product-card';
import { RecentlyViewed } from '@/components/catalog/recently-viewed';
import { BannerStrip } from './banner-strip';
import { CustomerReviews } from './customer-reviews';
import { TrustStrip } from './trust-strip';

/**
 * The home page's running order, as the owner arranged it in the admin.
 *
 * A `switch` over a discriminated union, one branch per
 * `HOMEPAGE_SECTION_TYPES` value. That shape is the point: adding a section
 * kind means adding a branch here and a case in `resolveSection` on the server,
 * and the compiler names both if either is missed. Nothing about the page's
 * order or contents is written in this file — it all comes from the database.
 */
export function HomepageSections({
  sections,
  seen,
  locale,
}: {
  sections: StorefrontSectionDto[];
  /** This shopper's recently viewed products, for a RECENTLY_VIEWED section. */
  seen: StorefrontCardDto[];
  locale: Locale;
}) {
  const firstGrid = sections.find((section) => section.type === 'CATEGORY_GRID')?.id;

  return (
    /*
     * A column on a phone only so the first category grid can move up, straight
     * under the main banner. Everything else keeps the owner's order, and a
     * computer keeps all of it.
     */
    <div className="max-md:flex max-md:flex-col max-md:*:w-full">
      {sections.map((section) => {
        switch (section.type) {
          case 'CATEGORY_GRID':
            return (
              <section
                key={section.id}
                className={cn('page-w page-x py-5', section.id === firstGrid && 'max-md:order-first')}
              >
                <SectionHeader
                  titleEn={section.titleEn}
                  titleHi={section.titleHi}
                  locale={locale}
                />
                {/*
                 * Four across on a phone. Three left the tiles larger than
                 * they need to be and pushed the row below off the fold.
                 *
                 * A wrapping flex row rather than a CSS grid, because a grid
                 * cannot centre a row it does not fill. Each tile is sized to
                 * exactly a 4/6/8-column track (the width less its share of
                 * the gaps), so a left-aligned grid looks as it always did and
                 * the owner's alignment only moves a short row.
                 */}
                <div
                  className={cn(
                    'flex flex-wrap gap-2 max-md:gap-y-4',
                    section.align === 'center' && 'justify-center',
                  )}
                >
                  {section.categories.map((category) => (
                    <div
                      key={category.slug}
                      className="w-[calc((100%_-_1.5rem)/4)] md:w-[calc((100%_-_2.5rem)/6)] lg:w-[calc((100%_-_3.5rem)/8)]"
                    >
                      <CategoryTile category={category} locale={locale} />
                    </div>
                  ))}
                </div>
              </section>
            );

          case 'PRODUCT_CAROUSEL':
          case 'TAG_CAROUSEL':
          case 'NEW_ARRIVALS':
          case 'TRENDING':
          case 'RATE_TICKER':
            return (
              <section key={section.id} className="page-w page-x py-5">
                <SectionHeader
                  titleEn={section.titleEn}
                  titleHi={section.titleHi}
                  href={section.href}
                  locale={locale}
                />
                {/*
                 * A rail, not a grid: a home page band is a *sample* the
                 * shopper swipes through, and wrapping it into rows makes it
                 * compete with the band below for the same attention.
                 */}
                <div className="rail flex -mx-4 gap-3 px-4 pb-1 [--rail-pad:16px]">
                  {section.products.map((product) => (
                    <div key={product.handle} className="w-[160px] sm:w-[180px]">
                      <ProductCard
                        product={product}
                        locale={locale}
                        // Only the rate ticker: a freshness stamp on every
                        // band would stop meaning "this one moves daily".
                        showRateStamp={section.type === 'RATE_TICKER'}
                      />
                    </div>
                  ))}
                </div>
              </section>
            );

          case 'BANNER_STRIP':
            return (
              <section key={section.id} className="page-w page-x py-5">
                <SectionHeader
                  titleEn={section.titleEn}
                  titleHi={section.titleHi}
                  locale={locale}
                />
                <BannerStrip banners={section.banners} locale={locale} />
              </section>
            );

          case 'CUSTOMER_REVIEWS':
            return (
              <CustomerReviews
                key={section.id}
                titleEn={section.titleEn}
                titleHi={section.titleHi}
                reviews={section.reviews}
                averageRating={section.averageRating}
                reviewCount={section.reviewCount}
                locale={locale}
              />
            );

          /*
           * No `page-w page-x` wrapper and no heading: the strip is a full-bleed
           * rule between bands, not a titled one. Its own tinted background is
           * what separates it from the section above.
           */
          case 'TRUST_STRIP':
            return (
              <TrustStrip
                key={section.id}
                markers={section.markers}
                promiseHours={section.promiseHours}
                locale={locale}
              />
            );

          // The API only says where the rail goes; the products are this
          // shopper's own, read from their cookie. Hides itself below two.
          case 'RECENTLY_VIEWED':
            return (
              <RecentlyViewed
                key={section.id}
                cards={seen}
                title={(locale === 'hi' && section.titleHi) || section.titleEn}
                locale={locale}
                className="page-w page-x py-5"
              />
            );
        }
      })}
    </div>
  );
}
