import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban, Users, ListChecks, ChevronRight } from 'lucide-react';
import client from '../api/client';
import { Modal, EmptyState, RoleBadge, Spinner, ErrorMessage } from '../components/ui';
import { format } from 'date-fns';

function ProjectCard({ project, onClick }) {
  return (
    <div
      onClick={() => onClick(project)}
      className="card p-5 hover:border-brand/30 hover:bg-surface-hover transition-all cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-display font-semibold text-white group-hover:text-brand transition-colors truncate">
              {project.name}
            </h3>
            <RoleBadge role={project.my_role} />
          </div>
          {project.description && (
            <p className="text-xs text-gray-500 line-clamp-2 mb-3">{project.description}</p>
          )}
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Users size={11} /> {project.member_count} member{project.member_count !== 1 ? 's' : ''}
            </span>
            <span className="flex items-center gap-1">
              <ListChecks size={11} /> {project.task_count} task{project.task_count !== 1 ? 's' : ''}
            </span>
            <span className="font-mono">{format(new Date(project.created_at), 'MMM d, yyyy')}</span>
          </div>
        </div>
        <ChevronRight size={16} className="text-gray-600 group-hover:text-brand transition-colors flex-shrink-0 mt-1" />
      </div>
    </div>
  );
}

function CreateProjectModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await client.post('/projects', form);
      onCreated(data.project);
      setForm({ name: '', description: '' });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Project">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} onDismiss={() => setError('')} />
        <div>
          <label className="label">Project Name *</label>
          <input
            className="input"
            placeholder="e.g. Product Redesign Q3"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            required
            autoFocus
          />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            className="input resize-none h-20"
            placeholder="What's this project about?"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? <Spinner className="w-4 h-4" /> : <Plus size={15} />}
            Create Project
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    client.get('/projects')
      .then(({ data }) => setProjects(data.projects))
      .finally(() => setLoading(false));
  }, []);

  const handleCreated = (project) => {
    setProjects(prev => [{ ...project, member_count: 1, task_count: 0, my_role: 'admin' }, ...prev]);
  };

  if (loading) {
    return <div className="h-full flex items-center justify-center"><Spinner className="w-8 h-8" /></div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create your first project and start managing tasks with your team."
          action={
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus size={15} /> Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {projects.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onClick={() => navigate(`/projects/${project.id}`)}
            />
          ))}
        </div>
      )}

      <CreateProjectModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
