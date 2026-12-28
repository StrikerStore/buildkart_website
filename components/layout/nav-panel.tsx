'use client';

import { useState } from 'react';

/**
 * A menu entry whose panel opens on hover and on keyboard focus, in CSS.
 *
 * This only closes it again once something in it is chosen: the page changes
 * without a reload, so the pointer would still be holding the panel open over
 * the page it just asked for. Escape does the same.
 */
export function NavEntry({
  as: Tag = 'li',
  className,
  children,
}: {
  as?: 'li' | 'div';
  className?: string;
  children: React.ReactNode;
}) {
  const [closed, setClosed] = useState(false);
  const close = () => {
    setClosed(true);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };

  return (
    <Tag
      data-closed={closed || undefined}
      className={className}
      onClick={(event: React.MouseEvent) => {
        if ((event.target as Element).closest('a')) close();
      }}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === 'Escape') close();
      }}
      onMouseLeave={() => setClosed(false)}
      onFocus={() => setClosed(false)}
    >
      {children}
    </Tag>
  );
}
