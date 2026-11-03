import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LocaleProvider } from '../src/i18n/LocaleProvider';
import { LOCALE_COOKIE } from '../src/i18n/translate';
import '../src/styles.css';
import { AdminWorkspaceLayout } from '../src/components/AppShell';

export const metadata: Metadata = {
  title: 'SolarAgent Pro',
  description: 'Solar energy operations and marketplace platform.',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = (await cookies()).get(LOCALE_COOKIE)?.value === 'bn' ? 'bn' : 'en';
  return (
    <html lang={locale}>
      <body><LocaleProvider initialLocale={locale}><AdminWorkspaceLayout>{children}</AdminWorkspaceLayout></LocaleProvider></body>
    </html>
  );
}

