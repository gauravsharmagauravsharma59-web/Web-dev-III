// State Management
let currentToken = localStorage.getItem('token') || null;
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let socket = null;
let typingTimeout = null;

// DOM Elements
const authStatusBanner = document.getElementById('authStatusBanner');
const authStatusText = document.getElementById('authStatusText');
const logoutBtn = document.getElementById('logoutBtn');
const loginTabBtn = document.getElementById('loginTabBtn');
const registerTabBtn = document.getElementById('registerTabBtn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const tokenDisplay = document.getElementById('tokenDisplay');
const copyTokenBtn = document.getElementById('copyTokenBtn');

const metaUsername = document.getElementById('metaUsername');
const metaEmail = document.getElementById('metaEmail');
const metaRole = document.getElementById('metaRole');
const metaId = document.getElementById('metaId');

const testNoTokenBtn = document.getElementById('testNoTokenBtn');
const testAdminRouteBtn = document.getElementById('testAdminRouteBtn');
const testResultBox = document.getElementById('testResultBox');

const createNoteForm = document.getElementById('createNoteForm');
const notesList = document.getElementById('notesList');
const refreshNotesBtn = document.getElementById('refreshNotesBtn');

const socketIndicator = document.getElementById('socketIndicator');
const socketStatusText = document.getElementById('socketStatusText');
const chatRoomSelect = document.getElementById('chatRoomSelect');
const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatSendBtn = document.getElementById('chatSendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const eventStreamBox = document.getElementById('eventStreamBox');
const clearLogsBtn = document.getElementById('clearLogsBtn');

// Helper: Append to Live Event Log
function logEvent(type, text) {
  const line = document.createElement('div');
  line.className = `stream-line ${type}`;
  const timestamp = new Date().toLocaleTimeString();
  line.textContent = `[${timestamp}] ${text}`;
  eventStreamBox.appendChild(line);
  eventStreamBox.scrollTop = eventStreamBox.scrollHeight;
}

// Tab Switching
loginTabBtn.addEventListener('click', () => {
  loginTabBtn.classList.add('active');
  registerTabBtn.classList.remove('active');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
});

registerTabBtn.addEventListener('click', () => {
  registerTabBtn.classList.add('active');
  loginTabBtn.classList.remove('active');
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
});

// Quick Fill Logins
document.getElementById('quickUserLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('loginIdentifier').value = 'alice';
  document.getElementById('loginPassword').value = 'password123';
});

document.getElementById('quickAdminLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('loginIdentifier').value = 'admin';
  document.getElementById('loginPassword').value = 'admin123';
});

// Copy Token
copyTokenBtn.addEventListener('click', () => {
  if (!currentToken) return alert('No active token to copy.');
  navigator.clipboard.writeText(currentToken);
  copyTokenBtn.textContent = 'Copied!';
  setTimeout(() => (copyTokenBtn.textContent = 'Copy'), 2000);
});

// Update UI on Auth State Change
function updateAuthState() {
  if (currentToken && currentUser) {
    authStatusText.textContent = `Signed in as ${currentUser.username} (${currentUser.role})`;
    const indicator = authStatusBanner.querySelector('.status-indicator');
    indicator.className = 'status-indicator online';
    logoutBtn.style.display = 'inline-block';

    tokenDisplay.textContent = currentToken;
    metaUsername.textContent = currentUser.username;
    metaEmail.textContent = currentUser.email;
    metaId.textContent = currentUser.id || currentUser._id;
    metaRole.textContent = currentUser.role;
    metaRole.className = `badge badge-${currentUser.role}`;

    chatInput.disabled = false;
    chatSendBtn.disabled = false;

    initSocketConnection();
    fetchNotes();
  } else {
    authStatusText.textContent = 'Not Authenticated';
    const indicator = authStatusBanner.querySelector('.status-indicator');
    indicator.className = 'status-indicator offline';
    logoutBtn.style.display = 'none';

    tokenDisplay.textContent = 'No active token. Please log in or register.';
    metaUsername.textContent = '—';
    metaEmail.textContent = '—';
    metaRole.textContent = '—';
    metaRole.className = 'badge badge-gray';
    metaId.textContent = '—';

    notesList.innerHTML = '<p class="placeholder-text">Log in to view and manage your secure notes.</p>';

    chatInput.disabled = true;
    chatSendBtn.disabled = true;
    disconnectSocket();
  }
}

// Authentication: Login Form Submit
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const identifier = document.getElementById('loginIdentifier').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: identifier, password })
    });
    const data = await res.json();

    if (!res.ok) {
      logEvent('security', `Login Failed: ${data.message}`);
      return alert(data.message || 'Login failed.');
    }

    currentToken = data.data.token;
    currentUser = data.data.user;
    localStorage.setItem('token', currentToken);
    localStorage.setItem('user', JSON.stringify(currentUser));

    logEvent('user', `Authenticated: ${currentUser.username} (${currentUser.role}) | JWT generated`);
    updateAuthState();
  } catch (err) {
    alert('Network error connecting to login API.');
  }
});

