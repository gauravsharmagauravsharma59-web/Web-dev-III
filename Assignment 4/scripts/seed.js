const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const User = require('../models/User');
const Note = require('../models/Note');
const AuditLog = require('../models/AuditLog');

const seedData = async () => {
  try {
    console.log('🔄 Connecting to MongoDB for seeding...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB.');

    console.log('🧹 Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Note.deleteMany({}),
      AuditLog.deleteMany({})
    ]);

    console.log('👤 Creating users with bcrypt-hashed passwords...');
    // Note: User.create triggers the pre('save') hook to hash passwords with bcrypt
    const [admin, alice, bob] = await Promise.all([
      User.create({
        username: 'admin',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin'
      }),
      User.create({
        username: 'alice',
        email: 'alice@example.com',
        password: 'password123',
        role: 'user'
      }),
      User.create({
        username: 'bob',
        email: 'bob@example.com',
        password: 'password123',
        role: 'user'
      })
    ]);

    console.log(`✅ Created ${3} users:`);
    console.log(`   - admin: [role: admin] (email: admin@example.com, pass: admin123)`);
    console.log(`   - alice: [role: user]  (email: alice@example.com, pass: password123)`);
    console.log(`   - bob:   [role: user]  (email: bob@example.com, pass: password123)`);

    console.log('📝 Creating sample notes...');
    const notes = await Note.create([
      {
        title: 'Web Dev III Unit 4 Notes',
        content: 'Topics covered: JWT Authentication, bcrypt password hashing, RBAC, and Socket.IO bidirectional chat.',
        tags: ['webdev', 'unit4', 'jwt'],
        isPinned: true,
        user: alice._id
      },
      {
        title: 'Alice Private Project Keys',
        content: 'Confidential project API credentials and private development tokens.',
        tags: ['security', 'private'],
        isPinned: false,
        user: alice._id
      },
      {
        title: 'Bob Grocery & Study List',
        content: 'Buy coffee beans, study WebSocket handshakes, and review role-based access control.',
        tags: ['study', 'personal'],
        isPinned: true,
        user: bob._id
      }
    ]);

    console.log(`✅ Seeded ${notes.length} notes.`);

    console.log('⚡ Initializing initial Audit Log entry...');
    await AuditLog.create({
      eventType: 'SYSTEM_SEEDED',
      username: 'system',
      action: 'Database initialized with seed data',
      metadata: { usersCount: 3, notesCount: notes.length },
      ipAddress: '127.0.0.1'
    });

    console.log('🎉 Seeding successfully completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seedData();
