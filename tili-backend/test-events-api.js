const db = require('./models');
const eventController = require('./controllers/eventController');

async function testEventsAPI() {
  try {
    console.log('Testing getAllEvents controller...');
    
    // Mock request and response objects
    const req = {
      user: {
        id: 1,
        role: 'admin'
      },
      query: {}
    };
    
    const res = {
      json: (data) => {
        console.log('✅ Response:', JSON.stringify(data, null, 2));
      },
      status: (code) => {
        console.log(`Status: ${code}`);
        return res;
      }
    };
    
    await eventController.getAllEvents(req, res);
    
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testEventsAPI();
