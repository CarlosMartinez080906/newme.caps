import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useStore';
import { fmtPrice, priceFor } from '../api/client';

export default function ProductCard({ product, index = 0 }) {
  const { currency } = useAppStore();
  const variant = product.variantes?.[0];
  const price = priceFor(product, currency);

  return (
    <Link
      to={`/producto/${product.slug}`}
      className="product-card block group reveal"
      style={{ background: 'var(--surface)', animationDelay: `${(index % 4) * 80}ms` }}
      data-testid={`product-card-${product.slug}`}
    >
      <div className="product-img-wrap aspect-[4/5]">
        {variant && (
          <>
            <img src={variant.imagen_url} alt={product.nombre} className="product-img w-full h-full object-cover" loading="lazy" />
            {variant.imagen_url_hover && (
              <img src={variant.imagen_url_hover} alt="" className="product-img-hover w-full h-full object-cover" loading="lazy" />
            )}
          </>
        )}
        {product.is_best_seller && (
          <span className="absolute top-3 left-3 text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-sm" style={{ background: 'var(--primary)', color: '#000' }}>
            Best Seller
          </span>
        )}
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="font-display text-base sm:text-lg uppercase leading-tight">{product.nombre}</h3>
        <div className="flex items-center justify-between mt-3">
          <span className="text-sm font-bold" data-testid={`price-${product.slug}`}>{fmtPrice(price, currency)}</span>
          <span className="text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
            {product.variantes?.length || 0} variantes
          </span>
        </div>
      </div>
    </Link>
  );
}
