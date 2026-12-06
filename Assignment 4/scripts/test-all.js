const http = require('http');
const ioClient = require('socket.io-client');
const dotenv = require('dotenv');
dotenv.config();

const app = require('../app');
const connectDB = require('../config/db');
const initSocketIO = require('../config/socket');
const initEventListeners = require('../events/eventListeners');

const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// Test state
let server;
let io;
let aliceToken = null;
let adminToken = null;
let bobToken = null;
let aliceNoteId = null;

let passedTests = 0;
let totalTests = 0;

const assert = (condition, testName, details = '') => {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    console.error(`  ❌ [FAIL] ${testName} ${details ? `(${details})` : ''}`);
  }
};

const makeRequest = (path, method = 'GET', body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const headers = {
      'Accept': 'application/json'
    };

    if (body) {
      headers['Content-Type'] = 'application/json';
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(
      url,
      {
        method,
        headers
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => {
          rawData += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = JSON.parse(rawData);
          } catch (e) {
            json = { raw: rawData };
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: json
          });
        });
      }
    );

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

const runAllTests = async () => {
  console.log('\n================================================================');
  console.log('🧪 Starting Test Suite: Secure Connect & Communication Platform');
  console.log('================================================================\n');

  try {
    // 1. Connect DB and spin up server
    await connectDB();
    server = http.createServer(app);
    io = initSocketIO(server);
    initEventListeners(io);

    await new Promise((resolve) => server.listen(TEST_PORT, resolve));
    console.log(`🌐 Test server listening on ${BASE_URL}\n`);

    // -------------------------------------------------------------
    // MODULE 1: System Status
    // -------------------------------------------------------------
    console.log('📋 --- Module 0: System Health & Base Status ---');
    const statusRes = await makeRequest('/api/status');
    assert(statusRes.status === 200 && statusRes.body.status === 'online', 'GET /api/status returns 200 OK');

    // -------------------------------------------------------------
    // MODULE 2: Signup & Authentication (bcrypt & input validation)
    // -------------------------------------------------------------
    console.log('\n🔐 --- Module 1: Signup, bcrypt Password Hashing & Login ---');

    // Test: Validation failure on registration
    const invalidReg = await makeRequest('/api/auth/register', 'POST', {
      username: 'ab', // too short (<3)
      email: 'invalid-email',
      password: '123' // too short (<6)
    });
    assert(invalidReg.status === 400 && invalidReg.body.errors.length >= 3, 'POST /api/auth/register rejects invalid inputs (HTTP 400)');

    // Test: Register valid new user
    const testUserReg = await makeRequest('/api/auth/register', 'POST', {
      username: 'david_tester',
      email: 'david@example.com',
      password: 'mypassword123',
      role: 'user'
    });
    assert(
      testUserReg.status === 201 &&
      testUserReg.body.success === true &&
      testUserReg.body.data.token &&
      !testUserReg.body.data.user.password,
      'POST /api/auth/register creates user with JWT and excludes raw password'
    );

    // Test: Prevent duplicate username / email
    const dupReg = await makeRequest('/api/auth/register', 'POST', {
      username: 'david_tester',
      email: 'david@example.com',
      password: 'mypassword123'
    });
    assert(dupReg.status === 409, 'POST /api/auth/register prevents duplicate registrations (HTTP 409 Conflict)');

    // Test: Login invalid credentials
    const badLogin = await makeRequest('/api/auth/login', 'POST', {
      email: 'david@example.com',
      password: 'wrongpassword'
    });
    assert(badLogin.status === 401, 'POST /api/auth/login rejects incorrect password (HTTP 401)');

    // Test: Login Alice (standard user)
    const aliceLogin = await makeRequest('/api/auth/login', 'POST', {
      email: 'alice@example.com',
      password: 'password123'
    });
    assert(aliceLogin.status === 200 && aliceLogin.body.data.token, 'POST /api/auth/login authenticates Alice with bcrypt verification');
    aliceToken = aliceLogin.body.data.token;

    // Test: Login Admin
    const adminLogin = await makeRequest('/api/auth/login', 'POST', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    assert(adminLogin.status === 200 && adminLogin.body.data.user.role === 'admin', 'POST /api/auth/login authenticates Admin account');
    adminToken = adminLogin.body.data.token;

    // Test: Login Bob
    const bobLogin = await makeRequest('/api/auth/login', 'POST', {
      email: 'bob@example.com',
      password: 'password123'
    });
    assert(bobLogin.status === 200, 'POST /api/auth/login authenticates Bob account');
    bobToken = bobLogin.body.data.token;

    // -------------------------------------------------------------
    // MODULE 3: JWT Verification & Protected Profile Route
    // -------------------------------------------------------------
    console.log('\n🎟️ --- Module 2: JWT Verification & Profile Protection ---');

    const profileNoToken = await makeRequest('/api/auth/profile');
    assert(profileNoToken.status === 401, 'GET /api/auth/profile blocks unauthenticated request (HTTP 401)');

    const profileBadToken = await makeRequest('/api/auth/profile', 'GET', null, 'this.is.a.bad.token');
    assert(profileBadToken.status === 401, 'GET /api/auth/profile blocks forged/invalid JWT token (HTTP 401)');

    const profileValid = await makeRequest('/api/auth/profile', 'GET', null, aliceToken);
    assert(profileValid.status === 200 && profileValid.body.data.user.username === 'alice', 'GET /api/auth/profile returns user profile with valid Bearer JWT');

    // -------------------------------------------------------------
    // MODULE 4: Secure Notes API & Data Isolation (Fig 2)
    // -------------------------------------------------------------
    console.log('\n📝 --- Module 3: Secure Notes API (CRUD & Data Isolation) ---');

    // Expected Output Fig 2: Blocked without token
    const notesNoToken = await makeRequest('/api/notes');
    assert(notesNoToken.status === 401 && notesNoToken.body.success === false, 'GET /api/notes blocked without token (Matching Fig 2 - HTTP 401)');

    const createNoToken = await makeRequest('/api/notes', 'POST', { title: 'Secret', content: 'Secret' });
    assert(createNoToken.status === 401, 'POST /api/notes blocked without token (HTTP 401)');

    // Create note with Alice token
    const createAliceNote = await makeRequest('/api/notes', 'POST', {
      title: 'Alice Special Cryptographic Research',
      content: 'Detailed notes on HMAC, SHA-256, and AES-GCM cipher algorithms.',
      tags: ['crypto', 'security', 'lab4'],
      isPinned: true
    }, aliceToken);
    assert(createAliceNote.status === 201 && createAliceNote.body.data.note._id, 'POST /api/notes creates note for authenticated user (HTTP 201)');
    aliceNoteId = createAliceNote.body.data.note._id;

    // Read Alice's notes
    const getAliceNotes = await makeRequest('/api/notes', 'GET', null, aliceToken);
    assert(getAliceNotes.status === 200 && getAliceNotes.body.count > 0, 'GET /api/notes retrieves notes belonging to authenticated user');

    // Update Alice's note
    const updateAliceNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'PUT', {
      title: 'Alice Special Cryptographic Research [UPDATED]',
      content: 'Updated content with elliptic-curve cryptography notes.'
    }, aliceToken);
    assert(updateAliceNote.status === 200 && updateAliceNote.body.data.note.title.includes('[UPDATED]'), 'PUT /api/notes/:id updates note successfully');

    // Cross-user Data Isolation: Bob tries to access Alice's note
    const bobAccessAliceNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'GET', null, bobToken);
    assert(bobAccessAliceNote.status === 403, 'Cross-User Isolation: Bob is forbidden from reading Alice note (HTTP 403)');

    // Bob tries to edit Alice's note
    const bobEditAliceNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'PUT', {
      title: 'Tampered Note by Bob',
      content: 'I should not be able to edit this.'
    }, bobToken);
    assert(bobEditAliceNote.status === 403, 'Cross-User Isolation: Bob is forbidden from updating Alice note (HTTP 403)');

    // Bob tries to delete Alice's note
    const bobDeleteAliceNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'DELETE', null, bobToken);
    assert(bobDeleteAliceNote.status === 403, 'Cross-User Isolation: Bob is forbidden from deleting Alice note (HTTP 403)');

    // -------------------------------------------------------------
    // MODULE 5: Role-Based Access Control (RBAC)
    // -------------------------------------------------------------
    console.log('\n🛡️ --- Module 4: Role-Based Access Control (RBAC) ---');

    // Alice (role: 'user') tries to access admin endpoint
    const aliceAccessAdmin = await makeRequest('/api/admin/users', 'GET', null, aliceToken);
    assert(aliceAccessAdmin.status === 403, 'RBAC: Regular user Alice forbidden from /api/admin/users (HTTP 403)');

    const aliceAccessStats = await makeRequest('/api/admin/stats', 'GET', null, aliceToken);
    assert(aliceAccessStats.status === 403, 'RBAC: Regular user Alice forbidden from /api/admin/stats (HTTP 403)');

    // Admin (role: 'admin') accesses admin endpoint
    const adminAccessUsers = await makeRequest('/api/admin/users', 'GET', null, adminToken);
    assert(adminAccessUsers.status === 200 && adminAccessUsers.body.data.users.length >= 3, 'RBAC: Admin successfully accesses /api/admin/users (HTTP 200)');

    const adminAccessStats = await makeRequest('/api/admin/stats', 'GET', null, adminToken);
    assert(
      adminAccessStats.status === 200 &&
      adminAccessStats.body.data.counts.users > 0 &&
      adminAccessStats.body.data.counts.notes > 0,
      'RBAC: Admin successfully accesses /api/admin/stats (HTTP 200)'
    );

    const adminAccessAuditLogs = await makeRequest('/api/admin/audit-logs', 'GET', null, adminToken);
    assert(adminAccessAuditLogs.status === 200 && adminAccessAuditLogs.body.data.logs.length > 0, 'RBAC: Admin views system and security audit logs');

    // Admin privileges on notes: Admin can view and delete any note
    const adminAccessNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'GET', null, adminToken);
    assert(adminAccessNote.status === 200, 'RBAC: Admin has privilege to view any note');

    // -------------------------------------------------------------
    // MODULE 6: Real-Time Chat with Socket.IO & JWT Handshake
    // -------------------------------------------------------------
    console.log('\n💬 --- Module 5: Real-Time Chat & Socket.IO (Matching Fig 3) ---');

    // Test 1: Handshake without token fails
    const rejectedSocket = ioClient(BASE_URL, {
      transports: ['websocket'],
      auth: { token: '' }
    });

    const handshakeRejected = await new Promise((resolve) => {
      rejectedSocket.on('connect_error', (err) => {
        resolve(err.message.includes('Authentication error'));
        rejectedSocket.close();
      });
      setTimeout(() => resolve(false), 2000);
    });
    assert(handshakeRejected, 'Socket.IO handshake rejects unauthenticated connection');

    // Test 2: Handshake with Alice's JWT succeeds
    const aliceSocket = ioClient(BASE_URL, {
      transports: ['websocket'],
      auth: { token: aliceToken }
    });

    const aliceConnected = await new Promise((resolve) => {
      aliceSocket.on('connect', () => resolve(true));
      aliceSocket.on('connect_error', () => resolve(false));
      setTimeout(() => resolve(false), 2000);
    });
    assert(aliceConnected, 'Socket.IO handshake verifies Alice JWT and connects');

    // Test 3: Bob connects with Bob's JWT
    const bobSocket = ioClient(BASE_URL, {
      transports: ['websocket'],
      auth: { token: bobToken }
    });

    const bobConnected = await new Promise((resolve) => {
      bobSocket.on('connect', () => resolve(true));
      bobSocket.on('connect_error', () => resolve(false));
      setTimeout(() => resolve(false), 2000);
    });
    assert(bobConnected, 'Socket.IO handshake verifies Bob JWT and connects');

    // Test 4: Alice sends message, Bob receives it
    const testMessageReceived = await new Promise((resolve) => {
      bobSocket.on('receive_message', (msg) => {
        if (msg.sender === 'alice' && msg.message === 'Hello Bob! Real-time Socket.IO communication working!') {
          resolve(true);
        }
      });

      // Alice emits message to general room
      aliceSocket.emit('send_message', {
        room: 'general',
        message: 'Hello Bob! Real-time Socket.IO communication working!'
      });

      setTimeout(() => resolve(false), 3000);
    });
    assert(testMessageReceived, 'Real-time message broadcast and received across authenticated sockets');

    // Test 5: Typing indicator
    const typingReceived = await new Promise((resolve) => {
      bobSocket.on('user_typing', (data) => {
        if (data.username === 'alice' && data.isTyping === true) {
          resolve(true);
        }
      });

      aliceSocket.emit('typing', { room: 'general', isTyping: true });
      setTimeout(() => resolve(false), 2000);
    });
    assert(typingReceived, 'Typing indicators broadcasted to peers in room');

    // Clean up sockets
    aliceSocket.close();
    bobSocket.close();

    // -------------------------------------------------------------
    // Delete Alice's note
    // -------------------------------------------------------------
    const deleteAliceNote = await makeRequest(`/api/notes/${aliceNoteId}`, 'DELETE', null, aliceToken);
    assert(deleteAliceNote.status === 200, 'DELETE /api/notes/:id deletes note for owner');

    console.log('\n================================================================');
    console.log(`📊 Test Summary: ${passedTests} / ${totalTests} Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
    console.log('================================================================\n');

    server.close();
    process.exit(passedTests === totalTests ? 0 : 1);
  } catch (error) {
    console.error('💥 Test execution error:', error);
    if (server) server.close();
    process.exit(1);
  }
};

runAllTests();
