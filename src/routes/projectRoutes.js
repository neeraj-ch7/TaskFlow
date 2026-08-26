const express = require('express');
// mergeParams lets this router access :userId from the parent route
const router = express.Router({ mergeParams: true });
const controller = require('../controllers/projectController');
const { validateProject, validateProjectUpdate } = require('../middleware/validate');
const taskRoutes = require('./taskRoutes');

router.get('/', controller.list);
router.post('/', validateProject, controller.create);
router.get('/:projectId', controller.get);
router.patch('/:projectId', validateProjectUpdate, controller.update);
router.delete('/:projectId', controller.remove);

// Nested: /api/users/:userId/projects/:projectId/tasks
router.use('/:projectId/tasks', taskRoutes);

module.exports = router;
