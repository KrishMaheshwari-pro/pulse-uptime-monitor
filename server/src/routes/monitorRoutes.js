const express = require('express');
const { body, param } = require('express-validator');
const controller = require('../controllers/monitorController');
const validate = require('../middleware/validate');

const router = express.Router();

// Shared validation rules for creating / updating a monitor.
const monitorBodyRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('url')
    .trim()
    .notEmpty()
    .withMessage('URL is required')
    .isURL({ require_protocol: true })
    .withMessage('URL must start with http:// or https://'),
  body('intervalSeconds')
    .optional()
    .isInt({ min: 10, max: 86400 })
    .withMessage('Interval must be between 10 and 86400 seconds'),
];

const idRule = param('id').isMongoId().withMessage('Invalid monitor id');

router.get('/', controller.listMonitors);
router.get('/summary', controller.getSummary); // must come before '/:id'
router.post('/', monitorBodyRules, validate, controller.createMonitor);
router.get('/:id', idRule, validate, controller.getMonitor);
router.post('/:id/check', idRule, validate, controller.runCheckNow);
router.put('/:id', idRule, monitorBodyRules, validate, controller.updateMonitor);
router.patch('/:id/toggle', idRule, validate, controller.togglePause);
router.delete('/:id', idRule, validate, controller.deleteMonitor);

module.exports = router;
