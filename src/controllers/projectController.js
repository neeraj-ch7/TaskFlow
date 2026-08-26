const projectService = require('../services/projectService');

exports.list = (req, res, next) => {
  try {
    const projects = projectService.listProjects(req.params.userId);
    res.status(200).json({ data: projects });
  } catch (err) {
    next(err);
  }
};

exports.get = (req, res, next) => {
  try {
    const project = projectService.getProject(req.params.projectId);
    res.status(200).json({ data: project });
  } catch (err) {
    next(err);
  }
};

exports.create = (req, res, next) => {
  try {
    const project = projectService.createProject(req.params.userId, req.body);
    res.status(201).json({ data: project });
  } catch (err) {
    next(err);
  }
};

exports.update = (req, res, next) => {
  try {
    const project = projectService.updateProject(req.params.projectId, req.body);
    res.status(200).json({ data: project });
  } catch (err) {
    next(err);
  }
};

exports.remove = (req, res, next) => {
  try {
    projectService.deleteProject(req.params.projectId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
