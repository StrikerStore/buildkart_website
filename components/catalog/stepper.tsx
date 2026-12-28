'use client';

import { ChevronsLeft, ChevronsRight, Minus, Plus } from 'lucide-react';
import { useOptimistic, useTransition } from 'react';
import { setCartQuantity } from '@/app/cart/actions';
import { useLocationSheet } from '@/components/location/location-provider';
import { cn } from '@/lib/cn';
import { gaCartChange } from '@/lib/google-ecommerce';
import { trackAddToCart, type PixelProduct } from '@/lib/meta-pixel';
import type { Locale } from '@/lib/i18n';

/**
 * ADD, and then `− n +` in the same footprint.
 *
 * `useOptimistic` is doing real work here rather than being decoration. The
 * quantity is authoritative on the server — it lives in a cookie the action
 * writes — so without it every tap would wait for a round trip before the
 * number moved, and a contractor adding twelve bags on a site connection would
 * be tapping into a control that appears frozen. The optimistic value updates
 * instantly and reconciles when the action returns; if it fails, React reverts
 * it and the true count reappears.
 *
 * `size` is fixed rather than hugging its content so a card's price row does not
 * reflow the moment ADD becomes a stepper.
 *
 * **Solid, everywhere.** It used to be a tint on a product card and solid only
 * in the product page's buy bar, on the reasoning that a grid of twenty filled
 * pills is a wall of colour. In practice the tint read as disabled — a
 * washed-out primary usually does — and the one action on a card is worth the
 * colour. There is no variant now, which is also one fewer thing to get wrong.
 *
 * **The ±5 jumps are `lg` only.** A contractor orders forty bags, not one, so
 * stepping by five is worth a control of its own — but five controls need about
 * 132px, and on a phone's two-up grid a product card is 159px wide with a price
 * to fit beside them. The buy bar and anywhere else `lg` renders has the room;
 * a card does not.
 */
