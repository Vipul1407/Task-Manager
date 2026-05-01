import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ErrorMessage, Spinner } from '../components/ui';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await client.post('/auth/login', form);
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Left panel - branding */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-surface-card border-r border-surface-border p-12">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand rounded-xl flex items-center justify-center">
            <Zap size={18} className="text-white" fill="currentColor" />
          </div>
          <span className="font-display font-bold text-white text-2xl">TaskFlow</span>
        </div>

        <div>
          <blockquote className="text-3xl font-display font-semibold text-white leading-tight mb-4">
            Collaborate.<br />Track.<br />
            <span className="text-brand">Ship.</span>
          </blockquote>
          <p className="text-gray-500 font-body text-sm leading-relaxed">
            A streamlined team task manager for modern engineering and product teams. Assign, prioritize, and track everything — in one place.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[['Role-based Access', 'Admin & Member roles with proper permissions'],
            ['Real-time Dashboard', 'Visual insights into team progress'],
            ['Priority Tracking', 'Low, medium, and high priority tasks'],
            ['Overdue Alerts', 'Never miss a deadline again']].map(([title, desc]) => (
            <div key={title} className="bg-surface rounded-xl p-4 border border-surface-border">
              <p className="text-xs font-display font-semibold text-brand mb-1">{title}</p>
              <p className="text-xs text-gray-500">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel - form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-6 lg:hidden">
              <div className="w-7 h-7 bg-brand rounded-lg flex items-center justify-center">
                <Zap size={14} className="text-white" fill="currentColor" />
              </div>
              <span className="font-display font-bold text-white text-lg">TaskFlow</span>
            </div>
            <h1 className="text-2xl font-display font-bold text-white mb-1">Welcome back</h1>
            <p className="text-sm text-gray-500">Sign in to your workspace</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <ErrorMessage message={error} onDismiss={() => setError('')} />

            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="email"
                  className="input pl-9"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input pl-9 pr-9"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-2.5 mt-2">
              {loading ? <><Spinner className="w-4 h-4" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          <p className="text-sm text-gray-500 text-center mt-6">
            No account?{' '}
            <Link to="/signup" className="text-brand hover:text-brand-light font-medium transition-colors">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