// Authentication: Register Form Submit
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('regUsername').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, role })
    });
    const data = await res.json();

    if (!res.ok) {
      logEvent('security', `Registration Failed: ${data.message || (data.errors && data.errors.join(', '))}`);
      return alert(data.message || (data.errors && data.errors.join('\n')) || 'Registration failed.');
    }

    currentToken = data.data.token;
    currentUser = data.data.user;
    localStorage.setItem('token', currentToken);
    localStorage.setItem('user', JSON.stringify(currentUser));

    logEvent('user', `User Created: ${currentUser.username} (${currentUser.role}) | Password hashed with bcrypt`);
    updateAuthState();
  } catch (err) {
    alert('Network error connecting to registration API.');
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  if (currentUser) {
    logEvent('user', `User Logged Out: ${currentUser.username}`);
  }
  currentToken = null;
  currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateAuthState();
});

// Test 1: Blocked Without Token (Fig 2)
testNoTokenBtn.addEventListener('click', async () => {
  testResultBox.textContent = '// Sending GET /api/notes with NO Authorization header...\n';
  try {
    const res = await fetch('/api/notes', {
      method: 'GET',
      headers: { 'Accept': 'application/json' } // Intentionally omit Authorization header
    });
    const data = await res.json();
    testResultBox.textContent = `HTTP ${res.status} ${res.statusText}\n` + JSON.stringify(data, null, 2);
    logEvent('security', `Blocked request test: HTTP ${res.status} - ${data.message}`);
  } catch (err) {
    testResultBox.textContent = `Error: ${err.message}`;
  }
});

