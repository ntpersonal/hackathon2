const db = require('./models');

async function testEvents() {
  try {
    console.log('Testing database connection...');
    await db.testConnection();
    
    console.log('\nTesting Event model...');
    const events = await db.Event.findAll({
      include: [
        {
          model: db.User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: db.Team,
          as: 'team',
          attributes: ['id', 'name'],
          required: false
        },
        {
          model: db.Project,
          as: 'project',
          attributes: ['id', 'name'],
          required: false
        }
      ]
    });
    
    console.log(`Found ${events.length} events`);
    console.log('✅ Event model is working correctly!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testEvents();
