const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');
const authenticateToken = require('../middleware/authMiddleware');
const { validateNote } = require('../middleware/validation');

// All note endpoints are protected and require a valid JWT token
router.use(authenticateToken);

router.route('/')
  .post(validateNote, noteController.createNote)
  .get(noteController.getNotes);

router.route('/:id')
  .get(noteController.getNoteById)
  .put(validateNote, noteController.updateNote)
  .delete(noteController.deleteNote);

module.exports = router;
