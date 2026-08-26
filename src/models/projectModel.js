const db = require('../config/db');

exports.findByUser = (userId) =>
  db.prepare('SELECT * FROM projects WHERE user_id = ?').all(userId);

exports.findById = (id) =>
  db.prepare('SELECT * FROM projects WHERE id = ?').get(id);

exports.create = (userId, { name, description }) => {
  const result = db
    .prepare(
      'INSERT INTO projects (user_id, name, description) VALUES (?, ?, ?)'
    )
    .run(userId, name, description || null);
  return exports.findById(result.lastInsertRowid);
};

exports.update = (id, fields) => {
  const keys = Object.keys(fields);
  if (keys.length === 0) return exports.findById(id);
  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE projects SET ${setClause} WHERE id = ?`).run(
    ...keys.map((k) => fields[k]),
    id
  );
  return exports.findById(id);
};

exports.remove = (id) =>
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
