const db = require('../config/db');

exports.findAll = () => db.prepare('SELECT * FROM users').all();

exports.findById = (id) =>
  db.prepare('SELECT * FROM users WHERE id = ?').get(id);

exports.findByEmail = (email) =>
  db.prepare('SELECT * FROM users WHERE email = ?').get(email);

exports.create = ({ name, email }) => {
  const result = db
    .prepare('INSERT INTO users (name, email) VALUES (?, ?)')
    .run(name, email);
  return exports.findById(result.lastInsertRowid);
};

exports.update = (id, fields) => {
  const keys = Object.keys(fields);
  if (keys.length === 0) return exports.findById(id);
  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  db.prepare(`UPDATE users SET ${setClause} WHERE id = ?`).run(
    ...keys.map((k) => fields[k]),
    id
  );
  return exports.findById(id);
};

exports.remove = (id) => db.prepare('DELETE FROM users WHERE id = ?').run(id);
