import type { MetadataRoute } from 'next';
import { SITE_NAME } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Private Pool Villa in Tangalle`,
    short_name: SITE_NAME,
    description:
      'Private 2-bedroom pool villa in Goyambokka, Tangalle, Sri Lanka — 350m walk to Goyambokka Beach with free breakfast, 2 kitchens, and live direct booking.',
    start_url: '/',
    display: 'standalone',
    background_color: '#101e2b',
    theme_color: '#101e2b',
    icons: [
      {
        src: '/images/logo.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
