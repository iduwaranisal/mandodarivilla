import type { Metadata, Viewport } from 'next';
import { Playfair_Display, DM_Sans } from 'next/font/google';
import ScrollEffects from '@/components/ScrollEffects';
import { getPublicSiteData } from '@/lib/data';
import { DEFAULT_SITE_SETTINGS } from '@/lib/defaults';
import { SEO_KEYWORDS, SITE_NAME, SITE_URL, toAbsoluteUrl } from '@/lib/seo';
import './globals.css';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#101e2b',
};

export async function generateMetadata(): Promise<Metadata> {
  let title = DEFAULT_SITE_SETTINGS.seoTitle;
  let description = DEFAULT_SITE_SETTINGS.seoDescription;
  let ogImage = `${SITE_URL}/images/booking/b01.jpg`;

  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const { settings, content } = await getPublicSiteData();
      title = settings.seoTitle || DEFAULT_SITE_SETTINGS.seoTitle;
      description = settings.seoDescription || DEFAULT_SITE_SETTINGS.seoDescription;
      ogImage = toAbsoluteUrl(content.hero.backgroundImage);
    } catch {
      // Fallback to defaults
    }
  }

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: SITE_NAME,
    title: {
      default: title,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    keywords: SEO_KEYWORDS,
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: 'travel',
    alternates: {
      canonical: '/',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: SITE_URL,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — 2-Suite Bed & Breakfast with Pool in Goyambokka, Tangalle, Sri Lanka`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    formatDetection: {
      telephone: true,
      address: true,
      email: true,
    },
  };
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
