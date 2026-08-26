# TaskFlow — Full System Design & Workflow

A task/project management REST API built with Node.js, Express, and SQLite. This doc walks through everything: the data model, architecture, request lifecycle, and full code for one resource end-to-end so you can replicate the pattern for the rest.

---

## 1. The Big Picture — What Are We Building?

Three related resources:

```
User ──< Project ──< Task
```

- A **User** has many **Projects**
- A **Project** has many **Tasks**
- A **Task** belongs to one Project (and indirectly, one User)

This gives you real foreign-key relationships — not just flat, isolated CRUD — which is exactly what makes the project worth putting on a resume.

---

## 2. Data Model (SQL Schema)

```sql
-- users table
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- projects table
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- tasks table
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK(status IN ('todo', 'in_progress', 'done')) DEFAULT 'todo',
  due_date DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
```

**Why this matters for your resume bullets:** `ON DELETE CASCADE` and `FOREIGN KEY` constraints are what "integrating SQL for persistent storage" actually looks like in practice — not just storing rows, but enforcing relational integrity at the database level.

---

## 3. Folder Structure (Separation of Concerns)

```
taskflow/
├── src/
│   ├── config/
│   │   └── db.js                # DB connection + schema init
│   ├── models/
│   │   ├── userModel.js         # raw SQL / data access only
│   │   ├── projectModel.js
│   │   └── taskModel.js
│   ├── services/
│   │   ├── userService.js       # business logic sits here
│   │   ├── projectService.js
│   │   └── taskService.js
│   ├── controllers/
│   │   ├── userController.js    # req/res handling only
│   │   ├── projectController.js
│   │   └── taskController.js
│   ├── routes/
│   │   ├── userRoutes.js
│   │   ├── projectRoutes.js
│   │   └── taskRoutes.js
│   ├── middleware/
│   │   ├── validate.js          # request validation
│   │   ├── errorHandler.js      # centralized error handling
│   │   └── notFound.js
│   ├── utils/
│   │   └── ApiError.js          # custom error class
│   └── app.js                   # Express app setup
├── server.js                    # entry point
├── package.json
└── .env
```

**The key idea:** each layer only knows about the layer directly below it.

- **Routes** → just map URL + HTTP verb to a controller function
- **Controllers** → parse `req`, call a service, shape the `res`
- **Services** → business rules ("can this task be marked done if project is archived?")
- **Models** → raw SQL, nothing else

This is what "separation of API/data layers" means concretely — a controller should never write raw SQL, and a model should never know what `req` or `res` are.

---

## 4. The Request Lifecycle (Full Trace of One Request)

Let's trace `POST /api/projects/5/tasks` with body `{ "title": "Design DB schema" }`:

1. **Express router** matches the route → calls `taskController.createTask`
2. **Validation middleware** runs first (attached to the route) → checks `title` exists and is a non-empty string, `due_date` (if given) is a valid ISO date → if invalid, throws a `400` immediately, controller code never runs
3. **Controller** extracts `projectId` from `req.params`, `title`/`description`/`due_date` from `req.body`
4. **Controller** calls `taskService.createTask(projectId, data)`
5. **Service** checks business rules — e.g., does this project actually exist? (calls `projectModel.findById`) → if not, throws `ApiError(404, "Project not found")`
6. **Service** calls `taskModel.create(projectId, data)`
7. **Model** runs the actual `INSERT INTO tasks ...` SQL statement, returns the new row
8. **Service** returns the created task object back up to the controller
9. **Controller** sends `res.status(201).json({ data: task })`
10. If anything threw an error anywhere in this chain, it's caught by `next(err)` and handled centrally by the **error-handling middleware** — the controller itself never writes a `try/catch` full of error-formatting logic

This "throw and let it bubble to one place" pattern is what real backend codebases do — it's a strong thing to explain in an interview.

---

## 5. Full Code Walkthrough — The `tasks` Resource End-to-End

### 5.1 DB Connection (`config/db.js`)

```js
const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../taskflow.db'));
db.pragma('foreign_keys = ON'); // SQLite needs this explicitly enabled

db.exec(`
  CREATE TABLE IF NOT EXISTS users (...);
  CREATE TABLE IF NOT EXISTS projects (...);
  CREATE TABLE IF NOT EXISTS tasks (...);
`);

module.exports = db;
```

### 5.2 Custom Error Class (`utils/ApiError.js`)

```js
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
module.exports = ApiError;
```

This lets any layer do `throw new ApiError(404, "Task not found")` and have it carry an HTTP status code with it.

### 5.3 Model (`models/taskModel.js`) — pure data access

```js
const db = require('../config/db');

exports.findByProject = (projectId) =>
  db.prepare('SELECT * FROM tasks WHERE project_id = ?').all(projectId);

exports.findById = (id) =>
  db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);

exports.create = (projectId, { title, description, due_date }) => {
  const result = db.prepare(
    `INSERT INTO tasks (project_id, title, description, due_date)
     VALUES (?, ?, ?, ?)`
  ).run(projectId, title, description || null, due_date || null);
  return exports.findById(result.lastInsertRowid);
};

exports.update = (id, fields) => {
  const keys = Object.keys(fields);
  const setClause = keys.map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE tasks SET ${setClause} WHERE id = ?`)
    .run(...keys.map(k => fields[k]), id);
  return exports.findById(id);
};

exports.remove = (id) =>
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
```

### 5.4 Service (`services/taskService.js`) — business logic

```js
const taskModel = require('../models/taskModel');
const projectModel = require('../models/projectModel');
const ApiError = require('../utils/ApiError');

exports.listTasks = (projectId) => {
  const project = projectModel.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');
  return taskModel.findByProject(projectId);
};

