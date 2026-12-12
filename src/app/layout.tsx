import type { Metadata } from 'next';
import { Playfair_Display, DM_Sans } from 'next/font/google';
import ScrollEffects from '@/components/ScrollEffects';
import { getPublicSiteData } from '@/lib/data';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

export async function generateMetadata(): Promise<Metadata> {
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return {
      title: DEFAULT_SITE_SETTINGS.seoTitle,
      description: DEFAULT_SITE_SETTINGS.seoDescription,
    };
  }
  try {
    const { settings } = await getPublicSiteData();
    return {
      title: settings.seoTitle || DEFAULT_SITE_SETTINGS.seoTitle,
      description: settings.seoDescription || DEFAULT_SITE_SETTINGS.seoDescription,
    };
  } catch {
    return {
      title: DEFAULT_SITE_SETTINGS.seoTitle,
      description: DEFAULT_SITE_SETTINGS.seoDescription,
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${dmSans.variable}`}>
      <body>
        <ScrollEffects />
        {children}
      </body>
    </html>
  );
}
