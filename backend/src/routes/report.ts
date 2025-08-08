import express from 'express';
import {
  getReports,
  getReport,
  createReport,
  updateReport,
  deleteReport,
  generatePDF,
  getTemplates
} from '../controllers/reportController';
import { authenticate, authorize } from '../middleware/auth';

const router = express.Router();

// @route   GET /api/reports
// @desc    Get all reports for user
// @access  Private
router.get('/', authenticate, getReports);

// @route   GET /api/reports/templates
// @desc    Get available report templates
// @access  Private
router.get('/templates', authenticate, getTemplates);

// @route   GET /api/reports/:id
// @desc    Get report by ID
// @access  Private
router.get('/:id', authenticate, getReport);

// @route   POST /api/reports
// @desc    Create new report
// @access  Private
router.post('/', authenticate, createReport);

// @route   PUT /api/reports/:id
// @desc    Update report
// @access  Private
router.put('/:id', authenticate, updateReport);

// @route   DELETE /api/reports/:id
// @desc    Delete report
// @access  Private
router.delete('/:id', authenticate, deleteReport);

// @route   GET /api/reports/:id/pdf
// @desc    Generate PDF of report
// @access  Private
router.get('/:id/pdf', authenticate, generatePDF);

export default router;
