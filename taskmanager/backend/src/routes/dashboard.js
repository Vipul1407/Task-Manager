const express = require('express');
const db = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard - Aggregated stats for the logged-in user
router.get('/', authenticate, (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().split('T')[0];

  // Projects the user is part of
  const projectIds = db.prepare(
    'SELECT project_id FROM project_members WHERE user_id = ?'
  ).all(userId).map(r => r.project_id);

  if (projectIds.length === 0) {
    return res.json({
      total_tasks: 0,
      tasks_by_status: { todo: 0, inprogress: 0, done: 0 },
      overdue_tasks: 0,
      my_tasks: 0,
      project_count: 0,
      tasks_per_user: [],
      recent_tasks: [],
      overdue_task_list: []
    });
  }

  const placeholders = projectIds.map(() => '?').join(',');

  // Total tasks in my projects
  const { total_tasks } = db.prepare(
    `SELECT COUNT(*) AS total_tasks FROM tasks WHERE project_id IN (${placeholders})`
  ).get(...projectIds);

  // Tasks by status
  const statusRows = db.prepare(
    `SELECT status, COUNT(*) AS count FROM tasks WHERE project_id IN (${placeholders}) GROUP BY status`
  ).all(...projectIds);

  const tasks_by_status = { todo: 0, inprogress: 0, done: 0 };
  statusRows.forEach(r => { tasks_by_status[r.status] = r.count; });

  // Overdue tasks (due_date < today AND status != done)
  const { overdue_tasks } = db.prepare(
    `SELECT COUNT(*) AS overdue_tasks FROM tasks
     WHERE project_id IN (${placeholders}) AND due_date < ? AND status != 'done'`
  ).get(...projectIds, today);

  // Tasks assigned to me
  const { my_tasks } = db.prepare(
    `SELECT COUNT(*) AS my_tasks FROM tasks WHERE project_id IN (${placeholders}) AND assigned_to = ?`
  ).get(...projectIds, userId);

  // Tasks per user (top 10)
  const tasks_per_user = db.prepare(
    `SELECT u.name, u.id, COUNT(t.id) AS task_count
     FROM tasks t
     JOIN users u ON u.id = t.assigned_to
     WHERE t.project_id IN (${placeholders})
     GROUP BY t.assigned_to
     ORDER BY task_count DESC
     LIMIT 10`
  ).all(...projectIds);

  // Recent tasks (last 10)
  const recent_tasks = db.prepare(
    `SELECT t.*, p.name AS project_name, u.name AS assigned_to_name
     FROM tasks t
     JOIN projects p ON p.id = t.project_id
     LEFT JOIN users u ON u.id = t.assigned_to
     WHERE t.project_id IN (${placeholders})
     ORDER BY t.created_at DESC LIMIT 10`
  ).all(...projectIds);

  // Overdue task list
  const overdue_task_list = db.prepare(
    `SELECT t.*, p.name AS project_name, u.name AS assigned_to_name
     FROM tasks t
     JOIN projects p ON p.id = t.project_id
     LEFT JOIN users u ON u.id = t.assigned_to
     WHERE t.project_id IN (${placeholders}) AND due_date < ? AND status != 'done'
     ORDER BY t.due_date ASC LIMIT 10`
  ).all(...projectIds, today);

  res.json({
    total_tasks,
    tasks_by_status,
    overdue_tasks,
    my_tasks,
    project_count: projectIds.length,
    tasks_per_user,
    recent_tasks,
    overdue_task_list
  });
});

module.exports = router;
