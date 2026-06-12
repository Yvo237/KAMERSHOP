import { useState } from "react";
import type { Product } from "../../data/types";
import { ProductIcon } from "../../utils/productIcon";

interface Props {
  product: Pick<Product, "image" | "images" | "name">;
  className?: string;
  iconClassName?: string;
}

/**
 * Affiche la 1ère image uploadée si disponible, sinon l'icône lucide.
 * Gère aussi un fallback si l'image se charge mal.
 */
export default function ProductImage({ product, className, iconClassName }: Props) {
  const [errored, setErrored] = useState(false);
  const url = product.images && product.images.length > 0 ? product.images[0] : null;

  if (url && !errored) {
    return (
      <img
        src={url}
        alt={product.name}
        loading="lazy"
        onError={() => setErrored(true)}
        className={"w-full h-full object-cover " + (className || "")}
      />
    );
  }

  return (
    <ProductIcon
      name={product.image}
      className={iconClassName || "w-20 h-20 text-emerald-600 dark:text-emerald-400"}
    />
  );
}
