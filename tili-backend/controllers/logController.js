const { Log, User } = require('../models');
const { Op } = require('sequelize');

/**
 * @desc    Get all logs (for admin)
 * @route   GET /api/logs
 * @access  Private (Admin only)
 */
const getLogs = async (req, res) => {
    try {
        const { page = 1, limit = 20, action, entityType, userId, search } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);
        const where = {};

        if (action) where.action = action;
        if (entityType) where.entityType = entityType;
        if (userId) where.performedBy = userId;

        if (search) {
            where[Op.or] = [
                { description: { [Op.like]: `%${search}%` } },
                { action: { [Op.like]: `%${search}%` } }
            ];
        }

        const { count, rows } = await Log.findAndCountAll({
            where,
            limit: parseInt(limit),
            offset,
            order: [['timestamp', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName', 'email', 'profilePicture']
                }
            ]
        });

        const totalPages = Math.ceil(count / parseInt(limit));

        res.json({
            success: true,
            data: {
                logs: rows,
                total: count,
                page: parseInt(page),
                totalPages,
                limit: parseInt(limit)
            }
        });

    } catch (error) {
        console.error('Error fetching logs:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching logs',
            error: error.message
        });
    }
};

/**
 * @desc    Get dashboard stats (for admin)
 * @route   GET /api/logs/stats
 * @access  Private (Admin only)
 */
const getStats = async (req, res) => {
    try {
        // This could also be in a dedicated 'statsController', but logs/activity is related
        const { User, Project, Meeting, Document } = require('../models');

        const [
            totalUsers,
            activeProjects,
            totalMeetings,
            totalDocuments
        ] = await Promise.all([
            User.count(),
            Project.count({ where: { status: 'active' } }),
            Meeting.count(),
            Document.count()
        ]);

        console.log('Stats fetched:', { totalUsers, activeProjects, totalMeetings, totalDocuments });

        // Get recent activity (last 5 logs)
        const recentActivity = await Log.findAll({
            limit: 5,
            order: [['timestamp', 'DESC']],
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'firstName', 'lastName']
                }
            ]
        });

        res.json({
            success: true,
            data: {
                counts: {
                    users: totalUsers,
                    activeProjects,
                    meetings: totalMeetings,
                    documents: totalDocuments
                },
                recentActivity
            }
        });

    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching stats',
            error: error.message
        });
    }
};

module.exports = {
    getLogs,
    getStats
};
