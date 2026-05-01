const jwt = require('jsonwebtoken');
const db = require('../db/database');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(payload.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Check if user is admin of a specific project
const requireProjectAdmin = (req, res, next) => {
  const projectId = req.params.projectId || req.params.id;
  const member = db.prepare(
    'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(projectId, req.user.id);

  if (!member || member.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required for this project' });
  }
  req.projectRole = member.role;
  next();
};

// Check if user is a member (any role) of a project
const requireProjectMember = (req, res, next) => {
  const projectId = req.params.projectId || req.params.id;
  const member = db.prepare(
    'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(projectId, req.user.id);

  if (!member) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }
  req.projectRole = member.role;
  next();
};

module.exports = { authenticate, requireProjectAdmin, requireProjectMember, JWT_SECRET };
