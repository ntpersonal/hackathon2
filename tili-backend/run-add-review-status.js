const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
  let connection;
  
  try {
    // Create connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'tili_db',
      multipleStatements: true
    });

    console.log('✓ Connected to database');

    // Read migration file
    const migrationPath = path.join(__dirname, 'migrations', 'add_review_status_to_tasks.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    console.log('Running migration: add_review_status_to_tasks.sql');
    
    // Execute migration
    await connection.query(sql);
    
    console.log('✓ Migration completed successfully!');
    console.log('✓ Added "review" status to tasks table');
    console.log('\nTask statuses are now: not_started, in_progress, review, completed, blocked');

  } catch (error) {
    console.error('✗ Migration failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n✓ Database connection closed');
    }
  }
}

runMigration();
