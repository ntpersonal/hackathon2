const db = require('../models');
const { Op } = require('sequelize');

const Event = db.Event;
const User = db.User;
const Team = db.Team;
const Project = db.Project;

// Get all events (with filters)
exports.getAllEvents = async (req, res) => {
  try {
    const { startDate, endDate, teamId, projectId } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    let whereClause = {};

    // Filter by date range if provided
    if (startDate && endDate) {
      whereClause.startDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    // Role-based filtering
    if (userRole === 'consultant') {
      // Membres can only see events they created or events for their teams
      try {
        const userTeams = await Team.findAll({
          include: [{
            model: User,
            as: 'members',
            where: { id: userId },
            through: { attributes: [] },
            required: true
          }]
        });
        
        const teamIds = userTeams.map(team => team.id);
        
        if (teamIds.length > 0) {
          whereClause[Op.or] = [
            { createdBy: userId },
            { teamId: { [Op.in]: teamIds } }
          ];
        } else {
          // If user has no teams, only show their own events
          whereClause.createdBy = userId;
        }
      } catch (teamError) {
        console.error('Error fetching user teams:', teamError);
        // Fallback: only show user's own events
        whereClause.createdBy = userId;
      }
    }

    // Additional filters
    if (teamId) {
      whereClause.teamId = teamId;
    }
    if (projectId) {
      whereClause.projectId = projectId;
    }

    const events = await Event.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Team,
          as: 'team',
          attributes: ['id', 'name']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        }
      ],
      order: [['startDate', 'ASC']]
    });

    res.json({
      success: true,
      data: { events }
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching events',
      error: error.message
    });
  }
};

// Get single event
exports.getEventById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const event = await Event.findByPk(id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Team,
          as: 'team',
          attributes: ['id', 'name']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        }
      ]
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check permissions for consultants
    if (userRole === 'consultant') {
      if (event.createdBy !== userId) {
        // Check if user is in the event's team
        if (event.teamId) {
          const isMember = await Team.findOne({
            where: { id: event.teamId },
            include: [{
              model: User,
              as: 'teamMembers',
              where: { id: userId },
              through: { attributes: [] }
            }]
          });

          if (!isMember) {
            return res.status(403).json({
              success: false,
              message: 'Access denied'
            });
          }
        } else {
          return res.status(403).json({
            success: false,
            message: 'Access denied'
          });
        }
      }
    }

    res.json({
      success: true,
      data: { event }
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching event',
      error: error.message
    });
  }
};

// Create event
exports.createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      startDate,
      endDate,
      allDay,
      color,
      location,
      eventType,
      teamId,
      projectId
    } = req.body;

    const userId = req.user.id;

    // Validation
    if (!title || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, start date, and end date are required'
      });
    }

    // Create event
    const event = await Event.create({
      title,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      allDay: allDay || false,
      color: color || '#1976d2',
      location,
      eventType: eventType || 'other',
      createdBy: userId,
      teamId: teamId || null,
      projectId: projectId || null
    });

    // Fetch the created event with associations
    const createdEvent = await Event.findByPk(event.id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Team,
          as: 'team',
          attributes: ['id', 'name']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: { event: createdEvent }
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating event',
      error: error.message
    });
  }
};

// Update event
exports.updateEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const event = await Event.findByPk(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Permission check
    // Admin can update any event
    // Project manager can update any event
    // Consultant can only update their own events
    if (userRole === 'consultant' && event.createdBy !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update events you created'
      });
    }

    const {
      title,
      description,
      startDate,
      endDate,
      allDay,
      color,
      location,
      eventType,
      teamId,
      projectId
    } = req.body;

    // Update event
    await event.update({
      title: title || event.title,
      description: description !== undefined ? description : event.description,
      startDate: startDate ? new Date(startDate) : event.startDate,
      endDate: endDate ? new Date(endDate) : event.endDate,
      allDay: allDay !== undefined ? allDay : event.allDay,
      color: color || event.color,
      location: location !== undefined ? location : event.location,
      eventType: eventType || event.eventType,
      teamId: teamId !== undefined ? teamId : event.teamId,
      projectId: projectId !== undefined ? projectId : event.projectId
    });

    // Fetch updated event with associations
    const updatedEvent = await Event.findByPk(id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Team,
          as: 'team',
          attributes: ['id', 'name']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        }
      ]
    });

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: { event: updatedEvent }
    });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating event',
      error: error.message
    });
  }
};

// Delete event
exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const event = await Event.findByPk(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Permission check
    // Admin can delete any event
    // Project manager can delete any event
    // Consultant cannot delete events
    if (userRole === 'consultant') {
      return res.status(403).json({
        success: false,
        message: 'Consultants cannot delete events'
      });
    }

    await event.destroy();

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting event',
      error: error.message
    });
  }
};

// Get upcoming events
exports.getUpcomingEvents = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const limit = parseInt(req.query.limit) || 5;

    let whereClause = {
      startDate: {
        [Op.gte]: new Date()
      }
    };

    // Role-based filtering
    if (userRole === 'consultant') {
      try {
        const userTeams = await Team.findAll({
          include: [{
            model: User,
            as: 'members',
            where: { id: userId },
            through: { attributes: [] },
            required: true
          }]
        });
        
        const teamIds = userTeams.map(team => team.id);
        
        if (teamIds.length > 0) {
          whereClause[Op.or] = [
            { createdBy: userId },
            { teamId: { [Op.in]: teamIds } }
          ];
        } else {
          // If user has no teams, only show their own events
          whereClause.createdBy = userId;
        }
      } catch (teamError) {
        console.error('Error fetching user teams:', teamError);
        // Fallback: only show user's own events
        whereClause.createdBy = userId;
      }
    }

    const events = await Event.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'email']
        },
        {
          model: Team,
          as: 'team',
          attributes: ['id', 'name']
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name']
        }
      ],
      order: [['startDate', 'ASC']],
      limit
    });

    res.json({
      success: true,
      data: { events }
    });
  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming events',
      error: error.message
    });
  }
};
