import { Request, Response, NextFunction } from 'express';
import User, { IUser } from '../models/User';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private
export const getUsers = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { role, company, page = 1, limit = 20 } = req.query;

  const query: any = { isActive: true };
  if (role) query.role = role;
  if (company) query.company = new RegExp(company as string, 'i');

  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  const users = await User.find(query)
    .select('-password')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string))
    .skip(skip);

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        current: parseInt(page as string),
        total: Math.ceil(total / parseInt(limit as string)),
        count: users.length,
        totalRecords: total
      }
    }
  });
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private
export const getUserStats = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const stats = await User.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        active: { $sum: { $cond: ['$isActive', 1, 0] } }
      }
    }
  ]);

  const totalUsers = await User.countDocuments();
  const activeUsers = await User.countDocuments({ isActive: true });
  const recentUsers = await User.countDocuments({
    createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
  });

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      activeUsers,
      recentUsers,
      roleDistribution: stats,
      inactiveUsers: totalUsers - activeUsers
    }
  });
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private
export const getUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return next(createError('User not found', 404));
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user (Admin or self)
// @route   PUT /api/users/:id
// @access  Private
export const updateUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const currentUser = req.user!;
  const targetUserId = req.params.id;

  // Check if user is updating themselves or if they're an admin
  if (currentUser._id.toString() !== targetUserId && currentUser.role !== 'admin') {
    return next(createError('Not authorized to update this user', 403));
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    return next(createError('User not found', 404));
  }

  // Prevent non-admins from changing role
  if (req.body.role && currentUser.role !== 'admin') {
    delete req.body.role;
  }

  // Prevent non-admins from changing isActive status
  if (req.body.isActive !== undefined && currentUser.role !== 'admin') {
    delete req.body.isActive;
  }

  const updatedUser = await User.findByIdAndUpdate(
    targetUserId,
    req.body,
    {
      new: true,
      runValidators: true
    }
  ).select('-password');

  logger.info('User updated', { 
    targetUserId, 
    updatedBy: currentUser._id,
    updatedFields: Object.keys(req.body)
  });

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: updatedUser
  });
});

// @desc    Delete user (Admin only)
// @route   DELETE /api/users/:id
// @access  Private
export const deleteUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const currentUser = req.user!;
  const targetUserId = req.params.id;

  // Prevent users from deleting themselves
  if (currentUser._id.toString() === targetUserId) {
    return next(createError('Cannot delete your own account', 400));
  }

  const user = await User.findById(targetUserId);

  if (!user) {
    return next(createError('User not found', 404));
  }

  // Soft delete by setting isActive to false
  await User.findByIdAndUpdate(targetUserId, { isActive: false });

  logger.info('User deleted (soft)', { 
    targetUserId, 
    deletedBy: currentUser._id 
  });

  res.status(200).json({
    success: true,
    message: 'User account deactivated successfully'
  });
});
