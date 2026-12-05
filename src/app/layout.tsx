import type { Metadata } from 'next';
import { Playfair_Display, DM_Sans } from 'next/font/google';
import ScrollEffects from '@/components/ScrollEffects';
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

export const metadata: Metadata = {
  title: 'Mandodari Twin Villa | Private Pool Villa in Goyambokka, Tangalle',
  description:
    'Private 2 bedroom pool villa on Kadurupokuna Road, Goyambokka, Tangalle. AC king suites, two kitchens, lush garden, and a 350 m walk to Goyambokka Beach.',
};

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
