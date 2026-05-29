import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Zap, Globe, Truck } from 'lucide-react';
import { api } from '../api/client';
import { useReveal } from '../hooks/useReveal';
import ProductCard from '../components/ProductCard';

const HERO_IMG = "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/c7b29d2b3a0f6654375ead71c7358d79394115d8bb4d6bb8f95c2ea74d37241c.png";
const TEXTURE = "https://static.prod-images.emergentagent.com/jobs/a6520e78-1ebe-461d-9c39-c46b041cc8df/images/a39b6f3b64fd95e7d01bc80c9bd2e10b1d6e97a9e3b8ccec3a579fe8328d84fc.png";
const LIFESTYLE = "https://images.pexels.com/photos/18097719/pexels-photo-18097719.jpeg";

export default function Home() {
  const [bestSellers, setBestSellers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);

  useEffect(() => {
    api.get('/products?best_seller=true').then((r) => setBestSellers(r.data));
    api.get('/products').then((r) => setAllProducts(r.data));
  }, []);

  useReveal([bestSellers.length, allProducts.length]);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative overflow-hidden hero-noise" style={{ background: '#000' }}>
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="w-full h-full object-cover opacity-60" />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(11,11,11,0.3) 0%, rgba(11,11,11,0.85) 80%, var(--bg) 100%)' }} />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
          <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] font-bold px-3 py-1.5 border rounded-sm reveal" style={{ borderColor: '#39FF14', color: '#39FF14' }}>
            <Zap size={12} /> Drop · Midnight Hype
          </span>
          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl uppercase leading-[0.9] mt-6 max-w-3xl reveal" style={{ color: '#fff' }}>
            Para los que <span style={{ color: '#39FF14' }}>nunca</span> bajan la cabeza.
          </h1>
          <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed reveal" style={{ color: '#d4d4d8' }}>
            Caps streetwear premium. Desde México para todo USA. Ediciones limitadas, materiales obsesivamente seleccionados.
          </p>
          <div className="flex flex-wrap gap-3 mt-8 reveal">
            <Link to="/catalogo" className="btn-primary" data-testid="hero-cta-shop">Comprar ahora <ArrowRight size={16} /></Link>
            <Link to="/rastreo" className="btn-outline" style={{ color: '#fff', borderColor: '#fff' }} data-testid="hero-cta-track">Rastrear pedido</Link>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="marquee">
        <div className="marquee-track font-display text-xl uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-3">FREE SHIPPING <span style={{ color: 'var(--primary)' }}>·</span> MX & USA <span style={{ color: 'var(--primary)' }}>·</span> NEW DROP EVERY FRIDAY <span style={{ color: 'var(--primary)' }}>·</span></span>
          ))}
        </div>
      </div>

      {/* Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-end justify-between mb-10 reveal">
          <div>
            <span className="text-xs uppercase tracking-[0.3em] font-bold" style={{ color: 'var(--primary)' }}>Top tier</span>
            <h2 className="font-display text-4xl sm:text-5xl uppercase mt-2">Más vendidos</h2>
          </div>
          <Link to="/catalogo" className="hidden sm:flex items-center gap-2 text-xs uppercase tracking-widest font-bold hover:opacity-70">Ver todo <ArrowRight size={14} /></Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {bestSellers.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* Touch carousel */}
      <section className="py-12 border-t border-b" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <h3 className="font-display text-2xl sm:text-3xl uppercase">Drop completo</h3>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Desliza →</p>
        </div>
        <div className="snap-x-mandatory overflow-x-auto flex gap-4 px-4 sm:px-6 lg:px-8 pb-2" data-testid="touch-carousel">
          {allProducts.map((p) => (
            <Link
              key={p.id}
              to={`/producto/${p.slug}`}
              className="snap-item shrink-0 w-64 sm:w-72"
              style={{ background: 'var(--bg)' }}
            >
              <div className="product-img-wrap aspect-[4/5]">
                <img src={p.variantes?.[0]?.imagen_url} alt={p.nombre} className="w-full h-full object-cover" />
              </div>
              <div className="p-4">
                <h4 className="font-display text-base uppercase">{p.nombre}</h4>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{p.variantes?.[0]?.tipo_silueta}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Value props */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { Icon: Globe, t: 'Envíos MX & USA', d: 'Mercado Envíos para México · DHL/FedEx/UPS internacional desde MXN/USD.' },
          { Icon: Truck, t: 'Tracking en vivo', d: 'Consulta el estado real de tu paquete con timeline animada.' },
          { Icon: Zap, t: 'Drops limitados', d: 'Cada drop es producción limitada. Una vez agotado, no vuelve.' },
        ].map(({ Icon, t, d }, i) => (
          <div key={i} className="p-6 border reveal" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
            <Icon size={28} style={{ color: 'var(--primary)' }} />
            <h4 className="font-display text-xl uppercase mt-4">{t}</h4>
            <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
