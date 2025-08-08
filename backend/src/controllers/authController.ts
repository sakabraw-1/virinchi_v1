import { Request, Response, NextFunction } from 'express';
import User, { IUser } from '../models/User';
import { generateToken } from '../middleware/auth';
import { createError, asyncHandler } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { name, email, password, role, company, department } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(createError('User with this email already exists', 400));
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role,
    company,
    department
  });

  // Generate token
  const token = generateToken((user._id as any).toString(), user.role);

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  logger.info('User registered successfully', { userId: user._id, email: user.email, role: user.role });

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt
      },
      token
    }
  });
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const { email, password } = req.body;

  // Check for user and include password for verification
  const user = await User.findOne({ email }).select('+password');
  
  if (!user) {
    return next(createError('Invalid credentials', 401));
  }

  // Check if user is active
  if (!user.isActive) {
    return next(createError('Account is deactivated. Please contact administrator.', 401));
  }

  // Check password
  const isMatch = await user.comparePassword(password);
  
  if (!isMatch) {
    logger.warn('Failed login attempt', { email, ip: req.ip });
    return next(createError('Invalid credentials', 401));
  }

  // Generate token
  const token = generateToken((user._id as any).toString(), user.role);

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  logger.info('User logged in successfully', { userId: user._id, email: user.email });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        department: user.department,
        isActive: user.isActive,
        lastLogin: user.lastLogin
      },
      token
    }
  });
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user as IUser;

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: user.company,
        department: user.department,
        avatar: user.avatar,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    }
  });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user as IUser;
  const { name, company, department, avatar } = req.body;

  // Fields that can be updated
  const updateFields: Partial<IUser> = {};
  
  if (name) updateFields.name = name;
  if (company !== undefined) updateFields.company = company;
  if (department !== undefined) updateFields.department = department;
  if (avatar !== undefined) updateFields.avatar = avatar;

  // Update user
  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    updateFields,
    {
      new: true,
      runValidators: true
    }
  ).select('-password');

  if (!updatedUser) {
    return next(createError('User not found', 404));
  }

  logger.info('User profile updated', { userId: user._id, updatedFields: Object.keys(updateFields) });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        company: updatedUser.company,
        department: updatedUser.department,
        avatar: updatedUser.avatar,
        isActive: updatedUser.isActive,
        lastLogin: updatedUser.lastLogin,
        createdAt: updatedUser.createdAt,
        updatedAt: updatedUser.updatedAt
      }
    }
  });
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user as IUser;
  const { currentPassword, newPassword } = req.body;

  // Validate input
  if (!currentPassword || !newPassword) {
    return next(createError('Current password and new password are required', 400));
  }

  if (newPassword.length < 6) {
    return next(createError('New password must be at least 6 characters long', 400));
  }

  // Get user with password
  const userWithPassword = await User.findById(user._id).select('+password');
  
  if (!userWithPassword) {
    return next(createError('User not found', 404));
  }

  // Check current password
  const isMatch = await userWithPassword.comparePassword(currentPassword);
  
  if (!isMatch) {
    return next(createError('Current password is incorrect', 400));
  }

  // Update password
  userWithPassword.password = newPassword;
  await userWithPassword.save();

  logger.info('User password changed', { userId: user._id });

  res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

// @desc    Logout user (client-side token removal)
// @route   POST /api/auth/logout
// @access  Private
export const logout = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const user = req.user as IUser;

  logger.info('User logged out', { userId: user._id });

  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
});
