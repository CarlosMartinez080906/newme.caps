import { useEffect, useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../api/client';
import { useReveal } from '../hooks/useReveal';
import ProductCard from '../components/ProductCard';

const SILUETAS = ['Trucker', 'Snapback', 'Dad Hat'];

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [silueta, setSilueta] = useState('');
  const [color, setColor] = useState('');

  useEffect(() => {
    api.get('/products').then((r) => setProducts(r.data));
  }, []);

  useReveal([products.length]);

  const colors = useMemo(() => {
    const s = new Set();
    products.forEach((p) => p.variantes?.forEach((v) => s.add(v.color)));
    return Array.from(s);
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (search && !`${p.nombre} ${p.descripcion}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (silueta && !p.variantes?.some((v) => v.tipo_silueta === silueta)) return false;
      if (color && !p.variantes?.some((v) => v.color === color)) return false;
      return true;
    });
  }, [products, search, silueta, color]);

  const clearFilters = () => { setSearch(''); setSilueta(''); setColor(''); };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="catalog-page">
      <h1 className="font-display text-5xl sm:text-6xl uppercase">Catálogo</h1>
      <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>{filtered.length} caps disponibles</p>

      {/* Filters */}
      <div className="mt-8 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex items-center gap-2 border px-3 py-2 rounded-sm flex-1 max-w-md" style={{ borderColor: 'var(--border-color)' }}>
          <Search size={16} style={{ color: 'var(--text-secondary)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar caps..."
            className="bg-transparent outline-none flex-1 text-sm"
            data-testid="catalog-search"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {SILUETAS.map((s) => (
            <button
              key={s}
              onClick={() => setSilueta(silueta === s ? '' : s)}
              className="text-xs uppercase tracking-widest font-bold px-3 py-2 border rounded-sm transition-colors"
              style={{
                borderColor: silueta === s ? 'var(--primary)' : 'var(--border-color)',
                background: silueta === s ? 'var(--primary)' : 'transparent',
                color: silueta === s ? '#000' : 'var(--text-primary)',
              }}
              data-testid={`filter-silueta-${s}`}
            >
              {s}
            </button>
          ))}
        </div>

        <select
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="text-xs uppercase tracking-widest font-bold bg-transparent border rounded-sm px-3 py-2"
          style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
          data-testid="filter-color"
        >
          <option value="">Todos los colores</option>
          {colors.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {(search || silueta || color) && (
          <button onClick={clearFilters} className="text-xs uppercase tracking-widest font-bold flex items-center gap-1 hover:opacity-70" data-testid="clear-filters">
            <X size={12} /> Limpiar
          </button>
        )}
      </div>

      {/* Grid */}
      <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {filtered.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20">
          <p className="font-display text-2xl uppercase">Sin resultados</p>
          <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>Ajusta los filtros e intenta de nuevo.</p>
        </div>
      )}
    </div>
  );
}
