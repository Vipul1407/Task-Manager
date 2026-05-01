import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plus, Users, ListChecks, Settings, Trash2,
  UserPlus, UserMinus, ArrowLeft, Filter, Crown
} from 'lucide-react';
import { format } from 'date-fns';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import {
  Modal, StatusBadge, PriorityBadge, RoleBadge,
  Avatar, EmptyState, Spinner, ErrorMessage
} from '../components/ui';

// ── Task Modal ──────────────────────────────────────────────
function TaskModal({ isOpen, onClose, projectId, members, task, onSaved }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    due_date: task?.due_date || '',
    priority: task?.priority || 'medium',
    status: task?.status || 'todo',
    assigned_to: task?.assigned_to || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        due_date: task.due_date || '',
        priority: task.priority || 'medium',
        status: task.status || 'todo',
        assigned_to: task.assigned_to || '',
      });
    }
  }, [task]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, assigned_to: form.assigned_to || null };
      const { data } = isEdit
        ? await client.put(`/tasks/${task.id}`, payload)
        : await client.post(`/projects/${projectId}/tasks`, payload);
      onSaved(data.task, isEdit);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Task' : 'New Task'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <div>
          <label className="label">Title *</label>
          <input className="input" placeholder="Task title" value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input resize-none h-20" placeholder="Optional details..."
            value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Priority</label>
            <select className="input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="todo">To Do</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Due Date</label>
            <input type="date" className="input" value={form.due_date}
              onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
          </div>
          <div>
            <label className="label">Assign To</label>
            <select className="input" value={form.assigned_to}
              onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}>
              <option value="">Unassigned</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <Spinner className="w-4 h-4" /> : <Plus size={15} />}
            {isEdit ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Add Member Modal ──────────────────────────────────────
function AddMemberModal({ isOpen, onClose, projectId, onAdded }) {
  const [form, setForm] = useState({ email: '', role: 'member' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await client.post(`/projects/${projectId}/members`, form);
      onAdded(data.user);
      setForm({ email: '', role: 'member' });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Team Member">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <div>
          <label className="label">Email Address</label>
          <input type="email" className="input" placeholder="teammate@company.com"
            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required autoFocus />
          <p className="text-xs text-gray-600 mt-1">User must have a TaskFlow account</p>
        </div>
        <div>
          <label className="label">Role</label>
          <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <Spinner className="w-4 h-4" /> : <UserPlus size={15} />}
            Add Member
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── Main Component ────────────────────────────────────────
export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('tasks');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [showAddMember, setShowAddMember] = useState(false);

  const isAdmin = members.find(m => m.id === user?.id)?.role === 'admin';

  useEffect(() => {
    Promise.all([
      client.get(`/projects/${id}`),
      client.get(`/projects/${id}/tasks`),
    ]).then(([pd, td]) => {
      setProject(pd.data.project);
      setMembers(pd.data.members);
      setTasks(td.data.tasks);
    }).finally(() => setLoading(false));
  }, [id]);

  const handleTaskSaved = (task, isEdit) => {
    if (isEdit) {
      setTasks(prev => prev.map(t => t.id === task.id ? task : t));
    } else {
      setTasks(prev => [task, ...prev]);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    await client.delete(`/tasks/${taskId}`);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member?')) return;
    await client.delete(`/projects/${id}/members/${memberId}`);
    setMembers(prev => prev.filter(m => m.id !== memberId));
  };

  const handleDeleteProject = async () => {
    if (!confirm(`Delete "${project.name}"? This is irreversible.`)) return;
    await client.delete(`/projects/${id}`);
    navigate('/projects');
  };

  const filteredTasks = tasks.filter(t => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (priorityFilter && t.priority !== priorityFilter) return false;
    return true;
  });

  if (loading) return <div className="h-full flex items-center justify-center"><Spinner className="w-8 h-8" /></div>;
  if (!project) return <div className="p-6 text-gray-500">Project not found</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <button onClick={() => navigate('/projects')}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-white mb-2 transition-colors">
            <ArrowLeft size={14} /> Projects
          </button>
          <h1 className="text-2xl font-display font-bold text-white">{project.name}</h1>
          {project.description && <p className="text-sm text-gray-500 mt-1">{project.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <>
              <button onClick={() => setShowTaskModal(true)} className="btn-primary">
                <Plus size={15} /> Add Task
              </button>
              <button onClick={handleDeleteProject} className="btn-danger p-2">
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-surface-border mb-5">
        {[['tasks', ListChecks, `Tasks (${tasks.length})`], ['members', Users, `Members (${members.length})`]].map(([key, Icon, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-display font-medium border-b-2 transition-colors -mb-px ${
              tab === key
                ? 'border-brand text-brand-light'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Tasks tab */}
      {tab === 'tasks' && (
        <div>
          {/* Filters */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <Filter size={14} className="text-gray-500" />
            <select className="input w-auto text-xs py-1"
              value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="todo">To Do</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <select className="input w-auto text-xs py-1"
              value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            {(statusFilter || priorityFilter) && (
              <button onClick={() => { setStatusFilter(''); setPriorityFilter(''); }}
                className="text-xs text-brand hover:underline">Clear</button>
            )}
          </div>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No tasks found"
              description={tasks.length === 0 ? 'Create the first task for this project.' : 'Try adjusting your filters.'}
              action={isAdmin && tasks.length === 0 && (
                <button onClick={() => setShowTaskModal(true)} className="btn-primary">
                  <Plus size={15} /> Create Task
                </button>
              )}
            />
          ) : (
            <div className="space-y-2">
              {filteredTasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onClick={() => {
                    if (isAdmin) { setEditingTask(task); setShowTaskModal(true); }
                    else navigate(`/tasks/${task.id}`);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Members tab */}
      {tab === 'members' && (
        <div>
          {isAdmin && (
            <div className="flex justify-end mb-4">
              <button onClick={() => setShowAddMember(true)} className="btn-primary">
                <UserPlus size={15} /> Add Member
              </button>
            </div>
          )}
          <div className="space-y-2">
            {members.map(member => (
              <div key={member.id} className="card p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={member.name} size="md" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-display font-medium text-white">{member.name}</p>
                      <RoleBadge role={member.role} />
                      {member.id === user?.id && (
                        <span className="text-xs text-gray-600">(you)</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">{member.email}</p>
                  </div>
                </div>
                {isAdmin && member.id !== user?.id && (
                  <button onClick={() => handleRemoveMember(member.id)} className="btn-danger p-2">
                    <UserMinus size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <TaskModal
        isOpen={showTaskModal}
        onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
        projectId={id}
        members={members}
        task={editingTask}
        onSaved={handleTaskSaved}
      />
      <AddMemberModal
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        projectId={id}
        onAdded={(newMember) => setMembers(prev => [...prev, newMember])}
      />
    </div>
  );
}
