import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getProfile, updateProfile } from '../controllers/profileController.js';

const router = express.Router();

// Get user profile
router.get('/', authenticateToken, getProfile);

// Update user profile
router.patch('/', authenticateToken, updateProfile);

export default router;