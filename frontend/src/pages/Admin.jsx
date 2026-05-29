import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, X, Package, DollarSign, Globe, Bell, Printer, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useAppStore } from '../store/useStore';

export default function Admin() {
  const { user } = useAppStore();
  const [tab, setTab] = useState('orders');

  if (!user?.is_admin) return <Navigate to="/auth" replace />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" data-testid="admin-page">
      <h1 className="font-display text-5xl uppercase">Backoffice</h1>
      <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>Bienvenido, {user.name}</p>

      <div className="flex gap-2 mt-8 border-b" style={{ borderColor: 'var(--border-color)' }}>
        {[
          { k: 'orders', l: 'Pedidos' },
          { k: 'products', l: 'Productos' },
          { k: 'notifications', l: 'Notificaciones' },
        ].map(t => (
          <button key={t.k} onClick={() => setTab(t.k)} className="px-4 py-3 text-xs uppercase tracking-widest font-bold border-b-2 -mb-px transition-colors" style={{
            borderColor: tab === t.k ? 'var(--primary)' : 'transparent',
            color: tab === t.k ? 'var(--primary)' : 'var(--text-primary)',
          }} data-testid={`admin-tab-${t.k}`}>{t.l}</button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'orders' && <OrdersTab />}
        {tab === 'products' && <ProductsTab />}
        {tab === 'notifications' && <NotifsTab />}
      </div>
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = () => {
    api.get('/admin/orders').then((r) => setOrders(r.data));
    api.get('/admin/stats').then((r) => setStats(r.data));
  };
  useEffect(() => { load(); }, []);

  const statusColor = (s) => s === 'pagado' ? 'var(--primary)' : s === 'pendiente' ? '#fbbf24' : 'var(--text-secondary)';

  return (
    <div data-testid="orders-tab">
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          <StatCard icon={Package} label="Ventas" value={stats.paid_orders + '/' + stats.total_orders} />
          <StatCard icon={Globe} label="México" value={stats.mexico_orders} />
          <StatCard icon={Globe} label="USA" value={stats.usa_orders} accent />
          <StatCard icon={DollarSign} label="Revenue" value={`$${Number(stats.revenue_mxn).toLocaleString()} MXN · $${Number(stats.revenue_usd).toLocaleString()} USD`} small />
        </div>
      )}
      <div className="overflow-x-auto border" style={{ borderColor: 'var(--border-color)' }}>
        <table className="w-full text-sm" data-testid="orders-table">
          <thead>
            <tr className="text-left text-xs uppercase tracking-widest font-bold border-b" style={{ borderColor: 'var(--border-color)' }}>
              <th className="p-3">Ref</th><th className="p-3">Cliente</th><th className="p-3">País</th><th className="p-3">Total</th><th className="p-3">Estado</th><th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b hover:bg-[var(--surface-hover)] cursor-pointer" style={{ borderColor: 'var(--border-color)' }} onClick={() => setSelected(o)} data-testid={`order-row-${o.reference_number}`}>
                <td className="p-3 font-bold">{o.reference_number}</td>
                <td className="p-3">{o.nombre_cliente}<br/><span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{o.correo}</span></td>
                <td className="p-3">{o.pais === 'Mexico' ? '🇲🇽 MX' : '🇺🇸 US'}</td>
                <td className="p-3 font-bold">${Number(o.total).toLocaleString()} {o.moneda}</td>
                <td className="p-3"><span className="text-xs uppercase tracking-widest font-bold px-2 py-1 rounded-sm" style={{ background: statusColor(o.estado_pago) + '22', color: statusColor(o.estado_pago) }}>{o.estado_pago}</span></td>
                <td className="p-3 text-right"><ExternalLink size={14}/></td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={6} className="p-8 text-center" style={{ color: 'var(--text-secondary)' }}>Sin pedidos aún</td></tr>}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="order-detail-modal">
          <div className="absolute inset-0 bg-black/80" onClick={() => setSelected(null)} />
          <div className="relative max-w-2xl w-full max-h-[90vh] overflow-auto p-6 border" style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}>
            <button onClick={() => setSelected(null)} className="absolute top-4 right-4" data-testid="close-order-modal"><X size={20}/></button>
            <h2 className="font-display text-2xl uppercase">{selected.reference_number}</h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{new Date(selected.fecha_orden).toLocaleString()}</p>
            <div className="grid grid-cols-2 gap-4 mt-6 text-sm">
              <Info l="Cliente" v={selected.nombre_cliente}/>
              <Info l="Correo" v={selected.correo}/>
              <Info l="Teléfono" v={selected.telefono}/>
              <Info l="País" v={selected.pais}/>
              <Info l="Dirección" v={selected.direccion}/>
              <Info l="CP" v={selected.codigo_postal}/>
              <Info l="Paquetería" v={selected.paqueteria}/>
              <Info l="Tracking" v={selected.tracking_number}/>
              <Info l="Logística" v={selected.tipo_logistica}/>
              <Info l="Estado pago" v={selected.estado_pago}/>
            </div>
            <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
              <h3 className="text-xs uppercase tracking-widest font-bold mb-2">Items</h3>
              {selected.items?.map((it, i) => (
                <div key={i} className="flex gap-3 items-center py-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
                  <img src={it.imagen_url} className="w-12 h-12 object-cover rounded-sm" alt=""/>
                  <div className="flex-1 text-sm">
                    <p className="font-bold uppercase text-xs">{it.nombre}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{it.color} · x{it.cantidad}</p>
                  </div>
                  <span className="text-sm font-bold">${(it.precio_unitario * it.cantidad).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-display uppercase pt-4 mt-2"><span>Total</span><span>${selected.total} {selected.moneda}</span></div>
            <a href={selected.url_guia_envio} target="_blank" rel="noreferrer" className="btn-primary w-full mt-6" data-testid="print-guide-btn"><Printer size={16}/> Imprimir guía ({selected.tipo_logistica === 'mercado_envios' ? 'Mercado Libre' : selected.paqueteria})</a>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ l, v }) {
  return <div><p className="text-[10px] uppercase tracking-widest font-bold" style={{ color: 'var(--text-secondary)' }}>{l}</p><p className="font-bold text-sm">{v || '—'}</p></div>;
}

function StatCard({ icon: Icon, label, value, accent, small }) {
  return (
    <div className="p-4 border" style={{ borderColor: 'var(--border-color)', background: accent ? 'var(--primary)' : 'var(--surface)', color: accent ? '#000' : 'var(--text-primary)' }}>
      <Icon size={18} />
      <p className="text-[10px] uppercase tracking-widest font-bold mt-2">{label}</p>
      <p className={`font-display uppercase mt-1 ${small ? 'text-sm' : 'text-2xl'}`}>{value}</p>
    </div>
  );
}

function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = () => api.get('/products').then((r) => setProducts(r.data));
  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!window.confirm('¿Eliminar producto?')) return;
    await api.delete(`/admin/products/${id}`);
    toast.success('Eliminado');
    load();
  };

  return (
    <div data-testid="products-tab">
      <div className="flex justify-between mb-6">
        <h2 className="font-display text-2xl uppercase">Productos</h2>
        <button onClick={() => setCreating(true)} className="btn-primary" data-testid="new-product-btn"><Plus size={16}/> Nuevo</button>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <div key={p.id} className="p-4 border" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
            <img src={p.variantes?.[0]?.imagen_url} alt="" className="aspect-square object-cover w-full rounded-sm" />
            <h3 className="font-display uppercase text-lg mt-3">{p.nombre}</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>${p.precio_base_mxn} MXN · ${p.precio_base_usd} USD</p>
            <p className="text-xs mt-1">Stock total: {p.variantes?.reduce((s, v) => s + v.stock, 0)}</p>
            <div className="flex gap-2 mt-3">
              <button onClick={() => setEditing(p)} className="btn-outline flex-1" data-testid={`edit-${p.slug}`}><Edit2 size={12}/> Editar</button>
              <button onClick={() => del(p.id)} className="btn-outline" data-testid={`delete-${p.slug}`}><Trash2 size={12}/></button>
            </div>
          </div>
        ))}
      </div>

      {(editing || creating) && <ProductForm product={editing} onClose={() => { setEditing(null); setCreating(false); load(); }} />}
    </div>
  );
}

