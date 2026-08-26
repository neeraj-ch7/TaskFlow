const { z } = require('zod');
const ApiError = require('../utils/ApiError');

const userSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('A valid email is required'),
});

const userUpdateSchema = userSchema.partial();

const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().optional(),
});

const projectUpdateSchema = projectSchema.partial();

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  due_date: z.string().datetime().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});

const taskUpdateSchema = taskSchema.partial();

function makeValidator(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues.map((i) => i.message).join(', ');
      return next(new ApiError(400, message));
    }
    req.body = result.data;
    next();
  };
}

module.exports = {
  validateUser: makeValidator(userSchema),
  validateUserUpdate: makeValidator(userUpdateSchema),
  validateProject: makeValidator(projectSchema),
  validateProjectUpdate: makeValidator(projectUpdateSchema),
  validateTask: makeValidator(taskSchema),
  validateTaskUpdate: makeValidator(taskUpdateSchema),
};
