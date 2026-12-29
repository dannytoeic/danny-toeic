import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://danny-toeic.vercel.app/', changeFrequency: 'weekly', priority: 0.7 },
    { url: 'https://danny-toeic.vercel.app/courses', changeFrequency: 'weekly', priority: 1.0 },
  ];
}
