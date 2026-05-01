import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, User2, Tag, Clock, CheckCircle2 } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge, Avatar, Spinner, ErrorMessage } from '../components/ui';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [projectRole, setProjectRole] = useState(null);

  useEffect(() => {
    client.get(`/tasks/${id}`)
      .then(({ data }) => {
        setTask(data.task);
        // Check role
        return client.get(`/projects/${data.task.project_id}`);
      })
      .then(({ data }) => {
        const me = data.members.find(m => m.id === user?.id);
        setProjectRole(me?.role);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const canUpdateStatus = task?.assigned_to === user?.id || projectRole === 'admin';

  const handleStatusChange = async (status) => {
    setError('');
    setUpdating(true);
    try {
      const { data } = await client.put(`/tasks/${id}`, { status });
      setTask(data.task);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="h-full flex items-center justify-center"><Spinner className="w-8 h-8" /></div>;
  if (!task) return <div className="p-6 text-gray-500">Task not found</div>;

  const isOverdue = task.due_date && task.status !== 'done' && isPast(parseISO(task.due_date));

  const statuses = [
    { value: 'todo', label: 'To Do', icon: Clock },
    { value: 'inprogress', label: 'In Progress', icon: Tag },
    { value: 'done', label: 'Done', icon: CheckCircle2 },
  ];

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-white mb-4 transition-colors"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <div className="card p-6">
        {/* Header */}
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-mono text-gray-600 bg-surface px-2 py-0.5 rounded border border-surface-border">
              {task.project_name}
            </span>
            {isOverdue && (
              <span className="text-xs font-mono text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                OVERDUE
              </span>
            )}
          </div>
          <h1 className="text-xl font-display font-bold text-white mb-3">{task.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>
        </div>

        {task.description && (
          <div className="mb-5 p-4 bg-surface rounded-lg border border-surface-border">
            <p className="text-sm text-gray-300 leading-relaxed">{task.description}</p>
          </div>
        )}

        {/* Meta */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-xs text-gray-600 font-mono mb-1.5">ASSIGNED TO</p>
            {task.assigned_to_name ? (
              <div className="flex items-center gap-2">
                <Avatar name={task.assigned_to_name} />
                <div>
                  <p className="text-sm font-medium text-white">{task.assigned_to_name}</p>
                  <p className="text-xs text-gray-500">{task.assigned_to_email}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-600 italic">Unassigned</p>
            )}
          </div>

          <div>
            <p className="text-xs text-gray-600 font-mono mb-1.5">DUE DATE</p>
            {task.due_date ? (
              <p className={`text-sm font-mono flex items-center gap-1.5 ${isOverdue ? 'text-red-400' : 'text-gray-300'}`}>
                <Calendar size={13} />
                {format(parseISO(task.due_date), 'MMMM d, yyyy')}
              </p>
            ) : (
              <p className="text-sm text-gray-600 italic">No due date</p>
            )}
          </div>

          <div>
            <p className="text-xs text-gray-600 font-mono mb-1.5">CREATED BY</p>
            <p className="text-sm text-gray-300">{task.created_by_name}</p>
          </div>

          <div>
            <p className="text-xs text-gray-600 font-mono mb-1.5">LAST UPDATED</p>
            <p className="text-sm text-gray-400 font-mono text-xs">
              {format(new Date(task.updated_at), 'MMM d, yyyy HH:mm')}
            </p>
          </div>
        </div>

        {/* Status update */}
        {canUpdateStatus && (
          <div>
            <div className="h-px bg-surface-border mb-4" />
            <p className="text-xs text-gray-600 font-mono mb-3">UPDATE STATUS</p>
            <ErrorMessage message={error} onDismiss={() => setError('')} />
            <div className="flex flex-wrap gap-2 mt-2">
              {statuses.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => handleStatusChange(value)}
                  disabled={updating || task.status === value}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-display font-medium border transition-all ${
                    task.status === value
                      ? 'bg-brand/15 border-brand/30 text-brand-light cursor-default'
                      : 'bg-surface hover:bg-surface-hover border-surface-border text-gray-400 hover:text-white'
                  } disabled:opacity-50`}
                >
                  {updating && task.status !== value ? <Spinner className="w-3.5 h-3.5" /> : <Icon size={14} />}
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!canUpdateStatus && (
          <div className="mt-4 p-3 bg-surface rounded-lg border border-surface-border">
            <p className="text-xs text-gray-600">
              Only assigned members and admins can update this task's status.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
