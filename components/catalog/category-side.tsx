import { imageUrl, IMAGE } from '@/lib/media';
import type { SideEntry } from '@/lib/category-side';
import type { Locale } from '@/lib/i18n';
import { SideList } from './side-list';

/** The pictures-and-names list beside a category's products. */
export async function CategorySide({ entries, locale }: { entries: SideEntry[]; locale: Locale }) {
  const hi = locale === 'hi';
  const items = await Promise.all(
    entries.map(async ({ category, href, current, all }) => ({
      href,
      current,
      name: all ? (hi ? 'सभी सामान' : 'All products') : (hi && category.nameHi) || category.nameEn,
      src: await imageUrl(category.imageKey, IMAGE.tile),
    })),
  );
  return <SideList items={items} label={hi ? 'श्रेणियाँ' : 'Categories'} />;
}
