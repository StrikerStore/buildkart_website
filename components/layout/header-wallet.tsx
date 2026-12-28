import { myWallet, storeSettings } from '@/lib/api/server';
import { currentCustomer } from '@/lib/session';
import type { Locale } from '@/lib/i18n';
import { WalletMenu } from './wallet-menu';

/** The wallet pill and its panel, or nothing while the wallet is switched off. */
export async function HeaderWallet({
  locale,
  variant,
  className,
}: {
  locale: Locale;
  variant: 'header' | 'bar';
  className?: string;
}) {
  const [settings, customer] = await Promise.all([storeSettings(), currentCustomer()]);
  if (!settings.wallet.enabled) return null;

  // Only asked for when there is somebody to ask about.
  const wallet = customer ? await myWallet() : null;
  return (
    <WalletMenu
      locale={locale}
      rules={settings.wallet}
      variant={variant}
      className={className}
      summary={
        wallet
          ? {
              balance: wallet.balance,
              pendingCashback: wallet.pendingCashback,
              expiringSoon: wallet.expiringSoon,
            }
          : null
      }
    />
  );
}
