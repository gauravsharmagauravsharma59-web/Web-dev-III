const Note = require('../models/Note');
const appEvents = require('../events/appEvents');

/**
 * @desc    Create a new note
 * @route   POST /api/notes
 * @access  Private (JWT Protected)
 */
const createNote = async (req, res, next) => {
  try {
    const { title, content, tags, isPinned } = req.body;

    const note = new Note({
      title: title.trim(),
      content: content.trim(),
      tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()) : [],
      isPinned: Boolean(isPinned),
      user: req.user.id
    });

    await note.save();

    // Trigger event-driven workflow
    appEvents.emit('note:created', {
      note,
      user: req.user
    });

    res.status(201).json({
      success: true,
      message: 'Note created successfully.',
      data: { note }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all notes for the authenticated user (with filtering, search, and sorting)
 * @route   GET /api/notes
 * @access  Private (JWT Protected)
 */
const getNotes = async (req, res, next) => {
  try {
    const { search, tag, isPinned, sort } = req.query;

    // Filter by authenticated user by default
    // If admin explicitly passes all=true, allow viewing all system notes
    const filter = {};
    if (req.user.role === 'admin' && req.query.all === 'true') {
      // Admin global view
    } else {
      filter.user = req.user.id;
    }

    // Filter by tag
    if (tag) {
      filter.tags = tag;
    }

    // Filter by pinned state
    if (typeof isPinned !== 'undefined') {
      filter.isPinned = isPinned === 'true';
    }

    // Search query in title or content
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }

    // Sorting
    let sortBy = { isPinned: -1, createdAt: -1 };
    if (sort) {
      const parts = sort.split(':');
      sortBy = { [parts[0]]: parts[1] === 'asc' ? 1 : -1 };
    }

    const notes = await Note.find(filter)
      .sort(sortBy)
      .populate('user', 'username email');

    res.status(200).json({
      success: true,
      count: notes.length,
      data: { notes }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single note by ID (enforcing ownership verification)
 * @route   GET /api/notes/:id
 * @access  Private (JWT Protected)
 */
const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id).populate('user', 'username email');

    if (!note) {
      return res.status(404).json({
        success: false,
        message: `Note not found with ID: ${req.params.id}`
      });
    }

    // Ownership check: User must own the note, unless role is admin
    const noteOwnerId = note.user._id ? note.user._id.toString() : note.user.toString();
    if (noteOwnerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: You do not have permission to view this note.'
      });
    }

    res.status(200).json({
      success: true,
      data: { note }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a note (ownership verification required)
 * @route   PUT /api/notes/:id
 * @access  Private (JWT Protected)
 */
const updateNote = async (req, res, next) => {
  try {
    let note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: `Note not found with ID: ${req.params.id}`
      });
    }

    // Ownership verification: Only creator can update
    if (note.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: You can only edit your own notes.'
      });
    }

    const { title, content, tags, isPinned } = req.body;

    if (title !== undefined) note.title = title.trim();
    if (content !== undefined) note.content = content.trim();
    if (tags !== undefined) note.tags = Array.isArray(tags) ? tags.map((t) => String(t).trim()) : [];
    if (isPinned !== undefined) note.isPinned = Boolean(isPinned);

    await note.save();

    // Trigger update event
    appEvents.emit('note:updated', {
      note,
      user: req.user
    });

    res.status(200).json({
      success: true,
      message: 'Note updated successfully.',
      data: { note }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a note (ownership or admin authorization)
 * @route   DELETE /api/notes/:id
 * @access  Private (JWT Protected)
 */
const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: `Note not found with ID: ${req.params.id}`
      });
    }

    // Ownership check: User must own the note, or be an admin
    if (note.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: You can only delete your own notes.'
      });
    }

    const noteId = note._id;
    const noteTitle = note.title;

    await Note.deleteOne({ _id: noteId });

    // Trigger delete event
    appEvents.emit('note:deleted', {
      noteId,
      title: noteTitle,
      user: req.user
    });

    res.status(200).json({
      success: true,
      message: `Note "${noteTitle}" deleted successfully.`,
      data: { noteId }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote
};