// Test 2: RBAC Admin Route
testAdminRouteBtn.addEventListener('click', async () => {
  if (!currentToken) {
    return alert('Please log in first to test RBAC with a token.');
  }
  testResultBox.textContent = `// Sending GET /api/admin/users with token (Role: ${currentUser.role})...\n`;
  try {
    const res = await fetch('/api/admin/users', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${currentToken}`
      }
    });
    const data = await res.json();
    testResultBox.textContent = `HTTP ${res.status} ${res.statusText}\n` + JSON.stringify(data, null, 2);
    if (res.status === 403) {
      logEvent('security', `RBAC Enforcement: Blocked user '${currentUser.username}' from admin endpoint (HTTP 403)`);
    } else {
      logEvent('user', `RBAC Granted: Admin '${currentUser.username}' accessed /api/admin/users (HTTP 200)`);
    }
  } catch (err) {
    testResultBox.textContent = `Error: ${err.message}`;
  }
});

// Notes API: Fetch Notes
async function fetchNotes() {
  if (!currentToken) return;

  try {
    const res = await fetch('/api/notes', {
      headers: { 'Authorization': `Bearer ${currentToken}` }
    });
    const data = await res.json();

    if (!res.ok) {
      notesList.innerHTML = `<p class="placeholder-text error">Error: ${data.message}</p>`;
      return;
    }

    renderNotes(data.data.notes);
  } catch (err) {
    console.error('Fetch notes error:', err);
  }
}

refreshNotesBtn.addEventListener('click', fetchNotes);

// Render Notes
function renderNotes(notes) {
  if (!notes || notes.length === 0) {
    notesList.innerHTML = '<p class="placeholder-text">No notes found. Create your first note above!</p>';
    return;
  }

  notesList.innerHTML = '';
  notes.forEach((note) => {
    const noteCard = document.createElement('div');
    noteCard.className = `note-item ${note.isPinned ? 'pinned' : ''}`;
    noteCard.id = `note-${note._id}`;

    const tagsHtml = (note.tags || []).map((t) => `<span class="tag-pill">#${t}</span>`).join(' ');
    const formattedDate = new Date(note.createdAt).toLocaleString();

    noteCard.innerHTML = `
      <div class="note-item-header">
        <h4>${note.isPinned ? '📌 ' : ''}${escapeHtml(note.title)}</h4>
        <button class="btn btn-danger btn-xs" onclick="deleteNote('${note._id}', '${escapeHtml(note.title)}')">Delete</button>
      </div>
      <p>${escapeHtml(note.content)}</p>
      ${tagsHtml ? `<div class="note-tags">${tagsHtml}</div>` : ''}
      <div class="note-footer">
        <span>Owner: ${note.user?.username || 'You'}</span>
        <span>${formattedDate}</span>
      </div>
    `;
    notesList.appendChild(noteCard);
  });
}

// Create Note
createNoteForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentToken) return alert('Please log in first.');

  const title = document.getElementById('noteTitle').value.trim();
  const content = document.getElementById('noteContent').value.trim();
  const rawTags = document.getElementById('noteTags').value;
  const isPinned = document.getElementById('notePinned').checked;

  const tags = rawTags ? rawTags.split(',').map((t) => t.trim()).filter(Boolean) : [];

  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${currentToken}`
      },
      body: JSON.stringify({ title, content, tags, isPinned })
    });
    const data = await res.json();

    if (!res.ok) {
      return alert(data.message || 'Failed to create note.');
    }

    createNoteForm.reset();
    logEvent('note', `Note Created: "${data.data.note.title}"`);
    fetchNotes();
  } catch (err) {
    alert('Network error creating note.');
  }
});

// Delete Note
window.deleteNote = async (noteId, noteTitle) => {
  if (!confirm(`Are you sure you want to delete "${noteTitle}"?`)) return;

  try {
    const res = await fetch(`/api/notes/${noteId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${currentToken}` }
    });
    const data = await res.json();

    if (!res.ok) {
      logEvent('security', `Delete Failed: ${data.message}`);
      return alert(data.message || 'Delete note failed.');
    }

    logEvent('note', `Note Deleted: "${noteTitle}"`);
    fetchNotes();
  } catch (err) {
    alert('Network error deleting note.');
  }
};

// ==========================================
// Socket.IO Real-Time Chat Functionality
// ==========================================

function initSocketConnection() {
  if (socket) {
    socket.disconnect();
  }

  // Connect to Socket.IO with JWT token in the handshake auth object
  socket = io({
    auth: {
      token: currentToken
    }
  });

  socket.on('connect', () => {
    socketIndicator.className = 'socket-indicator connected';
    socketStatusText.textContent = `Connected (ID: ${socket.id.substring(0, 6)}...)`;
    logEvent('chat', `Socket.IO Handshake Verified with JWT: Connected as ${currentUser.username}`);
  });

  socket.on('connect_error', (err) => {
    socketIndicator.className = 'socket-indicator';
    socketStatusText.textContent = 'Auth Failed';
    logEvent('security', `Socket.IO Handshake Error: ${err.message}`);
  });

  socket.on('disconnect', () => {
    socketIndicator.className = 'socket-indicator';
    socketStatusText.textContent = 'Disconnected';
  });

  // Handle incoming chat message
  socket.on('receive_message', (msg) => {
    appendChatMessage(msg);
  });

  // Handle room notifications (joined/left)
  socket.on('room_notification', (notif) => {
    appendSystemMessage(notif.message);
  });

  // Handle typing indicator
  socket.on('user_typing', ({ username, isTyping, room }) => {
    if (isTyping && room === chatRoomSelect.value) {
      typingIndicator.textContent = `${username} is typing...`;
    } else {
      typingIndicator.textContent = '';
    }
  });

  // Handle Note Sync via EventEmitter -> Socket.IO Bridge
  socket.on('note_sync', (syncData) => {
    logEvent('note', `[Socket Sync] Note ${syncData.action} in real-time`);
    fetchNotes();
  });
}

function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  socketIndicator.className = 'socket-indicator';
  socketStatusText.textContent = 'Disconnected';
}

// Room Selection Change
chatRoomSelect.addEventListener('change', () => {
  const newRoom = chatRoomSelect.value;
  if (socket && socket.connected) {
    socket.emit('join_room', { room: newRoom });
    appendSystemMessage(`You switched to #${newRoom}`);
  }
});

// Chat Form Submit (Send Message)
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text || !socket || !socket.connected) return;

  const room = chatRoomSelect.value;
  socket.emit('send_message', { room, message: text });
  socket.emit('typing', { room, isTyping: false });

  chatInput.value = '';
  chatInput.focus();
});

// Chat Typing Event Listener
chatInput.addEventListener('input', () => {
  if (!socket || !socket.connected) return;
  const room = chatRoomSelect.value;

  socket.emit('typing', { room, isTyping: true });

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    socket.emit('typing', { room, isTyping: false });
  }, 1200);
});

// Append Message to Chat Window
function appendChatMessage(msg) {
  const isMine = currentUser && (msg.senderId === currentUser.id || msg.sender === currentUser.username);
  const div = document.createElement('div');
  div.className = `chat-msg ${isMine ? 'mine' : ''}`;

  const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  div.innerHTML = `
    <div class="chat-msg-header">
      <span class="sender-name">${escapeHtml(msg.sender)} <small>[${escapeHtml(msg.role)}]</small></span>
      <span>${timeStr}</span>
    </div>
    <div class="chat-msg-text">${escapeHtml(msg.message)}</div>
  `;

  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'chat-system-msg';
  div.textContent = `ℹ️ ${text}`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Clear Logs
clearLogsBtn.addEventListener('click', () => {
  eventStreamBox.innerHTML = '';
});

// XSS Sanitizer
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Initialize on Load
updateAuthState();
