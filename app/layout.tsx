import { createHash } from 'node:crypto';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';
import { whatsappHref } from '@StrikerStore/contract';
import { announcementBar, api, storeSettings } from '@/lib/api/server';
import { CONSENT_COOKIE, parseConsent } from '@/lib/consent';
import { cartCount, currentCart } from '@/lib/cart';
import { currentLocale, htmlLang } from '@/lib/locale';
import { currentLocation, currentOutside, locationSkipped } from '@/lib/location';
import { currentCustomer } from '@/lib/session';
import { siteUrl } from '@/lib/site';
import { BrandTagline } from '@/components/layout/brand-tagline';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { AssistButton } from '@/components/assist/assist-button';
import { CartBar } from '@/components/cart/cart-bar';
import { LocationProvider } from '@/components/location/location-provider';
import { OutsideBar } from '@/components/location/outside-bar';
import { GoogleTag } from '@/components/analytics/google-tag';
import { MetaPixel } from '@/components/analytics/meta-pixel';
import { googleAllowed } from '@/lib/google-tag';
import { AttributionCapture } from '@/components/analytics/attribution-capture';
import { PageViews } from '@/components/analytics/page-views';
import { Presence } from '@/components/analytics/presence';
import { ConsentBanner } from '@/components/analytics/consent-banner';
import { RegistrationEvent } from '@/components/analytics/registration-event';
import './globals.css';

/*
 * Devanagari only.
 *
 * Latin is Inter with Helvetica behind it — see `--font-sans` in globals.css.
 * Neither carries a single Devanagari glyph, so Hindi still needs a face of its
 * own, and Noto Sans Devanagari is the one that was already here.
 *
 * The Latin Noto Sans that used to sit beside it is **gone on purpose**: once
 * `--font-sans` stopped naming it, it was five weights downloaded on every
 * first visit and used by nothing. On the connection this shop's customers
 * actually have, an unused webfont is the most expensive kind of dead code.
 */
/*
 * Inter, the shop's Latin face (SIL Open Font License, `fonts/inter-OFL.txt`).
 *
 * Cut from the full font to Latin, the punctuation a price list uses and ₹, at
 * weights 400–800: 35 kB. Without it each phone drew the shop in whatever its
 * maker ships, and no two looked alike. Self-hosted for the reason below.
 */
const inter = localFont({
  src: './fonts/inter-latin-var.woff2',
  weight: '400 800',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
});

/*
 * Self-hosted, not `next/font/google`. That fetched Google's CSS at build time,
 * and on Railway's builder Google answered with font URLs Turbopack could not
 * parse ("next/font/google queries have exactly one entry") — a build that
 * failed there and passed here. The file is Google's own devanagari subset of
 * the variable font (weights 400–700), and `unicode-range` keeps it to the
 * glyphs that subset was served for.
 */
const notoDevanagari = localFont({
  src: './fonts/noto-sans-devanagari-var.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-noto-devanagari',
  display: 'swap',
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B09',
    },
  ],
});

