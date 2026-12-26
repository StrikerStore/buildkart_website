'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

type SelectedPhoto = { key: string | null; setKey: (key: string | null) => void };

const SelectedPhotoContext = createContext<SelectedPhoto | null>(null);

/**
 * Carries the chosen variant's photo from the picker to the gallery, which sit
 * in separate columns of the product page.
 */
export function SelectedPhotoProvider({
  initialKey,
  children,
}: {
  /** The photo of the variant the page opens on. */
  initialKey: string | null;
  children: React.ReactNode;
}) {
  const [key, setKey] = useState(initialKey);
  const value = useMemo(() => ({ key, setKey }), [key]);
  return <SelectedPhotoContext value={value}>{children}</SelectedPhotoContext>;
}

/** The chosen variant's photo, or null when it has none of its own. */
export function useSelectedPhoto(): string | null {
  return useContext(SelectedPhotoContext)?.key ?? null;
}

/** Tells the gallery which photo the chosen variant has. */
export function usePublishPhoto(key: string | null): void {
  const setKey = useContext(SelectedPhotoContext)?.setKey;
  useEffect(() => setKey?.(key), [setKey, key]);
}
