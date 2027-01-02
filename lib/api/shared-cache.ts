import 'server-only';
import { apiClient } from './client';

/**
 * A one-minute memory for the parts of a page every visitor sees alike: the
 * store settings, the menus, the category tree, the announcement bar.
 *
 * Every page draws them and they change a few times a week, so without this
 * each visit asked the API for the same header and footer again.
 *
 * **Nothing personal may go through here.** `load` is handed a client with no
 * customer token and no address, so a shared answer cannot have been made for
 * one shopper — keep it that way, and never close over `cookies()` or
 * `headers()` inside a load. Prices and stock stay out as well: they are read
 * live through `api()`.
 *
 * Hand-rolled rather than Next's `unstable_cache`, which answers with the old
 * copy after its time is up and refreshes behind it. In a quiet hour, the first
 * visitor after an edit would still be shown the old page however long ago it
 * was made. Here the minute is strict.
 */
const TTL_MS = 60_000;

const entries = new Map<string, { at: number; value: Promise<unknown> }>();

type Client = ReturnType<typeof apiClient>;

/*
 * One client for the process, which `client.ts` warns against — because of
 * tokens, and this one has none. Sharing it is what lets the loads a cold page
 * makes together leave as one batched request.
 *
 * Made on first use: `next build` imports this file where API_URL is not set.
 */
let anonymous: Client | null = null;

/**
 * The remembered answer for `key`, or a fresh one.
 *
 * The promise is stored, so visitors arriving during the first load share it. A
 * failed load is dropped and its error passed on; a caller with a fallback
 * applies it outside, or one blip would be remembered as an empty menu.
 *
 * `key` must come from our own code, never from a request: there is no size
 * limit. The value is shared between requests, so treat it as read-only.
 */
export function sharedRead<T>(key: string, load: (client: Client) => Promise<T>): Promise<T> {
  const hit = entries.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;

  anonymous ??= apiClient(null, null);
  const entry = { at: Date.now(), value: load(anonymous) };
  entries.set(key, entry);
  entry.value.catch(() => {
    if (entries.get(key) === entry) entries.delete(key);
  });
  return entry.value;
}
