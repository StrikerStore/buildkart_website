import type { StorefrontCategoryDto, StorefrontNavCategoryDto } from '@StrikerStore/contract';

export type SideEntry = {
  category: StorefrontCategoryDto;
  href: string;
  current: boolean;
  /** The closing "All products" row, for products filed in no sub-category. */
  all: boolean;
};

export type CategorySide = {
  entries: SideEntry[];
  /** The sub-category to open instead of this page. */
  redirectSlug: string | null;
};

/**
 * What the list beside a category's products shows, and whether the page should
 * open on a sub-category instead.
 *
 * Main categories open on their first sub-category with something in it. The
 * list is that category's sub-categories, or the main categories when it has
 * none. A product filed straight under the main category would then be on no
 * page at all, so while there is one the list ends with "All products".
 */
export function categorySide(
  tree: readonly StorefrontNavCategoryDto[],
  slug: string,
  showAll: boolean,
): CategorySide {
  const parent = tree.find(
    (root) => root.slug === slug || root.children.some((child) => child.slug === slug),
  );

  if (!parent || parent.children.length === 0) {
    return { entries: tree.map((root) => entry(root, root.slug === slug)), redirectSlug: null };
  }

  const onParent = parent.slug === slug;
  const first = parent.children.find((child) => child.productCount > 0);
  if (onParent && !showAll && first) return { entries: [], redirectSlug: first.slug };

  const entries = parent.children.map((child) => entry(child, child.slug === slug));
  if (parent.productCount > 0) {
    entries.push({
      category: parent,
      href: `/category/${parent.slug}?all=1`,
      current: onParent,
      all: true,
    });
  }
  return { entries, redirectSlug: null };
}

function entry(category: StorefrontCategoryDto, current: boolean): SideEntry {
  return { category, href: `/category/${category.slug}`, current, all: false };
}