/**
 * The site's metadata, read from the database.
 *
 * Title, template, description and whether the site may be indexed at all are
 * the owner's, set on the SEO screen in the admin. A hard-coded title here
 * would quietly outrank whatever they typed, and `robotsIndexable` would have
 * nothing to switch — which is the setting a shop needs while it is still
 * entering its catalogue.
 *
 * `metadataBase` is what makes every relative `canonical` and OG image on every
 * page resolve to an absolute URL. Without it Next emits relative canonicals,
 * which some crawlers ignore and others resolve against the wrong origin.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, locale, seo] = await Promise.all([
    storeSettings(),
    currentLocale(),
    api()
      .then((client) => client.content.seoDefaults.query())
      .catch(() => null),
  ]);

  const name = settings.store.nameEn || 'BuildKart';
  const hi = locale === 'hi';

  const homeTitle =
    (hi ? seo?.homeTitleHi : seo?.homeTitleEn) || (hi ? seo?.homeTitleEn : '') || name;

  const description =
    (hi ? seo?.homeDescriptionHi : seo?.homeDescriptionEn) ||
    seo?.homeDescriptionEn ||
    `Cement, sariya, plywood and more — delivered to your site in ${settings.commerce.promiseHours} hours.`;

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: homeTitle,
      // The owner's template, with `%s` standing in for the page's own title.
      template: seo?.titleTemplate?.includes('%s') ? seo.titleTemplate : `%s · ${name}`,
    },
    description,
    applicationName: name,
    /*
     * Static files in `public/`, from BuildKart_Professional_Logo_Pack. The
     * `.ico` answers the bare `/favicon.ico` request every browser makes on its
     * own; the PNG is the crisper choice where it is honoured. The Apple icon
     * sits on white because iOS renders a transparent touch icon on black.
     */
    icons: {
      icon: [
        { url: '/favicon.ico?v=3', sizes: 'any' },
        { url: '/favicon-32.png?v=3', type: 'image/png', sizes: '32x32' },
      ],
      apple: [{ url: '/apple-touch-icon.png?v=3', sizes: '180x180' }],
    },
    formatDetection: { telephone: true },
    // One switch closes the whole site to crawlers while the catalogue is
    // still being entered.
    ...(seo && !seo.robotsIndexable ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: 'website',
      siteName: name,
      title: homeTitle,
      description,
      locale: hi ? 'hi_IN' : 'en_IN',
    },
    twitter: { card: 'summary_large_image', title: homeTitle, description },
    /*
     * Meta's domain verification, from Admin → Settings → Marketing. Optional
     * chaining because an older API does not send `marketing` at all.
     */
    ...(settings.marketing?.domainVerification
      ? { other: { 'facebook-domain-verification': settings.marketing.domainVerification } }
      : {}),
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  /*
   * No `maximumScale`. Locking zoom on a site whose audience is often reading
   * a 12px unit label in daylight on a building site is a genuine
   * accessibility failure, and it buys nothing.
   */
  themeColor: '#2d333a',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, cart, location, outside, skipped, announcements, settings, customer, cookieStore] = await Promise.all([
    currentLocale(),
    currentCart(),
    currentLocation(),
    currentOutside(),
    locationSkipped(),
    announcementBar(),
    // Per-request cached; the header and most pages read it anyway.
    storeSettings(),
    // Already asked for by the header; `cache` makes this free.
    currentCustomer(),
    cookies(),
  ]);
  /*
   * This service's own META_PIXEL_ID wins, so a preview can point at a test
   * pixel; otherwise the one the API reports — set in Admin → Settings →
   * Marketing, or as META_PIXEL_ID on the API service. Optional chaining
   * because an older API does not send `marketing` at all.
   */
  const pixelId = process.env.META_PIXEL_ID?.trim() || settings.marketing?.metaPixelId || null;
  // For the pixel's first paint only; the banner and the pixel re-read the
  // cookie in the browser, and nothing loads from Meta without a yes.
  const consent = parseConsent(cookieStore.get(CONSENT_COOKIE)?.value);
  const marketingGranted = consent?.marketing === true;
  /*
   * The Google tag's two destinations: Google Ads ("AW-…") and GA4 ("G-…").
   * Read per request like the pixel, and unset in local and preview builds,
   * so they send nothing. Each is also the switch for its own destination.
   */
  const googleIds = {
    ads: process.env.GOOGLE_TAG_ID?.trim() || null,
    analytics: process.env.GA4_MEASUREMENT_ID?.trim() || null,
  };
  const googleRunning = { ads: googleIds.ads !== null, analytics: googleIds.analytics !== null };

  return (
    <html lang={htmlLang(locale)} className={`${inter.variable} ${notoDevanagari.variable}`}>
      <body className="min-h-screen antialiased">
        {/*
         * The first thing in the tab order, visible only when focused. A
         * keyboard user should not have to tab through the category strip and
         * every filter to reach the products.
         */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-box focus:bg-ink focus:px-4 focus:py-2 focus:text-cta2 focus:text-ink-inverted"
        >
          {locale === 'hi' ? 'सीधे सामान पर जाएँ' : 'Skip to content'}
        </a>

        {/*
         * Wraps everything so the header's pill, the cart and checkout can all
         * open the same location sheet without a navigation — and so a first
         * visit with no area set is asked once, up front, the way every quick
         * commerce app does it.
         */}
        <LocationProvider locale={locale} hasLocation={location !== null} outside={outside} skipped={skipped}>
          {/* Above the header and outside it: the header is the sticky part,
              and the strip should scroll away once it has been read. */}
          <AnnouncementBar bar={announcements} locale={locale} />

          <SiteHeader locale={locale} />

          {/* Under the header, on every page, for as long as it is true. */}
          {outside && <OutsideBar spot={outside} locale={locale} />}

          <main id="main">{children}</main>

          {/* Closes every page, above the footer rather than inside it: the
              footer is a list of links and this is the shop signing off. */}
          <BrandTagline locale={locale} />
          <SiteFooter locale={locale} />

          {/*
           * After the footer, not inside `<main>`: it also renders the spacer
           * that keeps the fixed capsule off the end of the page, and the
           * tagline and footer follow `<main>`, so padding there would open a
           * gap mid-page while leaving the footer — the real end — uncovered.
           */}
          <CartBar count={cartCount(cart)} locale={locale} signedIn={customer !== null} />

          <AssistButton
            locale={locale}
            supportPhone={settings.store.supportPhone || null}
            whatsapp={whatsappHref(settings.store.whatsappNumber)}
            customer={customer ? { name: customer.name, phone: customer.phone } : null}
          />
        </LocationProvider>

        {/*
         * Read per request, not inlined at build: a `NEXT_PUBLIC_` id would be
         * baked into the standalone bundle and need a rebuild to change. This
         * layout is dynamic anyway (it reads the cart cookie). Unset — local
         * dev, previews — means no pixel at all.
         */}
        {pixelId && (
          <MetaPixel
            pixelId={pixelId}
            /* Hashed here, so the raw id never reaches the page. The API's
               Conversions API events send the same hash. */
            externalId={customer ? createHash('sha256').update(customer.id).digest('hex') : null}
            initialGranted={marketingGranted}
          />
        )}

        {(googleRunning.ads || googleRunning.analytics) && (
          <GoogleTag ids={googleIds} initialAllowed={googleAllowed(consent, googleIds)} />
        )}

        {/* Always: the shop's own analytics need a yes as much as Meta does. */}
        <ConsentBanner locale={locale} google={googleRunning} />

        {/* Meta's CompleteRegistration, the first page after a new sign-up. */}
        <RegistrationEvent />

        {/* Where this visit came from, for the order it may turn into.
            First-party, and only with a yes to analytics. */}
        <AttributionCapture />

        {/* A page view per navigation — to the shop's own sessions and to the
            pixel, each only with its own yes. */}
        <PageViews />

        {/* "Still here" every 30 seconds while the tab is visible, for the
            admin's live count. Same beacon, same yes to analytics. */}
        <Presence />
      </body>
    </html>
  );
}
