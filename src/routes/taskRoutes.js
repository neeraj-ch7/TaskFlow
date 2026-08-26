const express = require('express');
// mergeParams lets this router access :userId and :projectId from parent routes
const router = express.Router({ mergeParams: true });
const controller = require('../controllers/taskController');
const { validateTask, validateTaskUpdate } = require('../middleware/validate');

router.get('/', controller.list);
router.post('/', validateTask, controller.create);
router.get('/:taskId', controller.get);
router.patch('/:taskId', validateTaskUpdate, controller.update);
router.delete('/:taskId', controller.remove);

module.exports = router;
