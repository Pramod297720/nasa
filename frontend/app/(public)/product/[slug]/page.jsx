import ProductPageClient from './ProductPageClient';
import productService from "@/lib/services/productService";

export async function generateMetadata({ params }) {
  // In Next.js 15, params is a promise that must be awaited
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  
  try {
    const response = await productService.getProductBySlug(slug);
    const product = response?.data || response;
    
    if (!product) {
      return {
        title: "Product Not Found | Nasa E-Commerse"
      };
    }
    
    return {
      title: `${product.name} | Nasa E-Commerse`,
      description: product.description?.substring(0, 160) || "Buy quality products at Nasa E-Commerse.",
      openGraph: {
        images: [product.thumbnailImage?.url || "/assets/default.png"],
      }
    };
  } catch (error) {
    return {
      title: "Product | Nasa E-Commerse"
    };
  }
}

export default function ProductPage(props) {
  return <ProductPageClient {...props} />;
}
