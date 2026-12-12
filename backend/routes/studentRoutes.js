const express = require('express');
const router = express.Router();
const controller = require('../controllers/studentController');
const { validateStudent } = require('../middleware/validateStudent');

router.get('/', controller.getStudents);
router.post('/', validateStudent, controller.createStudent);
router.post('/reset', controller.resetStudents);
router.put('/:id', validateStudent, controller.updateStudent);
router.delete('/:id', controller.deleteStudent);

module.exports = router;
