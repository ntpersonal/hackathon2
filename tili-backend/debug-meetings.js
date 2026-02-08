/**
 * Debug script to check meetings table and data
 * Run: node debug-meetings.js
 */

require('dotenv').config();
const db = require('./models');

const debugMeetings = async () => {
  try {
    console.log('🔍 Starting debug...\n');
    
    // Test connection
    await db.sequelize.authenticate();
    console.log('✅ Database connected\n');
    
    // Check if meetings table exists
    const [tables] = await db.sequelize.query("SHOW TABLES LIKE 'meetings'");
    if (tables.length === 0) {
      console.log('❌ meetings table does not exist!');
      console.log('Run: npm run dev (to create tables)');
      process.exit(1);
    }
    console.log('✅ meetings table exists\n');
    
    // Check table structure
    console.log('📋 Table structure:');
    const [columns] = await db.sequelize.query("DESCRIBE meetings");
    columns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type}) ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Key}`);
    });
    console.log('');
    
    // Check if roomName column exists
    const roomNameCol = columns.find(col => col.Field === 'roomName');
    if (!roomNameCol) {
      console.log('❌ roomName column is MISSING!');
      console.log('Fix: Run sync-database.js or restart backend');
      process.exit(1);
    }
    console.log('✅ roomName column exists\n');
    
    // Count meetings
    const count = await db.Meeting.count();
    console.log(`📊 Total meetings: ${count}\n`);
    
    // Get all meetings
    if (count > 0) {
      console.log('📝 Meetings in database:');
      const meetings = await db.Meeting.findAll({
        include: [
          {
            model: db.User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName'],
            required: false
          },
          {
            model: db.Project,
            as: 'project',
            attributes: ['id', 'name'],
            required: false
          }
        ],
        limit: 5
      });
      
      meetings.forEach(meeting => {
        console.log(`  - ID: ${meeting.id}`);
        console.log(`    Title: ${meeting.title}`);
        console.log(`    RoomName: ${meeting.roomName || 'NULL'}`);
        console.log(`    Status: ${meeting.status}`);
        console.log(`    Date: ${meeting.meetingDate}`);
        console.log(`    Creator: ${meeting.creator ? `${meeting.creator.firstName} ${meeting.creator.lastName}` : 'NULL'}`);
        console.log('');
      });
    } else {
      console.log('ℹ️  No meetings in database yet');
    }
    
    // Test creating a meeting
    console.log('🧪 Testing meeting creation...');
    const crypto = require('crypto');
    const testRoomName = `meeting-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    
    // Get first user for testing
    const firstUser = await db.User.findOne();
    if (!firstUser) {
      console.log('❌ No users found. Create a user first.');
      process.exit(1);
    }
    
    const testMeeting = await db.Meeting.create({
      title: 'Test Meeting',
      description: 'Debug test meeting',
      meetingDate: new Date(Date.now() + 86400000), // Tomorrow
      duration: 30,
      roomName: testRoomName,
      status: 'scheduled',
      createdBy: firstUser.id
    });
    
    console.log('✅ Test meeting created successfully!');
    console.log(`   ID: ${testMeeting.id}`);
    console.log(`   RoomName: ${testMeeting.roomName}`);
    
    // Clean up test meeting
    await testMeeting.destroy();
    console.log('✅ Test meeting deleted\n');
    
    console.log('✅ ========================================');
    console.log('✅ All checks passed!');
    console.log('✅ Your database is ready for meetings');
    console.log('✅ ========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
};

debugMeetings();