export function Stepper({
  variantId,
  quantity,
  locale,
  size = 'sm',
  onChanged,
  label,
  fill = false,
  pixel,
}: {
  variantId: string;
  quantity: number;
  locale: Locale;
  size?: 'sm' | 'lg';
  /**
   * Fired *after* the write lands, for callers holding their own copy of the
   * cart — the mini cart's panel, which fetched its lines into local state and
   * would otherwise keep showing the totals from before the tap.
   */
  onChanged?: () => void;
  /** Overrides "ADD" — the buy bar has room for the full "Add to cart". */
  label?: string;
  /**
   * What to tell the Meta Pixel when the count goes up, and GA4 when it goes
   * up or down. A caller without it reports nothing.
   */
  pixel?: PixelProduct;
  /** On a card, the width of its column on a phone. */
  fill?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(quantity);
  const { canOrder, open: openLocation } = useLocationSheet();

  /** What `«` and `»` move by. Five is half a common pack order. */
  const JUMP = 5;

  function change(next: number) {
    /*
     * Nothing can be delivered without a delivery area, so ask rather than
     * add: the location prompt, or — out of area — "we don't deliver here
     * yet". Fewer is always allowed, so a cart from before can be emptied.
     */
    if (!canOrder && next > shown) {
      openLocation();
      return;
    }
    // On the tap, not after the write: an AddToCart is the shopper's intent,
    // and the pixel should not wait on (or depend on) the server round trip.
    if (pixel && next > shown) trackAddToCart(pixel, next - shown);
    if (pixel) gaCartChange(pixel, next - shown);
    startTransition(async () => {
      setShown(next);
      await setCartQuantity(variantId, next);
      // After, never before: the server owns the quantity, so a caller
      // refreshing on the way in would read the value this tap replaced.
      onChanged?.();
    });
  }

  const height = size === 'lg' ? 'h-[52px]' : 'h-10';
  const jumps = size === 'lg';

  if (shown === 0) {
    return (
      <button
        type="button"
        onClick={() => change(1)}
        disabled={pending}
        className={cn(
          height,
          'inline-flex w-[84px] items-center justify-center rounded-box border border-buy disabled:opacity-60',
          /*
           * Outlined on a card, solid in the buy bar.
           *
           * A grid of twenty cards is twenty ADD buttons, and twenty solid
           * green blocks turn the grid into a wall of colour that out-shouts
           * the products. The outline keeps the action findable and lets the
           * photo lead; the moment something is added it becomes the solid
           * stepper, so "in the cart" and "not yet" are two different shapes.
           * The product page's bar is the one decision on that screen, so it
           * stays solid.
           */
          size === 'lg'
            ? 'w-full bg-buy text-cta1 text-buy-foreground hover:bg-buy-dark'
            : 'bg-surface text-cta3 text-buy hover:bg-success-bg',
          fill && 'max-md:w-full',
        )}
      >
        {label ?? (locale === 'hi' ? 'जोड़ें' : 'ADD')}
      </button>
    );
  }

  return (
    <div
      className={cn(
        height,
        'inline-flex items-center rounded-box bg-buy text-buy-foreground',
        /*
         * Centred when the jumps are present, not spread edge to edge.
         *
         * The buy bar is the full width of the column, and `justify-between`
         * threw four similar glyphs into four corners of it — nothing read as
         * one control, and the two that mattered most were the furthest apart.
         * Centring keeps the cluster under one thumb.
         */
        size === 'lg' ? 'w-full justify-center' : 'w-[84px] justify-between',
        fill && 'max-md:w-full',
      )}
    >
      {/*
       * The double chevrons carry the jump, and the hairlines either side of
       * the `− n +` core are what make them legible: without that grouping the
       * row was four similar glyphs with no structure, spread to the corners of
       * a 654px bar. The count in the middle is the only thing that has to be
       * read at a glance, so it sits between them with the coarse controls
       * outboard.
       *
       * They `flex-1` rather than taking a fixed width, so the whole outer end
       * of the bar is tappable instead of a 44px square adrift in green — with
       * a `min-w-11` floor, because on the phone's buy bar this row is 210px
       * and five fixed controls would have squeezed each to 29px, under half
       * the 48px target PLAN.md sets for a gloved hand. The `md` cap stops the
       * chevrons stranding themselves at the ends of a wide desktop card.
       *
       * Clamped to one, not zero: `−` is how a line is removed, and a coarse
       * control that can empty the cart in a mistap is a different promise
       * from "five fewer".
       */}
      {jumps && (
        <>
          <button
            type="button"
            onClick={() => change(Math.max(1, shown - JUMP))}
            disabled={pending || shown <= 1}
            aria-label={locale === 'hi' ? `${JUMP} कम करें` : `Decrease by ${JUMP}`}
            className="grid h-full min-w-11 flex-1 place-items-center rounded-l-box hover:bg-buy-dark disabled:opacity-40 md:max-w-20"
          >
            <ChevronsLeft className="size-4" aria-hidden />
          </button>

          {/* The hairline is what groups the pair inside it as "by one". */}
          <span aria-hidden className="h-5 w-px shrink-0 bg-buy-foreground/30" />
        </>
      )}

      <button
        type="button"
        onClick={() => change(shown - 1)}
        disabled={pending}
        aria-label={locale === 'hi' ? 'एक कम करें' : 'Decrease quantity'}
        className={cn(
          'grid h-full w-11 place-items-center hover:bg-buy-dark disabled:opacity-60',
          !jumps && 'w-9 rounded-l-box',
        )}
      >
        <Minus className="size-4" aria-hidden />
      </button>

      {/* aria-live so a screen reader hears the new count without the whole
          control being re-announced on every tap. */}
      <span
        aria-live="polite"
        className={cn('text-cta3 tabular-nums', jumps && 'min-w-8 text-center')}
      >
        {shown}
      </span>

      <button
        type="button"
        onClick={() => change(shown + 1)}
        disabled={pending}
        aria-label={locale === 'hi' ? 'एक और जोड़ें' : 'Increase quantity'}
        className={cn(
          'grid h-full w-11 place-items-center hover:bg-buy-dark disabled:opacity-60',
          !jumps && 'w-9 rounded-r-box',
        )}
      >
        <Plus className="size-4" aria-hidden />
      </button>

      {jumps && (
        <>
          <span aria-hidden className="h-5 w-px shrink-0 bg-buy-foreground/30" />

          <button
            type="button"
            onClick={() => change(shown + JUMP)}
            disabled={pending}
            aria-label={locale === 'hi' ? `${JUMP} और जोड़ें` : `Increase by ${JUMP}`}
            className="grid h-full min-w-11 flex-1 place-items-center rounded-r-box hover:bg-buy-dark disabled:opacity-40 md:max-w-20"
          >
            <ChevronsRight className="size-4" aria-hidden />
          </button>
        </>
      )}
    </div>
  );
}
