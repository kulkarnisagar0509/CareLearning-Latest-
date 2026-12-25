import { Router } from 'express';
import { body } from 'express-validator';
import emailSettingsController from '../controllers/emailSettingsController.js';
import { protect, superAdminOnly } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// Validation rules
const emailSettingsValidation = [
  body('enabled').optional().isBoolean().withMessage('Enabled must be true or false'),
  body('host').optional().trim().isLength({ max: 255 }).withMessage('Host cannot exceed 255 characters'),
  body('port').optional().isInt({ min: 1, max: 65535 }).withMessage('Port must be between 1 and 65535'),
  body('secure').optional().isBoolean().withMessage('Secure must be true or false'),
  body('username').optional().trim().isLength({ max: 255 }).withMessage('Username cannot exceed 255 characters'),
  body('password').optional().isLength({ max: 500 }).withMessage('Password is too long'),
  body('fromName').optional().trim().isLength({ max: 100 }).withMessage('From name cannot exceed 100 characters'),
  body('fromEmail').optional().trim().isLength({ max: 255 }).withMessage('From email cannot exceed 255 characters'),
  body('notifyOnContact').optional().isBoolean(),
  body('notifyOnApplication').optional().isBoolean()
];

// SMTP credentials are sensitive, so only super admins can view or change them
router.get('/email', protect, superAdminOnly, emailSettingsController.getEmailSettings);
router.put('/email', protect, superAdminOnly, emailSettingsValidation, validate, emailSettingsController.updateEmailSettings);
router.post('/email/test', protect, superAdminOnly, emailSettingsValidation, validate, emailSettingsController.testEmailSettings);

export default router;
