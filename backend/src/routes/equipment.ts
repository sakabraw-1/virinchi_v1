import express from 'express';
import {
  searchEquipment,
  getEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  generateEquipmentReport,
  generateCAD
} from '../controllers/equipmentController';
import { authenticate, authorize } from '../middleware/auth';
import { validateEquipment } from '../middleware/validation';

const router = express.Router();

// @route   GET /api/equipment/search
// @desc    Search equipment using AI
// @access  Private
router.get('/search', authenticate, searchEquipment);

// @route   GET /api/equipment/:id
// @desc    Get equipment by ID
// @access  Private
router.get('/:id', authenticate, getEquipment);

// @route   POST /api/equipment
// @desc    Create new equipment entry
// @access  Private (Engineers/Architects)
router.post('/', authenticate, authorize(['engineer', 'architect']), validateEquipment, createEquipment);

// @route   PUT /api/equipment/:id
// @desc    Update equipment
// @access  Private (Engineers/Architects)
router.put('/:id', authenticate, authorize(['engineer', 'architect']), validateEquipment, updateEquipment);

// @route   DELETE /api/equipment/:id
// @desc    Delete equipment
// @access  Private (Architects only)
router.delete('/:id', authenticate, authorize(['architect']), deleteEquipment);

// @route   POST /api/equipment/:id/report
// @desc    Generate equipment report
// @access  Private
router.post('/:id/report', authenticate, generateEquipmentReport);

// @route   POST /api/equipment/:id/cad
// @desc    Generate CAD drawing
// @access  Private
router.post('/:id/cad', authenticate, generateCAD);

export default router;
