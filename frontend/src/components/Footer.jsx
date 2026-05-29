import { Instagram, Twitter, Music2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-24 border-t" style={{ borderColor: 'var(--border-color)', background: 'var(--surface)' }} data-testid="site-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2">
          <h3 className="font-display text-3xl mb-3">NEWME · CAPS</h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Streetwear caps premium. Diseñadas en México · Enviadas a todo USA. Drops limitados, calidad infinita.
          </p>
          <div className="flex gap-3 mt-5">
            <a href="#" className="p-2 border rounded-sm hover:opacity-70" style={{ borderColor: 'var(--border-color)' }} aria-label="instagram"><Instagram size={16} /></a>
            <a href="#" className="p-2 border rounded-sm hover:opacity-70" style={{ borderColor: 'var(--border-color)' }} aria-label="twitter"><Twitter size={16} /></a>
            <a href="#" className="p-2 border rounded-sm hover:opacity-70" style={{ borderColor: 'var(--border-color)' }} aria-label="tiktok"><Music2 size={16} /></a>
          </div>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest font-bold mb-3">Tienda</h4>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            <li><a href="/catalogo">Catálogo</a></li>
            <li><a href="/rastreo">Rastreo</a></li>
            <li><a href="#">Drops</a></li>
          </ul>
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest font-bold mb-3">Soporte</h4>
          <ul className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
            <li><a href="#">FAQ</a></li>
            <li><a href="#">Envíos MX/USA</a></li>
            <li><a href="#">Devoluciones</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t py-6 text-center text-xs uppercase tracking-widest" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
        © 2026 Newme Caps · Hecho en México con destino al mundo
      </div>
    </footer>
  );
}
