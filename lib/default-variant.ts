/**
 * The variant a product opens on: the cheapest one that can be bought, which is
 * the one its card advertised.
 *
 * Plain, so the server can put that variant's photo first and the picker can
 * preselect it, from one rule.
 */
export function defaultVariant<T extends { inStock: boolean; price: string }>(
  variants: readonly T[],
): T | undefined {
  const sellable = variants.filter((variant) => variant.inStock);
  const pool = sellable.length > 0 ? sellable : variants;
  return pool.reduce<T | undefined>(
    (cheapest, variant) =>
      !cheapest || Number(variant.price) < Number(cheapest.price) ? variant : cheapest,
    undefined,
  );
}
