import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ShoppingBag, Check, Info, X } from 'lucide-react';
import { toast } from 'sonner';
import { api, fmtPrice, priceFor } from '../api/client';
import { useAppStore } from '../store/useStore';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { currency, addToCart, openCart } = useAppStore();
  const [product, setProduct] = useState(null);
  const [variant, setVariant] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const zoomRef = useRef(null);

  useEffect(() => {
    api.get(`/products/${slug}`).then((r) => {
      setProduct(r.data);
      setVariant(r.data.variantes?.[0]);
    }).catch(() => navigate('/catalogo'));
  }, [slug, navigate]);

  const handleZoom = (e) => {
    const el = zoomRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty('--zx', `${x}%`);
    el.style.setProperty('--zy', `${y}%`);
  };

  if (!product || !variant) return <div className="max-w-7xl mx-auto px-6 py-20 text-center" data-testid="loading">Cargando...</div>;

  const price = priceFor(product, currency);

  const handleAdd = () => {
    if (variant.stock < 1) { toast.error('Sin stock'); return; }
    addToCart({
      variante_id: variant.id,
      producto_id: product.id,
      nombre: product.nombre,
      sku: variant.sku,
      color: variant.color,
      tipo_silueta: variant.tipo_silueta,
      imagen_url: variant.imagen_url,
      cantidad: 1,
      precio_unitario: price,
    });
    toast.success('Añadido al carrito');
    openCart();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="product-detail-page">
      <div className="grid lg:grid-cols-2 gap-10">
        {/* Gallery */}
        <div>
          <div
            ref={zoomRef}
            className="zoom-wrap aspect-[4/5]"
            style={{ background: 'var(--surface)' }}
            onMouseMove={handleZoom}
            onClick={(e) => e.currentTarget.classList.toggle('zoomed')}
            data-testid="product-image-zoom"
          >
            <img src={variant.imagen_url} alt={product.nombre} className="w-full h-full object-cover" />
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3">
            {product.variantes.map((v) => (
              <button
                key={v.id}
                onClick={() => setVariant(v)}
                className={`aspect-square overflow-hidden border-2 transition-all ${variant.id === v.id ? 'opacity-100' : 'opacity-50 hover:opacity-80'}`}
                style={{ borderColor: variant.id === v.id ? 'var(--primary)' : 'transparent' }}
                data-testid={`variant-thumb-${v.sku}`}
              >
                <img src={v.imagen_url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div>
          <span className="text-xs uppercase tracking-[0.3em] font-bold" style={{ color: 'var(--primary)' }}>Newme Caps</span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase mt-2" data-testid="product-name">{product.nombre}</h1>
          <p className="text-2xl font-bold mt-4" data-testid="product-price">{fmtPrice(price, currency)}</p>
          <p className="text-sm leading-relaxed mt-6" style={{ color: 'var(--text-secondary)' }}>{product.descripcion}</p>

          {/* Silueta */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs uppercase tracking-widest font-bold">Silueta: <span style={{ color: 'var(--primary)' }}>{variant.tipo_silueta}</span></h3>
              <button onClick={() => setShowGuide(true)} className="flex items-center gap-1 text-xs uppercase tracking-widest font-bold hover:opacity-70" data-testid="silhouette-guide-btn">
                <Info size={12} /> Guía
              </button>
            </div>
            <div className="flex gap-2">
              {[...new Set(product.variantes.map((v) => v.tipo_silueta))].map((s) => (
                <span key={s} className="text-xs uppercase tracking-widest font-bold px-3 py-2 border rounded-sm" style={{ borderColor: 'var(--border-color)' }}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Color */}
          <div className="mt-6">
            <h3 className="text-xs uppercase tracking-widest font-bold mb-3">Color: <span style={{ color: 'var(--primary)' }}>{variant.color}</span></h3>
            <div className="flex gap-2 flex-wrap">
              {product.variantes.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setVariant(v)}
                  className="text-xs uppercase tracking-widest font-bold px-3 py-2 border rounded-sm transition-colors"
                  style={{
                    borderColor: variant.id === v.id ? 'var(--primary)' : 'var(--border-color)',
                    background: variant.id === v.id ? 'var(--primary)' : 'transparent',
                    color: variant.id === v.id ? '#000' : 'var(--text-primary)',
                  }}
                  data-testid={`variant-color-${v.sku}`}
                >
                  {v.color}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs uppercase tracking-widest mt-6" style={{ color: variant.stock > 0 ? 'var(--primary)' : 'var(--danger)' }}>
            {variant.stock > 0 ? `${variant.stock} en stock` : 'Agotado'}
          </p>

          <button onClick={handleAdd} disabled={variant.stock < 1} className="btn-primary w-full mt-6" data-testid="add-to-cart-btn">
            <ShoppingBag size={16} /> Añadir al carrito
          </button>

          <ul className="mt-8 space-y-2 text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
            <li className="flex gap-2"><Check size={14} style={{ color: 'var(--primary)' }} /> Envíos MX & USA</li>
            <li className="flex gap-2"><Check size={14} style={{ color: 'var(--primary)' }} /> Devoluciones 14 días</li>
            <li className="flex gap-2"><Check size={14} style={{ color: 'var(--primary)' }} /> Drop limitado</li>
          </ul>
        </div>
      </div>

      {/* Silhouette guide modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="silhouette-modal">
          <div className="absolute inset-0 bg-black/80" onClick={() => setShowGuide(false)} />
          <div className="relative max-w-2xl w-full p-8 border" style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}>
            <button onClick={() => setShowGuide(false)} className="absolute top-4 right-4" data-testid="close-silhouette-modal"><X size={20} /></button>
            <h2 className="font-display text-3xl uppercase">Guía de Siluetas</h2>
            <div className="mt-6 space-y-4 text-sm">
              <div className="p-4 border" style={{ borderColor: 'var(--border-color)' }}>
                <h4 className="font-display uppercase text-lg" style={{ color: 'var(--primary)' }}>Trucker</h4>
                <p style={{ color: 'var(--text-secondary)' }}>Estructurada al frente con malla técnica trasera. Perfecta para climas cálidos y looks deportivos.</p>
              </div>
              <div className="p-4 border" style={{ borderColor: 'var(--border-color)' }}>
                <h4 className="font-display uppercase text-lg" style={{ color: 'var(--primary)' }}>Snapback</h4>
                <p style={{ color: 'var(--text-secondary)' }}>Ala plana y ajuste posterior por cierre snap. Silueta icónica del hip-hop y la cultura street.</p>
              </div>
              <div className="p-4 border" style={{ borderColor: 'var(--border-color)' }}>
                <h4 className="font-display uppercase text-lg" style={{ color: 'var(--primary)' }}>Dad Hat</h4>
                <p style={{ color: 'var(--text-secondary)' }}>Bajo perfil, ala curva, look relajado. La favorita para uso diario.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
