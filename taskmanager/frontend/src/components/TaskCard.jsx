import { Calendar, User2, ChevronRight } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { StatusBadge, PriorityBadge, Avatar } from './ui';

export default function TaskCard({ task, onClick, compact = false }) {
  const navigate = useNavigate();
  const isOverdue = task.due_date && task.status !== 'done' && isPast(parseISO(task.due_date));

  const handleClick = () => {
    if (onClick) onClick(task);
  };

  return (
    <div
      onClick={handleClick}
      className={`card p-4 hover:border-brand/30 hover:bg-surface-hover transition-all duration-200 cursor-pointer group ${
        isOverdue ? 'border-red-500/20 bg-red-500/5' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-display font-semibold text-gray-100 text-sm truncate group-hover:text-white transition-colors">
            {task.title}
          </h4>
          {!compact && task.description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {task.project_name && (
              <span className="text-xs text-gray-500 font-mono bg-surface-hover px-2 py-0.5 rounded border border-surface-border">
                {task.project_name}
              </span>
            )}
          </div>
        </div>

        <ChevronRight size={14} className="text-gray-600 group-hover:text-brand transition-colors flex-shrink-0 mt-1" />
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-surface-border/50">
        <div className="flex items-center gap-2">
          {task.assigned_to_name ? (
            <>
              <Avatar name={task.assigned_to_name} size="sm" />
              <span className="text-xs text-gray-500">{task.assigned_to_name}</span>
            </>
          ) : (
            <span className="text-xs text-gray-600 italic">Unassigned</span>
          )}
        </div>

        {task.due_date && (
          <div className={`flex items-center gap-1 text-xs font-mono ${isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
            <Calendar size={11} />
            {format(parseISO(task.due_date), 'MMM d, yyyy')}
            {isOverdue && <span className="text-red-400 font-semibold ml-1">OVERDUE</span>}
          </div>
        )}
      </div>
    </div>
  );
}