exports.createTask = (projectId, data) => {
  const project = projectModel.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');
  return taskModel.create(projectId, data);
};

exports.updateTask = (taskId, data) => {
  const task = taskModel.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  return taskModel.update(taskId, data);
};

exports.deleteTask = (taskId) => {
  const task = taskModel.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  taskModel.remove(taskId);
};
```

### 5.5 Controller (`controllers/taskController.js`) — req/res only

```js
const taskService = require('../services/taskService');

exports.list = (req, res, next) => {
  try {
    const tasks = taskService.listTasks(req.params.projectId);
    res.status(200).json({ data: tasks });
  } catch (err) { next(err); }
};

exports.create = (req, res, next) => {
  try {
    const task = taskService.createTask(req.params.projectId, req.body);
    res.status(201).json({ data: task });
  } catch (err) { next(err); }
};

exports.update = (req, res, next) => {
  try {
    const task = taskService.updateTask(req.params.taskId, req.body);
    res.status(200).json({ data: task });
  } catch (err) { next(err); }
};

exports.remove = (req, res, next) => {
  try {
    taskService.deleteTask(req.params.taskId);
    res.status(204).send();
  } catch (err) { next(err); }
};
```

### 5.6 Validation Middleware (`middleware/validate.js`) using Zod

```js
const { z } = require('zod');
const ApiError = require('../utils/ApiError');

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  due_date: z.string().datetime().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});

exports.validateTask = (req, res, next) => {
  const result = taskSchema.safeParse(req.body);
  if (!result.success) {
    return next(new ApiError(400, result.error.issues.map(i => i.message).join(', ')));
  }
  req.body = result.data;
  next();
};
```

### 5.7 Routes (`routes/taskRoutes.js`)

```js
const express = require('express');
const router = express.Router({ mergeParams: true }); // needed to access :projectId
const controller = require('../controllers/taskController');
const { validateTask } = require('../middleware/validate');

router.get('/', controller.list);
router.post('/', validateTask, controller.create);
router.patch('/:taskId', controller.update);
router.delete('/:taskId', controller.remove);

module.exports = router;
```

Mounted in `app.js`:

```js
app.use('/api/projects/:projectId/tasks', require('./routes/taskRoutes'));
```

### 5.8 Centralized Error Handler (`middleware/errorHandler.js`)

```js
module.exports = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.statusCode ? err.message : 'Internal server error';
  console.error(err); // log full error server-side always
  res.status(statusCode).json({ error: message });
};
```

Registered **last**, after all routes:

```js
app.use(require('./middleware/notFound'));   // catches unmatched routes → 404
app.use(require('./middleware/errorHandler')); // catches everything thrown via next(err)
```

---

## 6. HTTP Status Codes Cheat Sheet (What You Should Actually Use)

| Situation | Status Code |
|---|---|
| GET success | 200 |
| POST success (resource created) | 201 |
| DELETE success (no body returned) | 204 |
| Validation failed (bad input) | 400 |
| Not authenticated | 401 |
| Authenticated but not allowed | 403 |
| Resource doesn't exist | 404 |
| Conflict (e.g. duplicate email) | 409 |
| Unprocessable input (semantically wrong) | 422 |
| Unhandled server error | 500 |

---

## 7. Git Workflow (For the "Version Control" Bullet)

A realistic, defensible commit history — not one giant commit:

```
1. chore: initialize project, add express + better-sqlite3
2. feat: add db schema and connection setup
3. feat: implement user model + CRUD routes
4. feat: implement project model + CRUD routes
5. feat: implement task model + CRUD routes
6. feat: add request validation middleware (zod)
7. feat: add centralized error handling
8. test: add supertest integration tests for tasks endpoint
9. docs: add README with API documentation and setup instructions
10. refactor: extract business logic into service layer
```

Use feature branches (`feat/task-crud`) and merge via PR even solo — it gives you a realistic Git history to show.

---

## 8. Testing It Yourself (Manual Workflow)

```bash
# Create a user
curl -X POST localhost:3000/api/users -H "Content-Type: application/json" \
  -d '{"name":"Neeraj","email":"neeraj@test.com"}'

# Create a project for that user
curl -X POST localhost:3000/api/users/1/projects -H "Content-Type: application/json" \
  -d '{"name":"Backend Practice"}'

# Create a task under that project
curl -X POST localhost:3000/api/projects/1/tasks -H "Content-Type: application/json" \
  -d '{"title":"Design DB schema"}'

# Try invalid input (should return 400)
curl -X POST localhost:3000/api/projects/1/tasks -H "Content-Type: application/json" \
  -d '{"description":"missing title"}'

# Try a non-existent project (should return 404)
curl -X POST localhost:3000/api/projects/999/tasks -H "Content-Type: application/json" \
  -d '{"title":"Ghost task"}'
```

---

## 9. What You Can Say in an Interview

- *"I structured it in layers — routes, controllers, services, models — so business logic never leaks into the HTTP layer, and data access never leaks into business logic."*
- *"I used a custom `ApiError` class so I could throw errors from any layer and have them caught by one centralized error-handling middleware, instead of writing try/catch blocks with duplicated error-formatting logic everywhere."*
- *"I enforced referential integrity at the database level with foreign keys and cascading deletes, rather than only in application code."*
- *"Validation happens before the controller runs, using Zod schemas, so invalid requests never reach business logic."*

---

## 10. Suggested Build Order (So You Don't Get Stuck)

1. DB schema + connection (`config/db.js`)
2. Users CRUD (simplest, no relations)
3. Projects CRUD (introduces one foreign key)
4. Tasks CRUD (introduces nested routes + second foreign key)
5. Validation middleware
6. Centralized error handling
7. Manual testing with curl/Postman
8. (Optional) Supertest integration tests
9. README + push to GitHub with clean commit history
