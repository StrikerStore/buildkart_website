import Link from 'next/link';
import { ChevronDown, Menu } from 'lucide-react';
import type { StorefrontCategoryDto } from '@StrikerStore/contract';
import { categoryNav } from '@/lib/api/server';
import { imageUrl, IMAGE } from '@/lib/media';
import type { Locale } from '@/lib/i18n';
import { NavEntry } from './nav-panel';
import { NavRow } from './nav-row';

const ENTRY =
  'flex h-11 items-center gap-1.5 rounded-box px-3 text-cta2 font-medium whitespace-nowrap text-ink hover:bg-surface-muted';
/* Hidden but laid out, so it can fade; opened by hover or by keyboard focus. */
const PANEL =
  'invisible absolute top-full z-50 rounded-card border border-hairline bg-surface opacity-0 shadow-raised transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 group-data-[closed]:hidden';

/**
 * The computer's menu row, filled from the categories: everything under "All
 * Categories", then each main category with its sub-categories.
 *
 * Used until the owner builds a `header` menu in the admin; see `MainNav`.
 */
export async function CategoryNav({ locale }: { locale: Locale }) {
  // Swallowed, like the search box's copy: a menu is not worth the page.
  const tree = await categoryNav().catch(() => []);
  if (tree.length === 0) return null;

  const hi = locale === 'hi';
  const nameOf = (category: StorefrontCategoryDto) => (hi && category.nameHi) || category.nameEn;
  const pictures = await Promise.all(tree.map((root) => imageUrl(root.imageKey, IMAGE.thumb)));

  return (
    <nav
      aria-label={hi ? 'मुख्य मेन्यू' : 'Main'}
      className="relative hidden border-t border-hairline md:flex"
    >
      <NavEntry as="div" className="group shrink-0">
        <button type="button" aria-haspopup="true" className={ENTRY}>
          <Menu className="size-4" aria-hidden />
          {hi ? 'सभी श्रेणियाँ' : 'All Categories'}
        </button>
        <div className={`${PANEL} left-0 max-h-[70vh] w-full max-w-[920px] overflow-y-auto p-5`}>
          <ul className="grid grid-cols-3 gap-x-6 gap-y-5 lg:grid-cols-4">
            {tree.map((root, index) => (
              <li key={root.slug}>
                <Link
                  href={`/category/${root.slug}`}
                  className="flex items-center gap-2.5 rounded-box text-heading6 text-ink hover:text-buy"
                >
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-tint text-brand-text">
                    {pictures[index] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pictures[index]}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      nameOf(root).charAt(0)
                    )}
                  </span>
                  {nameOf(root)}
                </Link>
                {root.children.length > 0 && (
                  <ul className="mt-1 pl-[50px]">
                    {root.children.map((child) => (
                      <li key={child.slug}>
                        <Link
                          href={`/category/${child.slug}`}
                          className="block py-1 text-body3 text-ink-muted hover:text-ink"
                        >
                          {nameOf(child)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </div>
      </NavEntry>

      <NavRow>
        {tree.map((root) => (
          <NavEntry key={root.slug} className="group relative">
            <Link href={`/category/${root.slug}`} className={ENTRY}>
              {nameOf(root)}
              {root.children.length > 0 && (
                <ChevronDown
                  className="size-4 text-ink-muted transition-transform group-hover:rotate-180"
                  aria-hidden
                />
              )}
            </Link>
            {root.children.length > 0 && (
              <ul
                className={`${PANEL} left-0 w-60 py-1 group-data-[end]:right-0 group-data-[end]:left-auto`}
              >
                {root.children.map((child) => (
                  <li key={child.slug}>
                    <Link
                      href={`/category/${child.slug}`}
                      className="block px-3 py-2 text-body2 text-ink-muted hover:bg-surface-muted hover:text-ink"
                    >
                      {nameOf(child)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </NavEntry>
        ))}
      </NavRow>
    </nav>
  );
}
