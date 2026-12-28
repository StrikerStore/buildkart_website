'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

/** Back to where they came from, or to `href` for somebody who opened a link. */
export function BackLink({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();

  /*
   * A browser that cannot say whether there is a page to go back to falls back
   * to the length of its history, which is 1 in a tab opened on this page.
   */
  function goBack(event: React.MouseEvent) {
    const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation;
    if (!(nav?.canGoBack ?? window.history.length > 1)) return;
    event.preventDefault();
    router.back();
  }

  return (
    <Link href={href} onClick={goBack} aria-label={label} className={className}>
      <ArrowLeft className="size-[22px]" aria-hidden />
    </Link>
  );
}
