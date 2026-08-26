const db = require('../config/db');

exports.findByProject = (projectId) =>
  db.prepare('SELECT * FROM tasks WHERE project_id = ?').all(projectId);

exports.findById = (id) =>
  db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

exports.create = (projectId, { title, description, due_date, status }) => {
  const result = db
    .prepare(
      `INSERT INTO tasks (project_id, title, description, due_date, status)
       VALUES (?, ?, ?, ?, COALESCE(?, 'todo'))`
    )
    .run(projectId, title, description || null, due_date || null, status || null);
  return exports.findById(result.lastInsertRowid);
};

exports.update = (id, fields) => {
  const keys = Object.keys(fields);
  if (keys.length === 0) return exports.findById(id);
  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE tasks SET ${setClause} WHERE id = ?`).run(
    ...keys.map((k) => fields[k]),
    id
  );
  return exports.findById(id);
};

exports.remove = (id) => db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
