/**
 * Database Sync Script
 * Run this to sync the database with the latest model changes
 * Usage: node sync-database.js
 */

require('dotenv').config();
const db = require('./models');

const syncDatabase = async () => {
  try {
    console.log('🔄 Starting database synchronization...');
    
    // Test connection
    await db.sequelize.authenticate();
    console.log('✅ Database connection established');
    
    // Sync all models (alter: true will add missing columns)
    await db.sequelize.sync({ alter: true });
    console.log('✅ Database synchronized successfully');
    
    // Verify the roomName column exists
    const [results] = await db.sequelize.query(
      "SHOW COLUMNS FROM meetings LIKE 'roomName'"
    );
    
    if (results.length > 0) {
      console.log('✅ roomName column exists in meetings table');
    } else {
      console.log('⚠️  roomName column not found, trying to add it...');
      await db.sequelize.query(`
        ALTER TABLE meetings 
        ADD COLUMN roomName VARCHAR(255) NULL UNIQUE 
        COMMENT 'Unique room name for Jitsi Meet video conferencing'
      `);
      console.log('✅ roomName column added successfully');
    }
    
    // Verify the hostId column exists
    const [hostIdResults] = await db.sequelize.query(
      "SHOW COLUMNS FROM meetings LIKE 'hostId'"
    );
    
    if (hostIdResults.length > 0) {
      console.log('✅ hostId column exists in meetings table');
    } else {
      console.log('⚠️  hostId column not found, trying to add it...');
      await db.sequelize.query(`
        ALTER TABLE meetings 
        ADD COLUMN hostId INT(11) NULL
        COMMENT 'User designated as the meeting host/moderator'
      `);
      await db.sequelize.query(`
        ALTER TABLE meetings
        ADD CONSTRAINT fk_meetings_host
        FOREIGN KEY (hostId) REFERENCES users(id)
        ON DELETE SET NULL
      `);
      await db.sequelize.query(`
        UPDATE meetings SET hostId = createdBy WHERE hostId IS NULL
      `);
      console.log('✅ hostId column added successfully');
    }
    
    console.log('');
    console.log('✅ ========================================');
    console.log('✅ Database sync complete!');
    console.log('✅ You can now start the server');
    console.log('✅ ========================================');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error syncing database:', error);
    process.exit(1);
  }
};

syncDatabase();
