const express = require('express');
const router = express.Router();
const controller = require('../controllers/userController');
const { validateUser, validateUserUpdate } = require('../middleware/validate');
const projectRoutes = require('./projectRoutes');

router.get('/', controller.list);
router.post('/', validateUser, controller.create);
router.get('/:userId', controller.get);
router.patch('/:userId', validateUserUpdate, controller.update);
router.delete('/:userId', controller.remove);

// Nested: /api/users/:userId/projects
router.use('/:userId/projects', projectRoutes);

module.exports = router;