function ProductForm({ product, onClose }) {
  const isNew = !product;
  const [form, setForm] = useState(product || {
    nombre: '', descripcion: '', slug: '', precio_base_mxn: 0, precio_base_usd: 0, is_best_seller: false, variantes: [],
  });
  const [loading, setLoading] = useState(false);

  const save = async () => {
    setLoading(true);
    try {
      if (isNew) {
        await api.post('/admin/products', form);
        toast.success('Creado');
      } else {
        await api.put(`/admin/products/${product.id}`, form);
        toast.success('Actualizado');
      }
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Error');
    } finally { setLoading(false); }
  };

  const updateVariant = (i, k, v) => {
    const variantes = [...form.variantes];
    variantes[i] = { ...variantes[i], [k]: v };
    setForm({ ...form, variantes });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" data-testid="product-form-modal">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div className="relative max-w-2xl w-full max-h-[90vh] overflow-auto p-6 border" style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}>
        <button onClick={onClose} className="absolute top-4 right-4" data-testid="close-product-form"><X size={20}/></button>
        <h2 className="font-display text-2xl uppercase">{isNew ? 'Nuevo producto' : 'Editar producto'}</h2>
        <div className="space-y-3 mt-6">
          <Input label="Nombre" v={form.nombre} on={(v) => setForm({...form, nombre: v})} testid="pf-name"/>
          <Input label="Slug" v={form.slug} on={(v) => setForm({...form, slug: v})} disabled={!isNew} testid="pf-slug"/>
          <Input label="Descripción" v={form.descripcion} on={(v) => setForm({...form, descripcion: v})} testid="pf-desc"/>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Precio MXN" type="number" v={form.precio_base_mxn} on={(v) => setForm({...form, precio_base_mxn: parseFloat(v) || 0})} testid="pf-mxn"/>
            <Input label="Precio USD" type="number" v={form.precio_base_usd} on={(v) => setForm({...form, precio_base_usd: parseFloat(v) || 0})} testid="pf-usd"/>
          </div>
          <label className="flex items-center gap-2 text-xs uppercase tracking-widest font-bold">
            <input type="checkbox" checked={form.is_best_seller} onChange={(e) => setForm({...form, is_best_seller: e.target.checked})} data-testid="pf-bestseller"/>
            Best seller
          </label>

          <div className="border-t pt-4" style={{ borderColor: 'var(--border-color)' }}>
            <h3 className="font-display uppercase text-lg mb-3">Variantes</h3>
            {form.variantes.map((v, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 mb-3 p-3 border" style={{ borderColor: 'var(--border-color)' }}>
                <Input label="Color" v={v.color} on={(x) => updateVariant(i, 'color', x)} testid={`pf-v-color-${i}`}/>
                <div>
                  <label className="text-xs uppercase tracking-widest font-bold">Silueta</label>
                  <select value={v.tipo_silueta} onChange={(e) => updateVariant(i, 'tipo_silueta', e.target.value)} className="w-full bg-transparent border rounded-sm p-2 text-sm mt-1" style={{ borderColor: 'var(--border-color)' }}>
                    <option>Trucker</option><option>Snapback</option><option>Dad Hat</option>
                  </select>
                </div>
                <Input label="SKU" v={v.sku} on={(x) => updateVariant(i, 'sku', x)} testid={`pf-v-sku-${i}`}/>
                <Input label="Stock" type="number" v={v.stock} on={(x) => updateVariant(i, 'stock', parseInt(x) || 0)} testid={`pf-v-stock-${i}`}/>
                <Input label="Imagen URL" v={v.imagen_url} on={(x) => updateVariant(i, 'imagen_url', x)} testid={`pf-v-img-${i}`}/>
                <Input label="Imagen hover URL" v={v.imagen_url_hover || ''} on={(x) => updateVariant(i, 'imagen_url_hover', x)} testid={`pf-v-imghover-${i}`}/>
              </div>
            ))}
            <button onClick={() => setForm({...form, variantes: [...form.variantes, { color: '', tipo_silueta: 'Trucker', sku: `SKU-${Date.now()}`, stock: 0, imagen_url: '', imagen_url_hover: '' }]})} className="btn-outline" data-testid="add-variant-btn"><Plus size={12}/> Variante</button>
            <p className="text-[10px] mt-2 uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Tip: en producción la subida de imágenes se procesa a .webp y se sube a Supabase Storage (MOCKED).</p>
          </div>
        </div>
        <button onClick={save} disabled={loading} className="btn-primary w-full mt-6" data-testid="save-product-btn">{loading ? 'Guardando...' : 'Guardar'}</button>
      </div>
    </div>
  );
}

