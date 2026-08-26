const taskModel = require('../models/taskModel');
const projectModel = require('../models/projectModel');
const ApiError = require('../utils/ApiError');

exports.listTasks = (projectId) => {
  const project = projectModel.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');
  return taskModel.findByProject(projectId);
};

exports.getTask = (id) => {
  const task = taskModel.findById(id);
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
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
