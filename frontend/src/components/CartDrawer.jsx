import { X, Plus, Minus, Trash2, Truck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppStore, useCartTotals } from '../store/useStore';
import { fmtPrice } from '../api/client';

export default function CartDrawer() {
  const { cart, cartOpen, closeCart, addToCart, decrement, removeFromCart, currency } = useAppStore();
  const { subtotal, threshold, progress, remaining } = useCartTotals();
  const navigate = useNavigate();

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50" data-testid="cart-drawer">
      <div className="absolute inset-0 bg-black/70 drawer-overlay" onClick={closeCart} />
      <aside
        className="absolute right-0 top-0 h-full w-full sm:w-[420px] flex flex-col drawer-panel border-l"
        style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}
      >
        <header className="p-5 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-color)' }}>
          <h2 className="font-display text-2xl">TU CARRITO</h2>
          <button onClick={closeCart} className="p-2 hover:opacity-70" aria-label="close-cart" data-testid="close-cart-btn"><X size={20} /></button>
        </header>

        {/* Free shipping progress */}
        <div className="p-5 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold mb-2">
            <Truck size={14} />
            {remaining > 0 ? (
              <span>Te faltan <strong style={{ color: 'var(--primary)' }}>{fmtPrice(remaining, currency)}</strong> para envío gratis</span>
            ) : (
              <span style={{ color: 'var(--primary)' }}>¡Envío gratis desbloqueado!</span>
            )}
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--border-color)' }}>
            <div className="h-full transition-all duration-700" style={{ width: `${progress}%`, background: 'var(--primary)' }} />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="p-10 text-center" data-testid="empty-cart">
              <p className="text-sm uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Tu carrito está vacío</p>
              <Link to="/catalogo" onClick={closeCart} className="btn-outline mt-6 inline-flex">Explorar caps</Link>
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {cart.map((item) => (
                <li key={item.variante_id} className="p-5 flex gap-4" data-testid={`cart-item-${item.sku}`}>
                  <img src={item.imagen_url} alt={item.nombre} className="w-20 h-20 object-cover rounded-sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display text-sm uppercase truncate">{item.nombre}</h4>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{item.tipo_silueta} · {item.color}</p>
                      </div>
                      <button onClick={() => removeFromCart(item.variante_id)} className="opacity-60 hover:opacity-100" data-testid={`remove-${item.sku}`}><Trash2 size={14} /></button>
                    </div>
                    <div className="flex justify-between items-center mt-3">
                      <div className="inline-flex items-center border rounded-sm" style={{ borderColor: 'var(--border-color)' }}>
                        <button onClick={() => decrement(item.variante_id)} className="px-2 py-1 hover:opacity-70" data-testid={`dec-${item.sku}`}><Minus size={12} /></button>
                        <span className="px-3 text-sm font-bold" data-testid={`qty-${item.sku}`}>{item.cantidad}</span>
                        <button onClick={() => addToCart({ ...item, cantidad: 1 })} className="px-2 py-1 hover:opacity-70" data-testid={`inc-${item.sku}`}><Plus size={12} /></button>
                      </div>
                      <span className="text-sm font-bold">{fmtPrice(item.precio_unitario * item.cantidad, currency)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <footer className="p-5 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex justify-between text-sm uppercase tracking-widest font-bold mb-4">
              <span>Subtotal</span>
              <span data-testid="cart-subtotal">{fmtPrice(subtotal, currency)}</span>
            </div>
            <button onClick={() => { closeCart(); navigate('/checkout'); }} className="btn-primary w-full" data-testid="goto-checkout-btn">
              Ir al Checkout
            </button>
            <p className="text-[11px] mt-3 uppercase tracking-widest text-center" style={{ color: 'var(--text-secondary)' }}>
              Envío calculado en el checkout
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
}
