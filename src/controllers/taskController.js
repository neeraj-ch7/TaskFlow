const taskService = require('../services/taskService');

exports.list = (req, res, next) => {
  try {
    const tasks = taskService.listTasks(req.params.projectId);
    res.status(200).json({ data: tasks });
  } catch (err) {
    next(err);
  }
};

exports.get = (req, res, next) => {
  try {
    const task = taskService.getTask(req.params.taskId);
    res.status(200).json({ data: task });
  } catch (err) {
    next(err);
  }
};

exports.create = (req, res, next) => {
  try {
    const task = taskService.createTask(req.params.projectId, req.body);
    res.status(201).json({ data: task });
  } catch (err) {
    next(err);
  }
};

exports.update = (req, res, next) => {
  try {
    const task = taskService.updateTask(req.params.taskId, req.body);
    res.status(200).json({ data: task });
  } catch (err) {
    next(err);
  }
};

exports.remove = (req, res, next) => {
  try {
    taskService.deleteTask(req.params.taskId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
