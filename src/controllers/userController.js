const userService = require('../services/userService');

exports.list = (req, res, next) => {
  try {
    const users = userService.listUsers();
    res.status(200).json({ data: users });
  } catch (err) {
    next(err);
  }
};

exports.get = (req, res, next) => {
  try {
    const user = userService.getUser(req.params.userId);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
};

exports.create = (req, res, next) => {
  try {
    const user = userService.createUser(req.body);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
};

exports.update = (req, res, next) => {
  try {
    const user = userService.updateUser(req.params.userId, req.body);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
};

exports.remove = (req, res, next) => {
  try {
    userService.deleteUser(req.params.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
