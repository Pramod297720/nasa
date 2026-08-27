// Structured data schemas for SEO
export function generateProductSchema(product) {
  return {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image,
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'NPR',
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
}

export function generateWebsiteSchema() {
  return {
    '@context': 'https://schema.org/',
    '@type': 'WebSite',
    name: 'Nasa E-Commerse',
    url: process.env.NEXT_PUBLIC_SITE_URL,
  };
}
