const request = require('supertest');
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';

let app;

beforeAll(() => {
  // point better-sqlite3 at a throwaway file for this test run
  // (jest.mock factories can't close over outer variables, so the path
  // is computed inline rather than referencing a TEST_DB constant)
  jest.mock('../src/config/db', () => {
    const Database = require('better-sqlite3');
    const path = require('path');
    const db = new Database(path.join(__dirname, '../taskflow.test.db'));
    db.pragma('foreign_keys = ON');
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT CHECK(status IN ('todo', 'in_progress', 'done')) DEFAULT 'todo',
        due_date DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );
    `);
    return db;
  });

  app = require('../src/app');
});

const TEST_DB = path.join(__dirname, '../taskflow.test.db');

afterAll(() => {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
});

let userId;
let projectId;
let taskId;

describe('Users', () => {
  test('POST /api/users creates a user', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Neeraj', email: 'neeraj@test.com' });
    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('id');
    userId = res.body.data.id;
  });

  test('POST /api/users with missing fields returns 400', async () => {
    const res = await request(app).post('/api/users').send({ name: '' });
    expect(res.status).toBe(400);
  });

  test('POST /api/users with duplicate email returns 409', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'Dup', email: 'neeraj@test.com' });
    expect(res.status).toBe(409);
  });

  test('GET /api/users/:userId returns the user', async () => {
    const res = await request(app).get(`/api/users/${userId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('neeraj@test.com');
  });

  test('GET /api/users/:userId with bad id returns 404', async () => {
    const res = await request(app).get('/api/users/99999');
    expect(res.status).toBe(404);
  });
});

describe('Projects', () => {
  test('POST /api/users/:userId/projects creates a project', async () => {
    const res = await request(app)
      .post(`/api/users/${userId}/projects`)
      .send({ name: 'Backend Practice' });
    expect(res.status).toBe(201);
    projectId = res.body.data.id;
  });

  test('POST project under non-existent user returns 404', async () => {
    const res = await request(app)
      .post('/api/users/99999/projects')
      .send({ name: 'Ghost project' });
    expect(res.status).toBe(404);
  });
});

describe('Tasks', () => {
  test('POST task creates a task', async () => {
    const res = await request(app)
      .post(`/api/users/${userId}/projects/${projectId}/tasks`)
      .send({ title: 'Design DB schema' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('todo');
    taskId = res.body.data.id;
  });

  test('POST task with missing title returns 400', async () => {
    const res = await request(app)
      .post(`/api/users/${userId}/projects/${projectId}/tasks`)
      .send({ description: 'missing title' });
    expect(res.status).toBe(400);
  });

  test('POST task under non-existent project returns 404', async () => {
    const res = await request(app)
      .post(`/api/users/${userId}/projects/99999/tasks`)
      .send({ title: 'Ghost task' });
    expect(res.status).toBe(404);
  });

  test('PATCH task updates status', async () => {
    const res = await request(app)
      .patch(`/api/users/${userId}/projects/${projectId}/tasks/${taskId}`)
      .send({ status: 'done' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('done');
  });

  test('DELETE task returns 204', async () => {
    const res = await request(app).delete(
      `/api/users/${userId}/projects/${projectId}/tasks/${taskId}`
    );
    expect(res.status).toBe(204);
  });
});
