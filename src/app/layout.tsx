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
  title: 'Mandodari Twin Villa — Private Pool Sanctuary | Goyambokka, Tangalle',
  description:
    'Mandodari Twin Villa on Kadurupokuna Road, Goyambokka, Tangalle, Sri Lanka. A 1,620 m² private coastal villa with 2 A/C king bedrooms, year-round swimming pool, lush garden, and private beach access.',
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
