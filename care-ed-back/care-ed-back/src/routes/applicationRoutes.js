import { Router } from 'express';
import { body } from 'express-validator';
import applicationController from '../controllers/applicationController.js';
import { protect, superAdminOnly, editorOrAbove } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { uploadApplicationDocs } from '../middlewares/upload.js';

const router = Router();

// Validation rules
const submitApplicationValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone cannot exceed 20 characters'),
  body('city')
    .optional()
    .trim()
    .isLength({ max: 120 })
    .withMessage('City cannot exceed 120 characters'),
  body('message')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Message cannot exceed 5000 characters'),
  body('programId')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Program ID cannot exceed 100 characters'),
  body('programTitle')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Program title cannot exceed 200 characters')
];

const updateStatusValidation = [
  body('status')
    .isIn(['new', 'read', 'responded', 'closed'])
    .withMessage('Invalid status')
];

const addNoteValidation = [
  body('note')
    .trim()
    .notEmpty()
    .withMessage('Note cannot be empty')
    .isLength({ max: 1000 })
    .withMessage('Note cannot exceed 1000 characters')
];

// Run multer and turn its errors (bad type, too large) into a 400 response
const handleDocUpload = (req, res, next) => {
  uploadApplicationDocs(req, res, (err) => {
    if (!err && req.fileValidationError) {
      return res.status(400).json({ success: false, error: req.fileValidationError });
    }
    if (!err) return next();
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Each document must be 10MB or smaller.'
      : err.message || 'File upload failed';
    return res.status(400).json({ success: false, error: message });
  });
};

// Public routes
router.post('/', submitApplicationValidation, validate, applicationController.submitApplication);
router.post('/full', handleDocUpload, applicationController.submitFullApplication);

// Protected routes
router.get('/', protect, applicationController.getApplications);
router.get('/stats', protect, applicationController.getStats);
router.get('/:id', protect, applicationController.getApplication);
router.get('/:id/sin', protect, superAdminOnly, applicationController.revealSin);
router.put('/:id/status', protect, editorOrAbove, updateStatusValidation, validate, applicationController.updateStatus);
router.post('/:id/notes', protect, editorOrAbove, addNoteValidation, validate, applicationController.addNote);
router.post('/bulk-status', protect, editorOrAbove, applicationController.bulkUpdateStatus);

// Super admin routes
router.delete('/:id', protect, superAdminOnly, applicationController.deleteApplication);

export default router;