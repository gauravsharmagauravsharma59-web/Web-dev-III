/**
 * Request body validation helpers.
 */

const validateRegister = (req, res, next) => {
  const { username, email, password, role } = req.body;
  const errors = [];

  if (!username || typeof username !== 'string' || username.trim().length < 3) {
    errors.push('Username is required and must be at least 3 characters long.');
  }

  if (username && !/^[a-zA-Z0-9_]+$/.test(username.trim())) {
    errors.push('Username can only contain alphanumeric characters and underscores.');
  }

  const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    errors.push('A valid email address is required.');
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password is required and must be at least 6 characters long.');
  }

  if (role && !['user', 'admin'].includes(role)) {
    errors.push("Invalid role specified. Allowed values are 'user' or 'admin'.");
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors
    });
  }

  next();
};

const validateLogin = (req, res, next) => {
  const { email, username, password } = req.body;
  const identifier = email || username;

  if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: ['Email or username is required to login.']
    });
  }

  if (!password || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors: ['Password is required to login.']
    });
  }

  next();
};

const validateNote = (req, res, next) => {
  const { title, content } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || !title.trim()) {
    errors.push('Note title is required and cannot be empty.');
  } else if (title.trim().length > 120) {
    errors.push('Note title cannot exceed 120 characters.');
  }

  if (!content || typeof content !== 'string' || !content.trim()) {
    errors.push('Note content is required and cannot be empty.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors
    });
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateNote
};
