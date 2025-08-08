import { Request, Response, NextFunction } from 'express';
import Equipment, { IEquipment } from '../models/Equipment';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import aiService from '../services/aiService';

// @desc    Search equipment using AI
// @route   GET /api/equipment/search
// @access  Private
export const searchEquipment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { query, category, subcategory, manufacturer, limit = 10, page = 1 } = req.query;

  if (!query) {
    return next(createError('Search query is required', 400));
  }

  try {
    // Use AI service to search for equipment
    const aiResults = await aiService.searchEquipment({
      query: query as string,
      category: category as string,
      subcategory: subcategory as string,
      manufacturer: manufacturer as string
    });

    // Also search in existing database
    const dbQuery: any = {};
    if (category) dbQuery.category = new RegExp(category as string, 'i');
    if (subcategory) dbQuery.subcategory = new RegExp(subcategory as string, 'i');
    if (manufacturer) dbQuery.manufacturer = new RegExp(manufacturer as string, 'i');
    
    // Text search
    if (query) {
      dbQuery.$text = { $search: query as string };
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    
    const dbResults = await Equipment.find(dbQuery)
      .populate('createdBy', 'name email')
      .limit(parseInt(limit as string))
      .skip(skip)
      .sort({ 'researchMetadata.confidence': -1, createdAt: -1 });

    const total = await Equipment.countDocuments(dbQuery);

    logger.info('Equipment search completed', { 
      query, 
      aiResultsCount: aiResults.equipment.length,
      dbResultsCount: dbResults.length 
    });

    res.status(200).json({
      success: true,
      data: {
        aiResults: aiResults.equipment,
        dbResults,
        pagination: {
          current: parseInt(page as string),
          total: Math.ceil(total / parseInt(limit as string)),
          count: dbResults.length,
          totalRecords: total
        },
        aiMetadata: {
          confidence: aiResults.confidence,
          sources: aiResults.sources,
          researchNotes: aiResults.researchNotes
        }
      }
    });
  } catch (error) {
    logger.error('Equipment search failed', error);
    return next(createError('Equipment search failed', 500));
  }
});

// @desc    Get equipment by ID
// @route   GET /api/equipment/:id
// @access  Private
export const getEquipment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const equipment = await Equipment.findById(req.params.id)
    .populate('createdBy', 'name email role')
    .populate('updatedBy', 'name email role');

  if (!equipment) {
    return next(createError('Equipment not found', 404));
  }

  res.status(200).json({
    success: true,
    data: equipment
  });
});

// @desc    Create new equipment entry
// @route   POST /api/equipment
// @access  Private (Engineers/Architects)
export const createEquipment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  // Add user information
  req.body.createdBy = user._id;
  req.body.updatedBy = user._id;
  req.body.researchMetadata = {
    ...req.body.researchMetadata,
    researchedBy: user._id,
    lastResearched: new Date()
  };

  const equipment = await Equipment.create(req.body);

  logger.info('Equipment created', { equipmentId: equipment._id, createdBy: user._id });

  res.status(201).json({
    success: true,
    message: 'Equipment created successfully',
    data: equipment
  });
});

// @desc    Update equipment
// @route   PUT /api/equipment/:id
// @access  Private (Engineers/Architects)
export const updateEquipment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  let equipment = await Equipment.findById(req.params.id);

  if (!equipment) {
    return next(createError('Equipment not found', 404));
  }

  // Add updated by information
  req.body.updatedBy = user._id;

  equipment = await Equipment.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  logger.info('Equipment updated', { equipmentId: equipment!._id, updatedBy: user._id });

  res.status(200).json({
    success: true,
    message: 'Equipment updated successfully',
    data: equipment
  });
});

// @desc    Delete equipment
// @route   DELETE /api/equipment/:id
// @access  Private (Architects only)
export const deleteEquipment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  const equipment = await Equipment.findById(req.params.id);

  if (!equipment) {
    return next(createError('Equipment not found', 404));
  }

  await Equipment.findByIdAndDelete(req.params.id);

  logger.info('Equipment deleted', { equipmentId: req.params.id, deletedBy: user._id });

  res.status(200).json({
    success: true,
    message: 'Equipment deleted successfully'
  });
});

// @desc    Generate equipment report
// @route   POST /api/equipment/:id/report
// @access  Private
export const generateEquipmentReport = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { templateId, customPrompt } = req.body;
  
  const equipment = await Equipment.findById(req.params.id);

  if (!equipment) {
    return next(createError('Equipment not found', 404));
  }

  try {
    const reportContent = await aiService.generateReport({
      equipmentIds: [req.params.id],
      templateId: templateId || 'standard',
      customPrompt
    }, [equipment]);

    logger.info('Equipment report generated', { equipmentId: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Report generated successfully',
      data: {
        content: reportContent,
        equipment: equipment,
        generatedAt: new Date()
      }
    });
  } catch (error) {
    logger.error('Report generation failed', error);
    return next(createError('Failed to generate report', 500));
  }
});

// @desc    Generate CAD drawing
// @route   POST /api/equipment/:id/cad
// @access  Private
export const generateCAD = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { drawingType = '2D', style = 'technical' } = req.body;
  
  const equipment = await Equipment.findById(req.params.id);

  if (!equipment) {
    return next(createError('Equipment not found', 404));
  }

  try {
    const cadSpecs = await aiService.generateCADSpecs({
      equipmentId: req.params.id,
      specifications: equipment.specifications,
      drawingType: drawingType as '2D' | '3D',
      style
    }, equipment);

    // Update equipment with CAD data
    equipment.cadData = {
      fileId: `cad_${equipment._id}_${Date.now()}`,
      fileName: `${equipment.name.replace(/\s+/g, '_')}_${drawingType}.dwg`,
      filePath: `/cad/${equipment._id}/`,
      dimensions: cadSpecs.drawingSpecs.dimensions,
      metadata: new Map(Object.entries(cadSpecs.metadata))
    };

    await equipment.save();

    logger.info('CAD drawing generated', { equipmentId: req.params.id });

    res.status(200).json({
      success: true,
      message: 'CAD drawing generated successfully',
      data: {
        cadSpecs,
        equipment,
        generatedAt: new Date()
      }
    });
  } catch (error) {
    logger.error('CAD generation failed', error);
    return next(createError('Failed to generate CAD drawing', 500));
  }
});
