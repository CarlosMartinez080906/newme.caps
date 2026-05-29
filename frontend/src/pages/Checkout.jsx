import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, ArrowLeft, Check, CreditCard } from 'lucide-react';
import { api, fmtPrice } from '../api/client';
import { useAppStore, useCartTotals } from '../store/useStore';

export default function Checkout() {
  const navigate = useNavigate();
  const { cart, currency, country, clearCart, user } = useAppStore();
  const { subtotal } = useCartTotals();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState(null);
  const [form, setForm] = useState({
    nombre_cliente: user?.name || '',
    correo: user?.email || '',
    telefono: '',
    direccion: '',
    pais: country,
    codigo_postal: '',
  });

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center" data-testid="empty-checkout">
        <h1 className="font-display text-4xl uppercase">Tu carrito está vacío</h1>
        <button onClick={() => navigate('/catalogo')} className="btn-primary mt-6">Explorar caps</button>
      </div>
    );
  }

  const setF = (k, v) => setForm({ ...form, [k]: v });

  const goStep2 = async () => {
    if (!form.nombre_cliente || !form.correo || !form.direccion || !form.codigo_postal) {
      toast.error('Completa los campos requeridos');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/shipping/quote', {
        pais: form.pais,
        codigo_postal: form.codigo_postal,
        moneda: currency,
        subtotal,
      });
      setQuote(data);
      setStep(2);
    } catch (e) {
      toast.error('Error al cotizar envío');
    } finally {
      setLoading(false);
    }
  };

  const placeOrder = async () => {
    setLoading(true);
    try {
      const items = cart.map((c) => ({
        variante_id: c.variante_id,
        producto_id: c.producto_id,
        nombre: c.nombre,
        sku: c.sku,
        color: c.color,
        tipo_silueta: c.tipo_silueta,
        imagen_url: c.imagen_url,
        cantidad: c.cantidad,
        precio_unitario: c.precio_unitario,
      }));
      const { data } = await api.post('/checkout', {
        ...form,
        moneda: currency,
        items,
      });
      // MOCKED: simulate payment approval & redirect to tracking
      await api.post(`/checkout/${data.reference_number}/simulate-payment`);
      clearCart();
      toast.success(`¡Pago aprobado! Ref: ${data.reference_number}`);
      navigate(`/rastreo?ref=${data.reference_number}&email=${form.correo}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Error al procesar pago');
    } finally {
      setLoading(false);
    }
  };

  const total = subtotal + (quote?.costo_envio || 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="checkout-page">
      <h1 className="font-display text-4xl sm:text-5xl uppercase">Checkout</h1>

      {/* Steps indicator */}
      <div className="flex items-center gap-3 mt-6 text-xs uppercase tracking-widest font-bold">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center border rounded-full" style={{
              borderColor: step >= s ? 'var(--primary)' : 'var(--border-color)',
              background: step >= s ? 'var(--primary)' : 'transparent',
              color: step >= s ? '#000' : 'var(--text-secondary)',
            }}>{step > s ? <Check size={14}/> : s}</div>
            {s < 3 && <div className="w-10 h-px" style={{ background: 'var(--border-color)' }} />}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-10 mt-10">
        <div className="lg:col-span-2">
          {step === 1 && (
            <div className="space-y-4" data-testid="step-shipping">
              <h2 className="font-display text-2xl uppercase mb-2">Datos de envío</h2>
              <Field label="Nombre completo" value={form.nombre_cliente} onChange={(v) => setF('nombre_cliente', v)} testid="checkout-name" />
              <Field label="Correo electrónico" type="email" value={form.correo} onChange={(v) => setF('correo', v)} testid="checkout-email" />
              <Field label="Teléfono" value={form.telefono} onChange={(v) => setF('telefono', v)} testid="checkout-phone" />
              <Field label="Dirección" value={form.direccion} onChange={(v) => setF('direccion', v)} testid="checkout-address" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest font-bold">País</label>
                  <select value={form.pais} onChange={(e) => setF('pais', e.target.value)} className="w-full mt-1 bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="checkout-country">
                    <option value="Mexico">🇲🇽 México</option>
                    <option value="USA">🇺🇸 USA</option>
                  </select>
                </div>
                <Field label={form.pais === 'USA' ? 'Zip Code' : 'Código Postal'} value={form.codigo_postal} onChange={(v) => setF('codigo_postal', v)} testid="checkout-zip" />
              </div>
              <button onClick={goStep2} disabled={loading} className="btn-primary mt-4" data-testid="step1-continue">
                {loading ? 'Cotizando...' : 'Continuar'} <ArrowRight size={16} />
              </button>
            </div>
          )}

          {step === 2 && quote && (
            <div data-testid="step-summary">
              <h2 className="font-display text-2xl uppercase mb-4">Resumen y envío</h2>
              <div className="p-5 border" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
                <h4 className="text-xs uppercase tracking-widest font-bold mb-2">Logística</h4>
                <p className="text-lg font-bold" data-testid="quote-carrier">{quote.paqueteria}</p>
                <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Entrega estimada: {quote.eta_dias}</p>
                <p className="text-xs uppercase tracking-widest mt-1" style={{ color: 'var(--text-secondary)' }}>{quote.tipo_logistica === 'mercado_envios' ? 'Mercado Envíos (nacional)' : 'Envío internacional MX → USA'}</p>
              </div>
              <div className="mt-4 p-5 border" style={{ borderColor: 'var(--border-color)' }}>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{form.nombre_cliente}</strong><br />
                  {form.direccion} · CP {form.codigo_postal}<br />
                  {form.pais === 'Mexico' ? '🇲🇽 México' : '🇺🇸 USA'} · {form.telefono}<br />
                  {form.correo}
                </p>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(1)} className="btn-outline" data-testid="step2-back"><ArrowLeft size={14}/> Volver</button>
                <button onClick={() => setStep(3)} className="btn-primary" data-testid="step2-continue">Continuar al pago <ArrowRight size={16}/></button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div data-testid="step-payment">
              <h2 className="font-display text-2xl uppercase mb-4">Pago</h2>
              <div className="p-6 border text-center" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
                <CreditCard size={48} className="mx-auto mb-3" style={{ color: 'var(--primary)' }}/>
                <h3 className="font-display text-xl uppercase">Mercado Pago</h3>
                <p className="text-xs uppercase tracking-widest mt-2" style={{ color: 'var(--text-secondary)' }}>
                  Tarjetas · Oxxo · Transferencia · USD/MXN
                </p>
                <p className="mt-4 text-[11px] uppercase tracking-widest p-2 border" style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}>
                  MOCKED · Demo: el pago se aprobará automáticamente
                </p>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(2)} className="btn-outline" data-testid="step3-back"><ArrowLeft size={14}/> Volver</button>
                <button onClick={placeOrder} disabled={loading} className="btn-primary" data-testid="pay-now-btn">
                  {loading ? 'Procesando...' : `Pagar ${fmtPrice(total, currency)}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order summary */}
        <aside className="p-5 border h-fit lg:sticky lg:top-24" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
          <h3 className="font-display text-xl uppercase mb-4">Tu orden</h3>
          <ul className="space-y-3">
            {cart.map((c) => (
              <li key={c.variante_id} className="flex gap-3 text-sm">
                <img src={c.imagen_url} alt="" className="w-14 h-14 object-cover rounded-sm" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold uppercase text-xs truncate">{c.nombre}</p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{c.color} · x{c.cantidad}</p>
                </div>
                <span className="text-xs font-bold">{fmtPrice(c.precio_unitario * c.cantidad, currency)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t mt-4 pt-4 space-y-2 text-sm" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex justify-between"><span style={{ color: 'var(--text-secondary)' }}>Subtotal</span><span data-testid="summary-subtotal">{fmtPrice(subtotal, currency)}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-secondary)' }}>Envío</span><span data-testid="summary-shipping">{quote ? fmtPrice(quote.costo_envio, currency) : '—'}</span></div>
            <div className="flex justify-between font-display text-lg uppercase pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}><span>Total</span><span data-testid="summary-total">{fmtPrice(total, currency)}</span></div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', testid }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest font-bold">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full mt-1 bg-transparent border rounded-sm p-3 text-sm outline-none focus:border-[var(--primary)]" style={{ borderColor: 'var(--border-color)' }} data-testid={testid} />
    </div>
  );
}
