const db = require('./models');

const testStats = async () => {
    try {
        await db.testConnection();
        console.log('DB Connected');

        const { User, Project, Meeting, Document, Log } = db;

        console.log('Models loaded:', {
            User: !!User,
            Project: !!Project,
            Meeting: !!Meeting,
            Document: !!Document,
            Log: !!Log
        });

        console.log('Counting Users...');
        const userCount = await User.count();
        console.log('Users:', userCount);

        console.log('Counting Active Projects...');
        try {
            const projectCount = await Project.count({ where: { status: 'active' } });
            console.log('Active Projects:', projectCount);
        } catch (e) {
            console.error('Error counting projects:', e.message);
        }

        console.log('Counting Meetings...');
        try {
            const meetingCount = await Meeting.count();
            console.log('Meetings:', meetingCount);
        } catch (e) {
            console.error('Error counting meetings:', e.message);
        }

        console.log('Counting Documents...');
        try {
            const docCount = await Document.count();
            console.log('Documents:', docCount);
        } catch (e) {
            console.error('Error counting docs:', e.message);
        }

        console.log('Fetching recent activity...');
        try {
            const logs = await Log.findAll({
                limit: 5,
                order: [['timestamp', 'DESC']],
                include: [
                    {
                        model: User,
                        as: 'performer', // This alias MUST match the association in models/index.js
                        attributes: ['id', 'firstName', 'lastName']
                    }
                ]
            });
            console.log('Logs fetched:', logs.length);
        } catch (e) {
            console.error('Error fetching logs:', e);
        }

        console.log('Done');
        process.exit(0);
    } catch (error) {
        console.error('Fatal error:', error);
        process.exit(1);
    }
};

testStats();
