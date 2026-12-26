'use client';

import { useState } from 'react';
import { ChevronRight, TrendingDown } from 'lucide-react';
import {
  discountPercent,
  formatINR,
  type BulkTierBasis,
  type StorefrontVariantDto,
} from '@StrikerStore/contract';
import type { Locale } from '@/lib/i18n';
import { Stepper } from '@/components/catalog/stepper';
import { PriceLadderSheet } from './price-ladder-sheet';
import { usePublishPhoto } from './selected-photo';
import { useVariantSelection, VariantAxes, type Axis } from './variant-axes';

/**
 * Choosing a size, grade or colour — and everything that changes with it.
 *
 * The one genuinely stateful screen on the storefront, and it is stateful for a
 * real reason: price, unit, stock and the add control all belong to the
 * *variant*, so they cannot be rendered until the shopper has picked one.
 *
 * The axis buttons and the selection rules — big buttons, unsellable options
 * shown and disabled, the cheapest sellable variant selected first — live in
 * `variant-axes.tsx`, shared with the card's quick-options sheet.
 */
export function VariantPicker({
  options,
  variants,
  quantities,
  locale,
  productName,
  handle,
  pixelName,
  bulkTierBasis,
  priceNote,
  assurance,
  offer,
  details,
}: {
  options: Axis[];
  variants: StorefrontVariantDto[];
  /** variantId → quantity already in the cart, resolved on the server. */
  quantities: Record<string, number>;
  locale: Locale;
  /** For the bulk sheet's subtitle — it opens over the page, not beside it. */
  productName: string;
  /** The product's handle and English name, for the Meta Pixel's AddToCart. */
  handle: string;
  pixelName: string;
  /** How this product's rungs read, so the ladder is worded once. */
  bulkTierBasis: BulkTierBasis;
  /** Under the price on a phone: how fresh the rate is, and what delivery costs. */
  priceNote?: React.ReactNode;
  /** The three tiles after the options, on a phone. */
  assurance?: React.ReactNode;
  /**
   * The cashback strip, built on the page from the store's wallet rules.
   * Its own strip on every screen size, not part of the desktop price card.
   */
  offer?: React.ReactNode;
  /**
   * The disclosure stack: description, specifications, FAQs, return terms.
   *
   * Rendered here rather than by the page so it stays directly under the price
   * card — the order is the design: price, then everything a shopper might want
   * to read about it. Built on the page because none of the four depends on the
   * selected variant, and passed through as one node so they cannot drift
   * apart.
   */
  details?: React.ReactNode;
}) {
  const selection = useVariantSelection(options, variants);
  const { selected } = selection;
  usePublishPhoto(selected?.imageKey ?? null);

  const [bulkOpen, setBulkOpen] = useState(false);

  const unit = selected ? (locale === 'hi' && selected.unitLabelHi) || selected.unitLabelEn : null;
  const showCompare =
    selected?.compareAtPrice && Number(selected.compareAtPrice) > Number(selected.price);

  /** The first rung, which is the one the band advertises. */
  const firstTier = selected?.tiers[0] ?? null;

  const lowStock =
    selected?.inStock === true && selected.stockQty !== null && selected.stockQty <= 10;
  const off = selected ? discountPercent(selected.price, selected.compareAtPrice) : null;

  /** What is chosen, in the bar that follows the shopper down the page. */
  const summary = selection.chosen.filter(Boolean).join(', ') || unit;

  /** The bulk offer and the low-stock nudge: under the price, wherever it is. */
  const extras = selected && (
    <>
      {/*
       * The bulk offer, as a banded row rather than a text link.
       *
       * It is the strongest commercial argument on the page for this
       * shop's actual customer — a contractor buying forty bags, not a
       * homeowner buying one — and as an underlined sentence it read as a
       * footnote. The tint and the full-width band give it the weight of
       * an offer while staying clearly secondary to the price above it.
       *
       * Still tappable, because "bulk price ₹415" raises a question the
       * row itself cannot answer: how many, and by when.
       */}
      {selected.tiers.length > 0 && firstTier && (
        <button
          type="button"
          onClick={() => setBulkOpen(true)}
          className="mt-3 flex w-full items-center gap-2 rounded-box border border-success/25 bg-success-bg px-3 py-2.5 text-left"
        >
          <TrendingDown className="size-5 shrink-0 text-success-fg" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-heading6 text-success-fg">
              {locale === 'hi'
                ? `बल्क भाव ${formatINR(firstTier.unitPrice)} से`
                : `Bulk from ${formatINR(firstTier.unitPrice)}`}
              {firstTier.minQuantity !== null
                ? ` · ${firstTier.minQuantity}+`
                : ` · ${locale === 'hi' ? 'ऊपर' : 'above'} ${formatINR(firstTier.minAmount!)}`}
            </span>
            <span className="block text-body5 text-success-fg/80">
              {selected.tiers.length === 1
                ? locale === 'hi'
                  ? 'बड़े ऑर्डर पर — कैसे?'
                  : 'On large orders — see how'
                : locale === 'hi'
                  ? `${selected.tiers.length} भाव — सब देखें`
                  : `${selected.tiers.length} price breaks — see all`}
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-success-fg" aria-hidden />
        </button>
      )}

      {/* Only when it is genuinely low. A count on every variant trains
          people to ignore it, and then it cannot do its one job. */}
      {lowStock && (
        <p className="mt-1 text-body3 text-warning">
          {locale === 'hi' ? `सिर्फ़ ${selected.stockQty} बचे` : `Only ${selected.stockQty} left`}
        </p>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-2 md:gap-5">
      {/*
       * The price under the name, on a phone. It closes the white card the photo
       * and the name opened on the page, which is why it has no top edge.
       */}
      <div className="-mx-4 rounded-b-card bg-surface px-4 pb-4 md:hidden">
        {selected && (
          <>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
              <span className="text-price text-ink">{formatINR(selected.price)}</span>
              {unit && <span className="text-option text-ink-muted">{unit}</span>}
              {showCompare && selected.compareAtPrice && (
                <span className="text-option text-ink-muted line-through">
                  {formatINR(selected.compareAtPrice)}
                </span>
              )}
              {off !== null && off > 0 && (
                <span className="rounded-md bg-success-bg px-2 py-0.5 text-heading8 text-success-fg">
                  {off}% OFF
                </span>
              )}
            </p>
            <p className="text-body4 text-ink-muted">
              {locale === 'hi' ? 'सभी टैक्स सहित' : 'Inclusive of all taxes'}
            </p>
            {extras}
          </>
        )}
        {priceNote}
      </div>

      {options.length > 0 && (
        <div className="-mx-2 rounded-card bg-surface p-4 md:mx-0 md:bg-transparent md:p-0">
          <VariantAxes options={options} selection={selection} />
        </div>
      )}

      {selected ? (
        // Desktop only. On a phone the price is under the name and the add
        // control is in the sticky bar; this card holds both together.
        <div className="hidden rounded-card border border-hairline bg-surface p-4 md:block">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-heading2 text-ink">{formatINR(selected.price)}</span>
            {unit && <span className="text-body2 text-ink-muted">{unit}</span>}
            {showCompare && selected.compareAtPrice && (
              <span className="text-body2 text-ink-faint line-through">
                {formatINR(selected.compareAtPrice)}
              </span>
            )}
          </div>

          {extras}

          <div className="mt-4">
            {selected.inStock ? (
              <Stepper
                variantId={selected.id}
                quantity={quantities[selected.id] ?? 0}
                locale={locale}
                size="lg"
                label={locale === 'hi' ? 'कार्ट में डालें' : 'Add to cart'}
                pixel={{ handle, name: pixelName, price: selected.price }}
              />
            ) : (
              <p className="rounded-box bg-surface-muted py-3 text-center text-cta2 text-ink-muted">
                {locale === 'hi' ? 'यह साइज़ अभी नहीं है' : 'This option is out of stock'}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="rounded-card border border-hairline bg-surface p-4 text-body2 text-ink-muted">
          {locale === 'hi' ? 'ऊपर से एक विकल्प चुनें।' : 'Choose an option above to see the price.'}
        </p>
      )}

      {assurance}

      {offer}

      {details}

      {selected && selected.tiers.length > 0 && (
        <PriceLadderSheet
          open={bulkOpen}
          onClose={() => setBulkOpen(false)}
          productName={productName}
          listPrice={selected.price}
          tiers={selected.tiers}
          basis={bulkTierBasis}
          unit={unit}
          locale={locale}
        />
      )}

      {/*
       * "You may also like", after the first add.
       *
       * Hidden until then on purpose. Before the add, the shopper is deciding
       * about *this* product and a shelf of alternatives is an argument
       * against the decision they are making; after it, the same shelf is the
       * next thing they need. It is also where the eye already is, because the
       * add they just made was at the bottom of the screen.
       */}

      {/*
       * The sticky buy bar — phones only.
       *
       * The price and the add control follow the shopper down a long product
       * page, which is the quick-commerce pattern and the reason this screen
       * converts on a phone at all: the description, the specs and the FAQs
       * are all worth reading, and every one of them pushes the ADD button off
       * the screen.
       *
       * It repeats the price under the name on purpose: that one is read while
       * choosing, this one is there when the choosing is done.
       *
       * `CartBar` is suppressed on product routes so the two fixed bars cannot
       * stack; the header keeps a cart icon, so the way to the cart is not
       * lost.
       */}
      {selected && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex h-[var(--buy-bar-h)] items-center border-t border-hairline bg-surface px-3 shadow-sheet md:hidden">
          <div className="flex w-full items-center gap-3">
            <div className="min-w-0 flex-1">
              {summary && <p className="truncate text-body4 text-ink-muted">{summary}</p>}
              <p className="text-heading3 text-ink">{formatINR(selected.price)}</p>
              {showCompare && selected.compareAtPrice ? (
                <p className="flex gap-1.5 text-body4 whitespace-nowrap">
                  <span className="text-ink-muted line-through">
                    {formatINR(selected.compareAtPrice)}
                  </span>
                  {off !== null && off > 0 && (
                    <span className="font-semibold text-success-fg">{off}% OFF</span>
                  )}
                </p>
              ) : (
                <p className="truncate text-body5 text-ink-muted">
                  {locale === 'hi' ? 'सभी टैक्स सहित' : 'Inclusive of all taxes'}
                </p>
              )}
            </div>

            {/*
             * A fixed width, not `shrink-0` around a `w-full` button.
             *
             * `size="lg"` makes the stepper fill its parent, and a
             * shrink-to-fit parent collapsed it to a stub — which is why the
             * button read as a small faded box rather than the primary action
             * on the screen.
             *
             * 210px, not 150: the stepper carries five controls now, and at
             * 150 they came out 29px wide each.
             */}
            <div className="w-[210px] shrink-0">
              {selected.inStock ? (
                <Stepper
                  variantId={selected.id}
                  quantity={quantities[selected.id] ?? 0}
                  locale={locale}
                  size="lg"
                  label={locale === 'hi' ? 'कार्ट में डालें' : 'Add to cart'}
                  pixel={{ handle, name: pixelName, price: selected.price }}
                />
              ) : (
                <span className="inline-flex h-[52px] w-full items-center justify-center rounded-box bg-surface-muted text-cta2 text-ink-muted">
                  {locale === 'hi' ? 'स्टॉक ख़त्म' : 'Out of stock'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
