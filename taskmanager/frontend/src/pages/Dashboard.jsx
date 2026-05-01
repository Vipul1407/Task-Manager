import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertTriangle, FolderKanban,
  TrendingUp, User2
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import { Spinner, Avatar } from '../components/ui';

const STATUS_COLORS = {
  todo: '#6b7280',
  inprogress: '#4f8ef7',
  done: '#22c55e',
};

const STATUS_LABELS = { todo: 'To Do', inprogress: 'In Progress', done: 'Done' };

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card p-5 hover:border-brand/20 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-display font-medium text-gray-500 uppercase tracking-wider mb-2">{label}</p>
          <p className={`text-3xl font-display font-bold ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-current/5`} style={{ color: 'inherit' }}>
          <Icon size={20} className={color} />
        </div>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-surface-card border border-surface-border rounded-lg px-3 py-2 shadow-xl">
        <p className="text-xs text-gray-400 mb-1">{label || payload[0]?.name}</p>
        <p className="text-sm font-display font-bold text-white">{payload[0]?.value} tasks</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    client.get('/dashboard')
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  const pieData = data
    ? Object.entries(data.tasks_by_status)
        .filter(([, v]) => v > 0)
        .map(([k, v]) => ({ name: STATUS_LABELS[k], value: v, key: k }))
    : [];

  return (
    <div className="p-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-display font-bold text-white">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
          <span className="text-brand">{user?.name?.split(' ')[0]}</span>
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Here's your team's overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={FolderKanban} label="Projects" value={data?.project_count ?? 0} color="text-brand-light" />
        <StatCard icon={TrendingUp} label="Total Tasks" value={data?.total_tasks ?? 0} color="text-purple-400" />
        <StatCard icon={User2} label="Assigned to Me" value={data?.my_tasks ?? 0} color="text-amber-400" />
        <StatCard
          icon={AlertTriangle}
          label="Overdue"
          value={data?.overdue_tasks ?? 0}
          color={data?.overdue_tasks > 0 ? 'text-red-400' : 'text-green-400'}
          sub={data?.overdue_tasks > 0 ? 'Needs attention' : 'All on track'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Status pie chart */}
        <div className="card p-5">
          <h2 className="text-sm font-display font-semibold text-gray-300 mb-4">Tasks by Status</h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map(({ key }) => (
                    <Cell key={key} fill={STATUS_COLORS[key]} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => <span style={{ color: '#9ca3af', fontSize: 12 }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-600 text-sm">
              No tasks yet
            </div>
          )}
        </div>

        {/* Tasks per user bar chart */}
        <div className="card p-5 col-span-1 lg:col-span-2">
          <h2 className="text-sm font-display font-semibold text-gray-300 mb-4">Tasks per Team Member</h2>
          {data?.tasks_per_user?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.tasks_per_user} barSize={20}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(79,142,247,0.05)' }} />
                <Bar dataKey="task_count" name="Tasks" fill="#4f8ef7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-600 text-sm">
              No assignments yet
            </div>
          )}
        </div>
      </div>

      {/* Overdue & recent tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overdue */}
        {data?.overdue_task_list?.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={14} className="text-red-400" />
              <h2 className="text-sm font-display font-semibold text-red-400">Overdue Tasks</h2>
              <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded font-mono">
                {data.overdue_task_list.length}
              </span>
            </div>
            <div className="space-y-2">
              {data.overdue_task_list.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  compact
                  onClick={() => navigate(`/tasks/${task.id}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recent */}
        <div className={data?.overdue_task_list?.length > 0 ? '' : 'lg:col-span-2'}>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={14} className="text-gray-400" />
            <h2 className="text-sm font-display font-semibold text-gray-300">Recent Tasks</h2>
          </div>
          {data?.recent_tasks?.length > 0 ? (
            <div className="space-y-2">
              {data.recent_tasks.slice(0, 5).map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  compact
                  onClick={() => navigate(`/tasks/${task.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center">
              <CheckCircle2 size={24} className="text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No tasks yet. Create a project to get started.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
