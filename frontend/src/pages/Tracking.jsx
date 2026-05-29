import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Package, Truck, Home, CheckCircle2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { api, fmtPrice } from '../api/client';

const STEP_ICONS = [Package, Truck, Home, CheckCircle2];

export default function Tracking() {
  const [params] = useSearchParams();
  const [reference, setReference] = useState(params.get('ref') || '');
  const [email, setEmail] = useState(params.get('email') || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (e) => {
    e?.preventDefault();
    if (!reference || !email) { toast.error('Completa ambos campos'); return; }
    setLoading(true);
    try {
      const { data } = await api.get(`/rastreo/${reference}`, { params: { email } });
      setData(data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'No se encontró la orden');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.get('ref') && params.get('email')) {
      lookup();
    }
    // eslint-disable-next-line
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="tracking-page">
      <h1 className="font-display text-5xl sm:text-6xl uppercase">Rastreo</h1>
      <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>Consulta el estado de tu pedido en tiempo real.</p>

      <form onSubmit={lookup} className="mt-8 grid sm:grid-cols-[1fr_1fr_auto] gap-3">
        <input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="Número de referencia (NMC-XXXXXXXX)" className="bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="tracking-ref-input"/>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo electrónico" type="email" className="bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="tracking-email-input"/>
        <button disabled={loading} className="btn-primary" data-testid="tracking-submit-btn"><Search size={16}/>{loading ? 'Buscando...' : 'Rastrear'}</button>
      </form>

      {data && (
        <div className="mt-10 space-y-8" data-testid="tracking-result">
          <div className="p-6 border" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
            <div className="flex justify-between items-start gap-4 flex-wrap">
              <div>
                <span className="text-xs uppercase tracking-widest font-bold" style={{ color: 'var(--primary)' }}>Estado actual</span>
                <h2 className="font-display text-3xl uppercase mt-1" data-testid="tracking-status">{data.estado_envio}</h2>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{data.paqueteria}</p>
                <p className="text-sm font-bold mt-1" data-testid="tracking-number">{data.tracking_number}</p>
                {data.url_guia_envio && <a href={data.url_guia_envio} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 mt-1 hover:opacity-70" style={{ color: 'var(--primary)' }}>Ver guía <ExternalLink size={10}/></a>}
              </div>
            </div>
          </div>

          {/* Stepper */}
          <div className="p-6 sm:p-10 border" style={{ borderColor: 'var(--border-color)' }}>
            <div className="relative">
              {/* Background line */}
              <div className="absolute left-0 right-0 top-5 h-0.5 stepper-line" />
              {/* Active line */}
              {data.stepper_index >= 0 && (
                <div className="absolute left-0 top-5 h-0.5 stepper-line-active" style={{ width: `${(data.stepper_index / (data.stepper_total - 1)) * 100}%` }} />
              )}
              <div className="relative grid grid-cols-4 gap-2">
                {data.stepper_labels.map((label, i) => {
                  const Icon = STEP_ICONS[i] || Package;
                  const status = i < data.stepper_index ? 'done' : i === data.stepper_index ? 'active' : '';
                  return (
                    <div key={i} className="flex flex-col items-center text-center">
                      <div className={`stepper-dot ${status} w-10 h-10 rounded-full flex items-center justify-center z-10`} data-testid={`step-${i}`}>
                        <Icon size={16} style={{ color: status ? '#000' : 'var(--text-secondary)' }} />
                      </div>
                      <p className="text-[10px] sm:text-xs uppercase tracking-widest font-bold mt-3" style={{ color: status === 'active' ? 'var(--primary)' : status === 'done' ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="p-6 border" style={{ borderColor: 'var(--border-color)' }}>
            <h3 className="font-display text-xl uppercase mb-4">Artículos</h3>
            <ul className="space-y-3">
              {data.items?.map((it, i) => (
                <li key={i} className="flex gap-3 items-center">
                  <img src={it.imagen_url} alt="" className="w-12 h-12 object-cover rounded-sm" />
                  <div className="flex-1">
                    <p className="font-bold uppercase text-sm">{it.nombre}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{it.color} · {it.tipo_silueta} · x{it.cantidad}</p>
                  </div>
                  <span className="text-sm font-bold">{fmtPrice(it.precio_unitario * it.cantidad, data.moneda)}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-between font-display uppercase pt-4 mt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
              <span>Total</span><span>{fmtPrice(data.total, data.moneda)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
