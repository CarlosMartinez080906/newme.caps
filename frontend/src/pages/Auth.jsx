import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAppStore } from '../store/useStore';

export default function Auth() {
  const navigate = useNavigate();
  const setAuth = useAppStore((s) => s.setAuth);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { email: form.email, password: form.password, name: form.name };
      const { data } = await api.post(url, payload);
      setAuth(data.token, data.user);
      toast.success(`¡Hola ${data.user.name}!`);
      navigate(data.user.is_admin ? '/admin' : '/');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const social = async (provider) => {
    // MOCKED: en producción se redirige al OAuth de Supabase (Google/Apple/Facebook)
    const email = window.prompt(`[DEMO MOCKED] Ingresa tu email para ${provider}:`);
    if (!email) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/social', { email, name: email.split('@')[0], provider });
      setAuth(data.token, data.user);
      toast.success(`Conectado con ${provider}`);
      navigate(data.user.is_admin ? '/admin' : '/');
    } catch (e) {
      toast.error('Error en login social');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16" data-testid="auth-page">
      <h1 className="font-display text-4xl uppercase">{mode === 'login' ? 'Iniciar Sesión' : 'Crear cuenta'}</h1>
      <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
        {mode === 'login' ? '¿Nuevo aquí? ' : '¿Ya tienes cuenta? '}
        <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="underline font-bold" style={{ color: 'var(--primary)' }} data-testid="toggle-auth-mode">
          {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
        </button>
      </p>

      <form onSubmit={submit} className="mt-8 space-y-3">
        {mode === 'register' && (
          <input placeholder="Nombre" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required className="w-full bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="auth-name"/>
        )}
        <input type="email" placeholder="Correo" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} required className="w-full bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="auth-email"/>
        <input type="password" placeholder="Contraseña" value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} required className="w-full bg-transparent border rounded-sm p-3 text-sm" style={{ borderColor: 'var(--border-color)' }} data-testid="auth-password"/>
        <button disabled={loading} className="btn-primary w-full" data-testid="auth-submit">{loading ? '...' : (mode === 'login' ? 'Entrar' : 'Crear cuenta')}</button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
        <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} /> o <div className="flex-1 h-px" style={{ background: 'var(--border-color)' }} />
      </div>

      <div className="space-y-2">
        {['google', 'apple', 'facebook'].map((p) => (
          <button key={p} onClick={() => social(p)} className="btn-outline w-full" data-testid={`social-${p}`}>
            Continuar con {p[0].toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <p className="text-[10px] uppercase tracking-widest text-center mt-6" style={{ color: 'var(--text-secondary)' }}>
        Admin demo: admin@newmecaps.com / admin123
      </p>
    </div>
  );
}
