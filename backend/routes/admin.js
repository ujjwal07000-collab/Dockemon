import express from 'express';
import { authenticateToken, authorizeAdmin } from '../middleware/auth.js';
import { 
  getAllUsers, 
  createUser, 
  deleteUser,
  getRegistrationRequests,
  approveRegistrationRequest,
  rejectRegistrationRequest
} from '../controllers/adminController.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken, authorizeAdmin);

// Get all users
router.get('/users', getAllUsers);

// Get pending registration requests
router.get('/requests', getRegistrationRequests);

// Accept or reject pending registration requests
router.patch('/requests/:id/accept', approveRegistrationRequest);
router.delete('/requests/:id/reject', rejectRegistrationRequest);

// Create new user
router.post('/users', createUser);

// Delete user
router.delete('/users/:id', deleteUser);

export default router;
