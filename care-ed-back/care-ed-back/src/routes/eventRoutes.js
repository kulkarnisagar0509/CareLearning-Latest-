import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import eventController from '../controllers/eventController.js';
import { protect, superAdminOnly, editorOrAbove, optionalAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { DISPLAY_TIME_ZONES } from '../models/Event.js';
import { PROVINCES, CURRENT_STATUSES, INTERESTS } from '../models/EventRegistration.js';

const router = Router();

// Stricter limit on the public registration form
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip,
  message: { success: false, error: 'Too many registration attempts. Please try again in a few minutes.' }
});

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Full name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('phone').trim().notEmpty().withMessage('Phone number is required')
    .isLength({ max: 30 }).withMessage('Phone cannot exceed 30 characters')
    .matches(/^[0-9+()\-.\s]{7,}$/).withMessage('Please provide a valid phone number'),
  body('province').optional({ values: 'falsy' }).isIn(PROVINCES).withMessage('Invalid province'),
  body('currentStatus').optional({ values: 'falsy' }).isIn(CURRENT_STATUSES).withMessage('Invalid status'),
  body('interests').optional().isArray({ max: INTERESTS.length }).withMessage('Invalid interests'),
  body('interests.*').isIn(INTERESTS).withMessage('Invalid interest'),
  body('questions').optional().trim().isLength({ max: 2000 }).withMessage('Questions cannot exceed 2000 characters'),
  body('consent').custom((v) => v === true || v === 'true').withMessage('Please agree to be contacted about this session')
];

const urlOrPath = (value) => !value || /^\/[^\s]*$/.test(value) || /^https?:\/\/[^\s]+$/i.test(value);

const eventValidation = (isUpdate) => {
  const req = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    req(body('title')).trim().notEmpty().withMessage('Title is required'),
    req(body('slug')).trim().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .withMessage('Slug may only contain lowercase letters, numbers and dashes'),
    req(body('startAt')).isISO8601().withMessage('Valid start date/time is required'),
    req(body('endAt')).isISO8601().withMessage('Valid end date/time is required'),
    body('primaryTimeZone').optional().isIn(Object.keys(DISPLAY_TIME_ZONES)).withMessage('Invalid time zone'),
    body('displayTimeZones').optional().isArray(),
    body('displayTimeZones.*').isIn(Object.keys(DISPLAY_TIME_ZONES)).withMessage('Invalid time zone'),
    body('topics').optional().isArray(),
    body('partners').optional().isArray({ max: 6 }),
    body('meetingLink').optional({ values: 'falsy' }).trim()
      .isURL({ protocols: ['https'], require_protocol: true }).withMessage('Meeting link must be a full https:// URL'),
    body('closedButtonLink').optional().trim().custom(urlOrPath).withMessage('Button link must be a /path or https:// URL'),
    body('contactEmail').optional({ values: 'falsy' }).trim().isEmail().withMessage('Invalid contact email'),
    body('notifyRecipients').optional().isArray(),
    body('notifyRecipients.*').trim().isEmail().withMessage('Invalid notification email'),
    body('reminderHours').optional().isArray({ max: 5 }),
    body('displaySnapshot').optional().isObject(),
    body('displaySnapshot.times').optional().isArray({ max: 10 }),
    body('status').optional().isIn(['draft', 'published']),
    body('featuredOnHome').optional().isBoolean(),
    body('registrationOpen').optional().isBoolean()
  ];
};

// ---------- Public ----------
router.get('/featured', eventController.getFeaturedEvent);
// Logged-in admins can preview drafts
router.get('/slug/:slug', optionalAuth, eventController.getEventBySlug);
router.get('/slug/:slug/calendar.ics', eventController.getEventCalendar);
router.post('/slug/:slug/register', registerLimiter, registerValidation, validate, eventController.registerForEvent);

// ---------- Admin ----------
router.get('/', protect, eventController.listEvents);
router.post('/', protect, editorOrAbove, eventValidation(false), validate, eventController.createEvent);
router.put('/registrations/:regId/status', protect, editorOrAbove,
  body('status').isIn(['registered', 'cancelled']).withMessage('Invalid status'), validate,
  eventController.updateRegistrationStatus);
router.delete('/registrations/:regId', protect, superAdminOnly, eventController.deleteRegistration);
router.get('/:id', protect, eventController.getEvent);
router.put('/:id', protect, editorOrAbove, eventValidation(true), validate, eventController.updateEvent);
router.delete('/:id', protect, superAdminOnly, eventController.deleteEvent);
router.get('/:id/registrations', protect, eventController.getRegistrations);
router.post('/:id/test-email', protect, editorOrAbove,
  body('to').trim().isEmail().withMessage('Enter a valid email to send the test to'),
  body('type').optional().isIn(['confirmation', 'reminder']), validate,
  eventController.testEventEmail);

export default router;
