import { X } from 'lucide-react';

export function StatusBadge({ status }) {
  const labels = { todo: 'To Do', inprogress: 'In Progress', done: 'Done' };
  const cls = {
    todo: 'badge-todo',
    inprogress: 'badge-inprogress',
    done: 'badge-done',
  }[status] || 'badge-todo';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-medium border ${cls}`}>
      {labels[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cls = {
    low: 'badge-low',
    medium: 'badge-medium',
    high: 'badge-high',
  }[priority] || 'badge-medium';

  const dots = { low: '●', medium: '●●', high: '●●●' };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-medium border ${cls}`}>
      <span className="opacity-70">{dots[priority]}</span>
      {priority}
    </span>
  );
}

export function RoleBadge({ role }) {
  return role === 'admin' ? (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-brand/10 text-brand-light border border-brand/20">
      Admin
    </span>
  ) : (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-gray-700/50 text-gray-400 border border-gray-600/30">
      Member
    </span>
  );
}

export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        className={`relative card ${sizes[size]} w-full p-6 animate-slide-up shadow-2xl shadow-black/50`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-display font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-surface-hover text-gray-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Avatar({ name, size = 'sm' }) {
  const initials = name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '?';
  const colors = ['bg-brand/20 text-brand-light', 'bg-purple-500/20 text-purple-400',
    'bg-green-500/20 text-green-400', 'bg-amber-500/20 text-amber-400',
    'bg-pink-500/20 text-pink-400'];
  const color = colors[(name?.charCodeAt(0) || 0) % colors.length];
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';

  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center font-display font-bold border border-white/10 flex-shrink-0`}>
      {initials}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-surface-hover border border-surface-border flex items-center justify-center mb-4">
        <Icon size={24} className="text-gray-500" />
      </div>
      <h3 className="text-base font-display font-semibold text-gray-300 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 mb-4 max-w-xs">{description}</p>
      {action}
    </div>
  );
}

export function Spinner({ className = '' }) {
  return (
    <div className={`animate-spin rounded-full border-2 border-surface-border border-t-brand ${className}`} />
  );
}

export function ErrorMessage({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm animate-fade-in">
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="text-red-400/60 hover:text-red-400">
          <X size={14} />
        </button>
      )}
    </div>
  );
}
