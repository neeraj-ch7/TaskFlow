const projectModel = require('../models/projectModel');
const userModel = require('../models/userModel');
const ApiError = require('../utils/ApiError');

exports.listProjects = (userId) => {
  const user = userModel.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return projectModel.findByUser(userId);
};

exports.getProject = (id) => {
  const project = projectModel.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
};

exports.createProject = (userId, data) => {
  const user = userModel.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return projectModel.create(userId, data);
};

exports.updateProject = (id, data) => {
  const project = projectModel.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');
  return projectModel.update(id, data);
};

exports.deleteProject = (id) => {
  const project = projectModel.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');
  projectModel.remove(id);
};
