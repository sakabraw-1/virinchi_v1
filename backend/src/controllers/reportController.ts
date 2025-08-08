import { Request, Response, NextFunction } from 'express';
import Report, { IReport } from '../models/Report';
import Equipment from '../models/Equipment';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import aiService from '../services/aiService';

// @desc    Get all reports for user
// @route   GET /api/reports
// @access  Private
export const getReports = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  const { status, page = 1, limit = 10 } = req.query;

  const query: any = { createdBy: user._id };
  if (status) {
    query.status = status;
  }

  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  const reports = await Report.find(query)
    .populate('equipmentIds', 'name manufacturer modelNumber')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string))
    .skip(skip);

  const total = await Report.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      reports,
      pagination: {
        current: parseInt(page as string),
        total: Math.ceil(total / parseInt(limit as string)),
        count: reports.length,
        totalRecords: total
      }
    }
  });
});

// @desc    Get available report templates
// @route   GET /api/reports/templates
// @access  Private
export const getTemplates = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  // In a real application, these would come from a database or configuration
  const templates = [
    {
      id: 'standard',
      name: 'Standard Equipment Report',
      description: 'Comprehensive equipment analysis with technical specifications',
      sections: ['executive_summary', 'equipment_overview', 'technical_specs', 'performance', 'compliance', 'cost_analysis', 'recommendations']
    },
    {
      id: 'technical',
      name: 'Technical Specification Report',
      description: 'Detailed technical analysis for engineering teams',
      sections: ['technical_specs', 'performance', 'compliance', 'installation', 'maintenance']
    },
    {
      id: 'comparative',
      name: 'Comparative Analysis Report',
      description: 'Side-by-side comparison of multiple equipment options',
      sections: ['comparison_matrix', 'performance_comparison', 'cost_comparison', 'recommendations']
    },
    {
      id: 'procurement',
      name: 'Procurement Report',
      description: 'Purchasing-focused report with vendor and cost information',
      sections: ['executive_summary', 'equipment_overview', 'vendor_analysis', 'cost_analysis', 'procurement_recommendations']
    }
  ];

  res.status(200).json({
    success: true,
    data: templates
  });
});

// @desc    Get report by ID
// @route   GET /api/reports/:id
// @access  Private
export const getReport = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  const report = await Report.findOne({
    _id: req.params.id,
    $or: [
      { createdBy: user._id },
      { 'sharing.sharedWith.userId': user._id },
      { 'sharing.isPublic': true }
    ]
  })
    .populate('equipmentIds')
    .populate('createdBy', 'name email')
    .populate('updatedBy', 'name email');

  if (!report) {
    return next(createError('Report not found or access denied', 404));
  }

  res.status(200).json({
    success: true,
    data: report
  });
});

// @desc    Create new report
// @route   POST /api/reports
// @access  Private
export const createReport = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  const { title, description, templateId, equipmentIds, customPrompt } = req.body;

  // Validate equipment IDs
  if (equipmentIds && equipmentIds.length > 0) {
    const existingEquipment = await Equipment.find({ _id: { $in: equipmentIds } });
    if (existingEquipment.length !== equipmentIds.length) {
      return next(createError('One or more equipment IDs are invalid', 400));
    }
  }

  let reportContent = '';
  let aiGenerated = false;

  // Generate report content using AI if equipment is provided
  if (equipmentIds && equipmentIds.length > 0) {
    try {
      const equipment = await Equipment.find({ _id: { $in: equipmentIds } });
      reportContent = await aiService.generateReport({
        equipmentIds,
        templateId: templateId || 'standard',
        customPrompt
      }, equipment);
      aiGenerated = true;
    } catch (error) {
      logger.warn('AI report generation failed, creating empty report', error);
    }
  }

  // Create report
  const reportData = {
    title,
    description,
    templateId: templateId || 'standard',
    equipmentIds: equipmentIds || [],
    content: {
      sections: aiGenerated ? [
        {
          sectionId: 'ai_generated',
          title: 'AI Generated Content',
          content: reportContent
        }
      ] : [],
      metadata: new Map()
    },
    generatedContent: {
      aiGenerated,
      prompt: customPrompt,
      confidence: aiGenerated ? 0.8 : 0
    },
    createdBy: user._id,
    updatedBy: user._id
  };

  const report = await Report.create(reportData);

  logger.info('Report created', { reportId: report._id, createdBy: user._id });

  res.status(201).json({
    success: true,
    message: 'Report created successfully',
    data: report
  });
});

// @desc    Update report
// @route   PUT /api/reports/:id
// @access  Private
export const updateReport = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  let report = await Report.findOne({
    _id: req.params.id,
    $or: [
      { createdBy: user._id },
      { 'sharing.sharedWith': { $elemMatch: { userId: user._id, permission: 'edit' } } }
    ]
  });

  if (!report) {
    return next(createError('Report not found or access denied', 404));
  }

  // Increment version if content changed
  if (req.body.content) {
    req.body.version = (report.version || 1) + 1;
  }

  req.body.updatedBy = user._id;

  report = await Report.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  logger.info('Report updated', { reportId: report!._id, updatedBy: user._id });

  res.status(200).json({
    success: true,
    message: 'Report updated successfully',
    data: report
  });
});

// @desc    Delete report
// @route   DELETE /api/reports/:id
// @access  Private
export const deleteReport = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  const report = await Report.findOne({
    _id: req.params.id,
    createdBy: user._id
  });

  if (!report) {
    return next(createError('Report not found or access denied', 404));
  }

  await Report.findByIdAndDelete(req.params.id);

  logger.info('Report deleted', { reportId: req.params.id, deletedBy: user._id });

  res.status(200).json({
    success: true,
    message: 'Report deleted successfully'
  });
});

// @desc    Generate PDF of report
// @route   GET /api/reports/:id/pdf
// @access  Private
export const generatePDF = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user!;
  
  const report = await Report.findOne({
    _id: req.params.id,
    $or: [
      { createdBy: user._id },
      { 'sharing.sharedWith.userId': user._id },
      { 'sharing.isPublic': true }
    ]
  });

  if (!report) {
    return next(createError('Report not found or access denied', 404));
  }

  // TODO: Implement PDF generation using puppeteer or similar
  // For now, return a placeholder response
  
  logger.info('PDF generation requested', { reportId: req.params.id, requestedBy: user._id });

  res.status(200).json({
    success: true,
    message: 'PDF generation feature coming soon',
    data: {
      report,
      downloadUrl: `/reports/${req.params.id}/download/pdf` // Placeholder
    }
  });
});
