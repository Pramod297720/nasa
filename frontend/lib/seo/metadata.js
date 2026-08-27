// SEO metadata utilities
export const DEFAULT_METADATA = {
  title: 'Nasa E-Commerse - Your Trusted Ecommerce Store',
  description: 'Shop the best products at Nasa E-Commerse',
  keywords: 'ecommerce, shopping, nepal, online store',
};

export function generatePageMetadata(title, description) {
  return {
    title: title ? `${title} | Nasa E-Commerse` : DEFAULT_METADATA.title,
    description: description || DEFAULT_METADATA.description,
    keywords: DEFAULT_METADATA.keywords,
    openGraph: {
      title: title ? `${title} | Nasa E-Commerse` : DEFAULT_METADATA.title,
      description: description || DEFAULT_METADATA.description,
      type: 'website',
    },
  };
}
