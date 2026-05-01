const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = ['todo', 'inprogress', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

// Helper: get user's role in a project
const getRole = (projectId, userId) => {
  const m = db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
  return m ? m.role : null;
};

// GET /api/projects/:projectId/tasks
router.get('/projects/:projectId/tasks', authenticate, (req, res) => {
  const role = getRole(req.params.projectId, req.user.id);
  if (!role) return res.status(403).json({ error: 'Not a member of this project' });

  const { status, priority, assigned_to } = req.query;
  let query = `
    SELECT t.*,
      u1.name AS assigned_to_name, u1.email AS assigned_to_email,
      u2.name AS created_by_name
    FROM tasks t
    LEFT JOIN users u1 ON u1.id = t.assigned_to
    LEFT JOIN users u2 ON u2.id = t.created_by
    WHERE t.project_id = ?
  `;
  const params = [req.params.projectId];

  if (status) { query += ' AND t.status = ?'; params.push(status); }
  if (priority) { query += ' AND t.priority = ?'; params.push(priority); }
  if (assigned_to) { query += ' AND t.assigned_to = ?'; params.push(assigned_to); }

  query += ' ORDER BY t.created_at DESC';

  const tasks = db.prepare(query).all(...params);
  res.json({ tasks });
});

// POST /api/projects/:projectId/tasks - Create task
router.post('/projects/:projectId/tasks', authenticate, (req, res) => {
  const role = getRole(req.params.projectId, req.user.id);
  if (!role) return res.status(403).json({ error: 'Not a member of this project' });
  if (role !== 'admin') return res.status(403).json({ error: 'Only admins can create tasks' });

  const { title, description, due_date, priority = 'medium', status = 'todo', assigned_to } = req.body;

  if (!title) return res.status(400).json({ error: 'Task title is required' });
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  if (!VALID_PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });

  // Validate assignee is a project member
  if (assigned_to) {
    const isMember = db.prepare(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
    ).get(req.params.projectId, assigned_to);
    if (!isMember) return res.status(400).json({ error: 'Assigned user is not a project member' });
  }

  const result = db.prepare(`
    INSERT INTO tasks (project_id, title, description, due_date, priority, status, assigned_to, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(req.params.projectId, title.trim(), description?.trim() || null, due_date || null, priority, status, assigned_to || null, req.user.id);

  const task = db.prepare(`
    SELECT t.*, u1.name AS assigned_to_name, u1.email AS assigned_to_email, u2.name AS created_by_name
    FROM tasks t
    LEFT JOIN users u1 ON u1.id = t.assigned_to
    LEFT JOIN users u2 ON u2.id = t.created_by
    WHERE t.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json({ task });
});

// GET /api/tasks/:id
router.get('/tasks/:id', authenticate, (req, res) => {
  const task = db.prepare(`
    SELECT t.*, u1.name AS assigned_to_name, u1.email AS assigned_to_email, u2.name AS created_by_name,
      p.name AS project_name
    FROM tasks t
    LEFT JOIN users u1 ON u1.id = t.assigned_to
    LEFT JOIN users u2 ON u2.id = t.created_by
    JOIN projects p ON p.id = t.project_id
    WHERE t.id = ?
  `).get(req.params.id);

  if (!task) return res.status(404).json({ error: 'Task not found' });

  const role = getRole(task.project_id, req.user.id);
  if (!role) return res.status(403).json({ error: 'Access denied' });

  res.json({ task });
});

// PUT /api/tasks/:id - Update task
router.put('/tasks/:id', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const role = getRole(task.project_id, req.user.id);
  if (!role) return res.status(403).json({ error: 'Access denied' });

  const { title, description, due_date, priority, status, assigned_to } = req.body;

  // Members can only update status of tasks assigned to them
  if (role === 'member') {
    if (task.assigned_to !== req.user.id)
      return res.status(403).json({ error: 'You can only update tasks assigned to you' });
    if (!status || !VALID_STATUSES.includes(status))
      return res.status(400).json({ error: 'Invalid status' });

    db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run(status, req.params.id);
  } else {
    // Admin can update everything
    if (title && !title.trim()) return res.status(400).json({ error: 'Title cannot be empty' });
    if (status && !VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    if (priority && !VALID_PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Invalid priority' });

    if (assigned_to) {
      const isMember = db.prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
        .get(task.project_id, assigned_to);
      if (!isMember) return res.status(400).json({ error: 'Assigned user is not a project member' });
    }

    db.prepare(`
      UPDATE tasks SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        due_date = COALESCE(?, due_date),
        priority = COALESCE(?, priority),
        status = COALESCE(?, status),
        assigned_to = ?
      WHERE id = ?
    `).run(
      title?.trim() || null, description?.trim() || null, due_date || null,
      priority || null, status || null,
      assigned_to !== undefined ? (assigned_to || null) : task.assigned_to,
      req.params.id
    );
  }

  const updated = db.prepare(`
    SELECT t.*, u1.name AS assigned_to_name, u1.email AS assigned_to_email, u2.name AS created_by_name
    FROM tasks t
    LEFT JOIN users u1 ON u1.id = t.assigned_to
    LEFT JOIN users u2 ON u2.id = t.created_by
    WHERE t.id = ?
  `).get(req.params.id);

  res.json({ task: updated });
});

// DELETE /api/tasks/:id - Delete task (admin only)
router.delete('/tasks/:id', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const role = getRole(task.project_id, req.user.id);
  if (role !== 'admin') return res.status(403).json({ error: 'Only admins can delete tasks' });

  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ message: 'Task deleted' });
});

module.exports = router;
