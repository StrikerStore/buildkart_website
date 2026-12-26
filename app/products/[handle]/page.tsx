import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { api, storeSettings } from '@/lib/api/server';
import { cartCount, currentCart } from '@/lib/cart';
import { currentLocale } from '@/lib/locale';
import { currentPoint } from '@/lib/location';
import { defaultVariant } from '@/lib/default-variant';
import { imageUrl, IMAGE } from '@/lib/media';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb } from '@/components/catalog/breadcrumb';
import { ProductCard } from '@/components/catalog/product-card';
import { RateStamp } from '@/components/catalog/rate-stamp';
import { Gallery } from '@/components/product/gallery';
import { RecordView } from '@/components/product/record-view';
import { GoogleEvent } from '@/components/analytics/google-event';
import { TrackEvent } from '@/components/analytics/track-event';
import { gaItem } from '@/lib/google-ecommerce';
import { CURRENCY, toValue } from '@/lib/meta-pixel';
import { RecentlyViewed } from '@/components/catalog/recently-viewed';
import { recentlyViewed } from '@/lib/recently-viewed';
import { DeliveryLine } from '@/components/product/delivery-line';
import { Accordion } from '@/components/ui/accordion';
import { SpecsTable } from '@/components/product/specs-table';
import { AssuranceTiles } from '@/components/product/assurance-tiles';
import { ProductBar } from '@/components/product/product-bar';
import { SelectedPhotoProvider } from '@/components/product/selected-photo';
import { VariantPicker } from '@/components/product/variant-picker';
import { CashbackOffer } from '@/components/wallet/cashback-offer';

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ handle }, locale] = await Promise.all([params, currentLocale()]);
  const product = await (await api()).storefront.product.query({ handle });
  if (!product) return {};

  const name = (locale === 'hi' && product.nameHi) || product.nameEn;
  const description = (locale === 'hi' && product.seoDescriptionHi) || product.seoDescriptionEn;
  const image = await imageUrl(product.images[0]?.key, IMAGE.gallery);

  return {
    title: product.seoTitle ?? name,
    description: description ?? undefined,
    alternates: { canonical: `/products/${handle}` },
    openGraph: {
      title: product.seoTitle ?? name,
      description: description ?? undefined,
      type: 'website',
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const [{ handle }, locale, point] = await Promise.all([params, currentLocale(), currentPoint()]);

  const [product, cart, settings] = await Promise.all([
    // Priced for where the shopper is, like every card that led here.
    (await api()).storefront.product.query({ handle, ...point }),
    currentCart(),
    storeSettings(),
  ]);

  if (!product) notFound();

  const name = (locale === 'hi' && product.nameHi) || product.nameEn;
  const body = (locale === 'hi' && product.bodyHtmlHi) || product.bodyHtmlEn;
  const hi = locale === 'hi';
  const returnPolicy = (hi && product.returnPolicyHi) || product.returnPolicyEn;
  const faqs = (hi && product.faqsHi) || product.faqsEn;

  /*
   * Cart quantities resolved here and handed down as a map, because the picker
   * is a Client Component that cannot read the cookie and the selected variant
   * changes without a round trip. The map is small — one entry per line already
   * in the cart, not per variant on the page.
   */
  const quantities = Object.fromEntries(cart.map((line) => [line.variantId, line.qty]));

  // Read before `RecordView` writes this page's own handle, and filtered by it
  // anyway — a shelf whose first tile is the page you are on is not history.
  const seen = await recentlyViewed(product.handle);

  // The freshest price stamp across variants: on a rate-volatile line the
  // owner edits every size in one pass, so any of them answers "is this
  // today's rate?".
  const newestPrice = product.variants
    .map((variant) => variant.priceUpdatedAt)
    .filter((value): value is string => value !== null)
    .sort()
    .at(-1);

  // The photo of the variant the picker opens on, when its colour has one.
  const firstPhoto = defaultVariant(product.variants)?.imageKey ?? null;
  const variantPhotos = [...new Set(product.variants.flatMap((variant) => variant.imageKey ?? []))];

  // The "from" price a shopper sees first, since no variant is chosen yet.
  const fromPrice =
    product.variants.length > 0
      ? Math.min(...product.variants.map((variant) => toValue(variant.price)))
      : null;

  return (
    <>
      <ProductBar
        name={name}
        backHref={product.category ? `/category/${product.category.slug}` : '/'}
        cartCount={cartCount(cart)}
        locale={locale}
      />
      {/* No room left here for the fixed bars: `CartBar` puts it after the footer. */}
      <div className="page-w page-x pb-8 md:pt-5 md:pb-5">
        <div className="hidden md:block">
          <Breadcrumb
            trail={
              product.category
                ? [
                    {
                      href: `/category/${product.category.slug}`,
                      label:
                        (locale === 'hi' && product.category.nameHi) || product.category.nameEn,
                    },
                  ]
                : []
            }
            current={name}
            locale={locale}
          />
        </div>

        <SelectedPhotoProvider key={product.id} initialKey={firstPhoto}>
          <div className="gap-8 lg:flex lg:items-start">
            <div className="-mx-4 bg-surface px-4 pt-3 md:mx-0 md:bg-transparent md:p-0 lg:w-1/2 lg:max-w-lg">
              <Gallery
                images={product.images}
                variantKeys={variantPhotos}
                name={name}
                locale={locale}
              />
            </div>

            <div className="min-w-0 flex-1 md:mt-5 lg:mt-0">
              {/* Above the brand: delivery is what this audience checks first. */}
              <div className="mb-2 hidden md:block">
                <DeliveryLine
                  fallbackHours={settings.commerce.promiseHours}
                  codEnabled={settings.commerce.codEnabled}
                  pricingKind={product.pricingKind}
                  located={product.located}
                  freeAbove={settings.deliveryCharges.freeAbove}
                  locale={locale}
                />
              </div>

              {/* The brand no longer sits above the name: every product name here
                already opens with it ("UltraTech Cement OPC 53 Grade"), so the
                line was the same word twice in two type sizes. It still reaches a
                crawler through the JSON-LD below. */}
              <div className="-mx-4 bg-surface px-4 pt-4 md:mx-0 md:bg-transparent md:p-0">
                <h1 className="text-title text-ink md:text-heading2">{name}</h1>

                {product.badges.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {product.badges.map((badge) => (
                      <Badge key={badge.id} tone={badge.tone}>
                        {(locale === 'hi' && badge.labelHi) || badge.labelEn}
                      </Badge>
                    ))}
                  </div>
                )}

                {product.isRateVolatile && newestPrice && (
                  <RateStamp
                    updatedAt={newestPrice}
                    locale={locale}
                    className="hidden text-body4 md:flex"
                  />
                )}
              </div>

              <div className="md:mt-5">
                <VariantPicker
                  options={product.options}
                  variants={product.variants}
                  quantities={quantities}
                  locale={locale}
                  productName={name}
                  handle={product.handle}
                  pixelName={product.nameEn}
                  bulkTierBasis={product.bulkTierBasis}
                  priceNote={
                    <div className="mt-2 space-y-2">
                      {product.isRateVolatile && newestPrice && (
                        <RateStamp updatedAt={newestPrice} locale={locale} className="text-body4" />
                      )}
                      <DeliveryLine
                        compact
                        fallbackHours={settings.commerce.promiseHours}
                        codEnabled={settings.commerce.codEnabled}
                        pricingKind={product.pricingKind}
                        located={product.located}
                        freeAbove={settings.deliveryCharges.freeAbove}
                        locale={locale}
                      />
                    </div>
                  }
                  assurance={
                    <AssuranceTiles
                      fallbackHours={settings.commerce.promiseHours}
                      codEnabled={settings.commerce.codEnabled}
                      locale={locale}
                    />
                  }
                  offer={<CashbackOffer rules={settings.wallet} locale={locale} />}
                  details={
                    /*
                     * Everything worth reading about this product, as one closed
                     * stack: description, specifications, FAQs, return terms.
                     *
                     * All four start closed. This is a phone-first shop and the
                     * ADD button is what the page is for — four open blocks of
                     * prose push it, the suggestions rail and everything under
                     * them off the screen for a shopper who only wanted the price.
                     * A closed bar costs one tap for the shopper who does want the
                     * detail, and costs nothing for the one who does not.
                     *
                     * Each bar renders only when the owner has written it: a
                     * "Returns" row that opens on nothing is worse than no row.
                     *
                     * The HTML is sanitised on write in `write/products.ts`, never
                     * on read — re-sanitising here would be a second, divergent
                     * definition of what is safe.
                     */
                    body || product.specs.length > 0 || faqs || returnPolicy ? (
                      <section className="-mx-2 rounded-card bg-surface px-4 md:mx-0 md:mt-3 md:border md:border-hairline">
                        {body && (
                          <Accordion title={hi ? 'विवरण' : 'Description'}>
                            <div
                              className="prose-bk text-ink"
                              dangerouslySetInnerHTML={{ __html: body }}
                            />
                          </Accordion>
                        )}

                        {product.specs.length > 0 && (
                          <Accordion title={hi ? 'जानकारी' : 'Specifications'}>
                            <SpecsTable specs={product.specs} />
                          </Accordion>
                        )}

                        {faqs && (
                          <Accordion
                            title={hi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}
                          >
                            <div className="prose-bk" dangerouslySetInnerHTML={{ __html: faqs }} />
                          </Accordion>
                        )}

                        {returnPolicy && (
                          <Accordion title={hi ? 'वापसी और बदली' : 'Returns & exchange'}>
                            <div
                              className="prose-bk"
                              dangerouslySetInnerHTML={{ __html: returnPolicy }}
                            />
                          </Accordion>
                        )}
                      </section>
                    ) : null
                  }
                />
              </div>
            </div>
          </div>
        </SelectedPhotoProvider>

        {/*
         * "You may also like", at the foot of the page and always on.
         *
         * It used to live inside the buy column and appear only after the first
         * add. That hid it from everyone still deciding — which is the shopper a
         * recommendation is actually for — and it moved the page under them at
         * the moment they tapped ADD. One shelf, in the place a shelf belongs.
         */}
        {product.related.length > 0 && (
          <section className="mt-8 md:mt-10">
            <h2 className="mb-3 text-heading4 text-ink">
              {locale === 'hi' ? 'यह भी पसंद आ सकता है' : 'You may also like'}
            </h2>
            <div className="rail flex -mx-4 gap-3 px-4 pb-1 [--rail-pad:16px] sm:mx-0 sm:px-0 sm:[--rail-pad:0px]">
              {product.related.map((related) => (
                <div key={related.handle} className="w-[160px] sm:w-[180px]">
                  <ProductCard product={related} locale={locale} />
                </div>
              ))}
            </div>
          </section>
        )}

        <RecentlyViewed cards={seen} locale={locale} className="mt-10" />

        {/* Fires after paint. Nothing on screen waits for it. */}
        <RecordView handle={product.handle} />

        {/*
         * Meta Pixel ViewContent. The value is the lowest variant price — the
         * "from" price a shopper sees first — since no variant is chosen yet.
         */}
        <TrackEvent
          name="ViewContent"
          params={{
            content_ids: [product.handle],
            content_name: product.nameEn,
            content_type: 'product',
            ...(product.category ? { content_category: product.category.nameEn } : {}),
            ...(fromPrice !== null ? { value: fromPrice, currency: CURRENCY } : {}),
          }}
        />

        {/* GA4's view_item, from the same figures. */}
        <GoogleEvent
          name="view_item"
          id={product.handle}
          params={{
            currency: CURRENCY,
            ...(fromPrice !== null ? { value: fromPrice } : {}),
            items: [
              gaItem({
                handle: product.handle,
                name: product.nameEn,
                price: String(fromPrice ?? 0),
                category: product.category?.nameEn,
                brand: product.brandName,
              }),
            ],
          }}
        />

        {/*
         * Product structured data. Rendered from the same DTO the page uses, so
         * the price Google reads and the price the shopper sees cannot diverge —
         * which is the failure that gets a merchant's rich results suspended.
         */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Product',
              name,
              ...(product.brandName
                ? { brand: { '@type': 'Brand', name: product.brandName } }
                : {}),
              ...(product.variants.length > 0
                ? {
                    offers: product.variants.map((variant) => ({
                      '@type': 'Offer',
                      price: variant.price,
                      priceCurrency: 'INR',
                      availability: variant.inStock
                        ? 'https://schema.org/InStock'
                        : 'https://schema.org/OutOfStock',
                      ...(variant.sku ? { sku: variant.sku } : {}),
                    })),
                  }
                : {}),
            }),
          }}
        />
      </div>
    </>
  );
}
