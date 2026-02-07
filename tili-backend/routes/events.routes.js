const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Get all events (with optional filters)
router.get('/', eventController.getAllEvents);

// Get upcoming events
router.get('/upcoming', eventController.getUpcomingEvents);

// Get single event
router.get('/:id', eventController.getEventById);

// Create event
router.post('/', eventController.createEvent);

// Update event
router.put('/:id', eventController.updateEvent);

// Delete event
router.delete('/:id', eventController.deleteEvent);

module.exports = router;
