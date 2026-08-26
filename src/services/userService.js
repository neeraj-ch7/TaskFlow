const userModel = require('../models/userModel');
const ApiError = require('../utils/ApiError');

exports.listUsers = () => userModel.findAll();

exports.getUser = (id) => {
  const user = userModel.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

exports.createUser = (data) => {
  const existing = userModel.findByEmail(data.email);
  if (existing) throw new ApiError(409, 'A user with this email already exists');
  return userModel.create(data);
};

exports.updateUser = (id, data) => {
  const user = userModel.findById(id);
  if (!user) throw new ApiError(404, 'User not found');

  if (data.email && data.email !== user.email) {
    const existing = userModel.findByEmail(data.email);
    if (existing) throw new ApiError(409, 'A user with this email already exists');
  }

  return userModel.update(id, data);
};

exports.deleteUser = (id) => {
  const user = userModel.findById(id);
  if (!user) throw new ApiError(404, 'User not found');
  userModel.remove(id);
};
