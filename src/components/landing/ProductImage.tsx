import { PRODUCT_IMAGES, type ProductImageKey } from "@/config/site";

interface ProductImageProps {
  image: ProductImageKey;
  alt: string;
  className?: string;
  priority?: boolean;
}

/** Serves the WebP file, with the PNG as fallback for browsers without WebP support. */
export function ProductImage({ image, alt, className, priority = false }: ProductImageProps) {
  const { file, w, h } = PRODUCT_IMAGES[image];
  return (
    <picture className="contents">
      <source srcSet={`/images/${file}.webp`} type="image/webp" />
      <img
        src={`/images/${file}.png`}
        alt={alt}
        width={w}
        height={h}
        {...(priority ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
        className={className}
      />
    </picture>
  );
}
