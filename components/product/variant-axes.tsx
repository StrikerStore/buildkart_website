'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { StorefrontVariantDto } from '@StrikerStore/contract';
import { cn } from '@/lib/cn';
import { defaultVariant } from '@/lib/default-variant';

export type Axis = { name: string; position: number; values: string[] };

export type VariantSelection = {
  chosen: (string | null)[];
  choose: (axisIndex: number, value: string) => void;
  selected: StorefrontVariantDto | null;
  stateOf: (axisIndex: number, value: string) => 'sellable' | 'out' | 'missing';
};

const axisValueOf = (variant: StorefrontVariantDto, index: number) =>
  [variant.option1Value, variant.option2Value, variant.option3Value][index] ?? null;

/**
 * Which variant the shopper has picked, and what each remaining choice leads to.
 *
 * Shared by the product page and the card's quick-options sheet, so the two
 * cannot disagree about which size is sellable or which one opens selected.
 *
 * **The initial selection is the cheapest sellable variant**, which is the one
 * the card advertised. Landing on a price that differs from the tile that was
 * tapped is the fastest way to lose this audience's trust.
 */
export function useVariantSelection(
  options: Axis[],
  variants: StorefrontVariantDto[],
): VariantSelection {
  const initial = useMemo(() => defaultVariant(variants), [variants]);

  const [chosen, setChosen] = useState<(string | null)[]>(() =>
    options.map((_, index) => (initial ? axisValueOf(initial, index) : null)),
  );

  const selected = useMemo(
    () =>
      variants.find((variant) =>
        options.every((_, index) => axisValueOf(variant, index) === chosen[index]),
      ) ?? null,
    [variants, options, chosen],
  );

  function choose(axisIndex: number, value: string) {
    setChosen((current) => current.map((entry, index) => (index === axisIndex ? value : entry)));
  }

  /**
   * Whether any variant exists and is sellable for a value on one axis, given
   * what is chosen on the *other* axes.
   *
   * Scoped that way so a two-axis product behaves: with Size 4L picked, the
   * colour list greys out only the colours unavailable in 4L, rather than every
   * colour that is out in some other size.
   */
  function stateOf(axisIndex: number, value: string): 'sellable' | 'out' | 'missing' {
    const matches = variants.filter(
      (variant) =>
        axisValueOf(variant, axisIndex) === value &&
        options.every(
          (_, index) =>
            index === axisIndex ||
            chosen[index] === null ||
            axisValueOf(variant, index) === chosen[index],
        ),
    );
    if (matches.length === 0) return 'missing';
    return matches.some((variant) => variant.inStock) ? 'sellable' : 'out';
  }

  return { chosen, choose, selected, stateOf };
}

/**
 * One row of buttons per axis.
 *
 * Buttons, not a dropdown: PLAN.md §6.4 asks for it and the audience justifies
 * it — "12mm" written on a target beats a select whose options are hidden until
 * tapped, especially with gloves on.
 *
 * **Unsellable combinations are shown and disabled**, never hidden. A shopper
 * looking for 20mm needs to learn the shop stocks it and is out, not that it
 * does not exist — those are different facts and only one of them brings them
 * back tomorrow.
 */
export function VariantAxes({
  options,
  selection,
}: {
  options: Axis[];
  selection: VariantSelection;
}) {
  return (
    <div className="space-y-[18px]">
      {options.map((axis, axisIndex) =>
        // One value is a fact about the product, not a choice to make.
        axis.values.length === 1 ? (
          <p key={axis.name} className="flex gap-2 text-label text-ink">
            {axis.name}
            <span className="text-option text-ink-muted">{axis.values[0]}</span>
          </p>
        ) : (
          <AxisRow key={axis.name} axis={axis} index={axisIndex} selection={selection} />
        ),
      )}
    </div>
  );
}

/**
 * One option. A single row that scrolls sideways on a phone, running off the
 * edge so the next value shows there is more; wrapped where there is width.
 */
function AxisRow({
  axis,
  index,
  selection: { chosen, choose, stateOf },
}: {
  axis: Axis;
  index: number;
  selection: VariantSelection;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const value = chosen[index] ?? null;

  /*
   * Keeps the chosen value on screen, with a neighbour either side. The rail
   * alone is scrolled: `scrollIntoView` would take the page with it.
   */
  const settled = useRef(false);
  useEffect(() => {
    const rail = railRef.current;
    const button = rail?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!rail || !button) return;
    const box = rail.getBoundingClientRect();
    const at = button.getBoundingClientRect();
    rail.scrollTo({
      left: rail.scrollLeft + at.left + at.width / 2 - (box.left + box.width / 2),
      behavior: settled.current ? 'smooth' : 'instant',
    });
    settled.current = true;
  }, [value]);

  return (
    // `min-w-0`: a fieldset is otherwise as wide as its content, and would push
    // the page sideways instead of letting the row scroll.
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-label text-ink">
        {axis.name}
        {value && (
          <span className="ml-1.5 hidden text-option text-ink-muted md:inline">{value}</span>
        )}
      </legend>

      {/* The vertical padding is room for the focus ring, which a scroller clips. */}
      <div
        ref={railRef}
        className="rail -mx-4 flex gap-2 px-4 py-1 [--rail-pad:16px] md:-mx-1 md:flex-wrap md:px-1 md:[--rail-pad:0px]"
      >
        {axis.values.map((option) => {
          const state = stateOf(index, option);
          const active = value === option;

          return (
            <button
              key={option}
              type="button"
              // `missing` means no such combination exists at all; `out`
              // means it exists and has no stock. Only the first is
              // unclickable — the second is worth landing on to read.
              disabled={state === 'missing'}
              aria-pressed={active}
              onClick={() => choose(index, option)}
              className={cn(
                'relative h-11 rounded-[10px] border-[1.5px] px-4 text-option whitespace-nowrap transition-colors',
                // Drawn 44px tall, tapped at the site's 48.
                "before:absolute before:inset-x-0 before:-inset-y-[3.5px] before:content-['']",
                active
                  ? 'border-buy bg-success-bg text-success-fg'
                  : 'border-hairline-strong bg-surface text-ink hover:border-ink-faint',
                state === 'out' && 'line-through',
                state === 'out' && !active && 'text-ink-muted',
                state === 'missing' && 'cursor-not-allowed opacity-40',
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