function Input({ label, v, on, type = 'text', disabled, testid }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest font-bold">{label}</label>
      <input type={type} value={v} onChange={(e) => on(e.target.value)} disabled={disabled} className="w-full bg-transparent border rounded-sm p-2 text-sm mt-1 disabled:opacity-50" style={{ borderColor: 'var(--border-color)' }} data-testid={testid}/>
    </div>
  );
}

function NotifsTab() {
  const [notifs, setNotifs] = useState([]);
  useEffect(() => { api.get('/admin/notifications').then((r) => setNotifs(r.data)); }, []);
  return (
    <div data-testid="notifs-tab">
      <p className="text-xs uppercase tracking-widest mb-4 p-3 border" style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}>
        MOCKED · Notificaciones simuladas (en prod: email HTML + WhatsApp/Twilio)
      </p>
      <ul className="space-y-2">
        {notifs.map((n) => (
          <li key={n.id} className="p-4 border flex gap-3 items-start" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }}>
            <Bell size={18} style={{ color: 'var(--primary)' }} />
            <div className="flex-1">
              <p className="font-bold text-sm">{n.message}</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{new Date(n.created_at).toLocaleString()} · Ref: {n.reference_number}</p>
            </div>
          </li>
        ))}
        {notifs.length === 0 && <li className="text-center py-8 text-sm" style={{ color: 'var(--text-secondary)' }}>Sin notificaciones</li>}
      </ul>
    </div>
  );
}
