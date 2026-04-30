import mongoose from 'mongoose';
import User from '../models/User.js';
import {
  createLocalUser,
  deleteLocalUser,
  findLocalUserById,
  listLocalRegistrationRequests,
  listLocalUsers,
  updateLocalUserStatus
} from '../config/db.js';

// Get all users
export const getAllUsers = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json(await listLocalUsers());
    }

    const users = await User.find({ status: { $ne: 'pending' } }).select('-password').sort({ createdAt: -1 });
    return res.json(users);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// Create new user
export const createUser = async (req, res) => {
  const { username, email, password, role, department } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email and password are required' });
  }

  if (!['admin', 'faculty', 'student'].includes(role)) {
    return res.status(400).json({ error: 'Role must be admin, faculty, or student' });
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      await createLocalUser({ username, email, password, role, department: department || 'General', status: 'active' });
      return res.status(201).json({ message: 'User created successfully' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'User email already exists' });
    }

    const user = new User({
      username,
      email,
      password,
      role,
      status: 'active',
      department: department || 'General'
    });

    await user.save();
    return res.status(201).json({ message: 'User created successfully' });
  } catch (error) {
    if (error.code === 11000 || error.code === 'DUPLICATE_USER') {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    return res.status(500).json({ error: 'Failed to create user' });
  }
};

// Get pending registration requests
export const getRegistrationRequests = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json(await listLocalRegistrationRequests());
    }

    const requests = await User.find({ status: 'pending' }).select('-password').sort({ createdAt: -1 });
    return res.json(requests);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch registration requests' });
  }
};

// Approve pending registration request
export const approveRegistrationRequest = async (req, res) => {
  const requestId = req.params.id;

  try {
    if (mongoose.connection.readyState !== 1) {
      const user = await updateLocalUserStatus(requestId, 'active');
      if (!user) {
        return res.status(404).json({ error: 'Registration request not found' });
      }
      return res.json({ message: 'Registration request approved', user });
    }

    const user = await User.findOneAndUpdate(
      { _id: requestId, status: 'pending' },
      { status: 'active' },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'Registration request not found' });
    }

    return res.json({ message: 'Registration request approved', user });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to approve registration request' });
  }
};

// Reject pending registration request
export const rejectRegistrationRequest = async (req, res) => {
  const requestId = req.params.id;

  try {
    const user = mongoose.connection.readyState === 1
      ? await User.findOne({ _id: requestId, status: 'pending' })
      : await findLocalUserById(requestId);

    if (!user || user.status !== 'pending') {
      return res.status(404).json({ error: 'Registration request not found' });
    }

    if (mongoose.connection.readyState === 1) {
      await User.findByIdAndDelete(requestId);
    } else {
      await deleteLocalUser(requestId);
    }

    return res.json({ message: 'Registration request rejected' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to reject registration request' });
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  const userId = req.params.id;

  if (userId === req.user.id) {
    return res.status(400).json({ error: 'Admin cannot delete their own account' });
  }

  try {
    const user = mongoose.connection.readyState === 1
      ? await User.findById(userId)
      : await findLocalUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (mongoose.connection.readyState === 1) {
      await User.findByIdAndDelete(userId);
    } else {
      await deleteLocalUser(userId);
    }
    return res.json({ message: 'User removed successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to remove user' });
  }
};

export default {
  getAllUsers,
  createUser,
  deleteUser,
  getRegistrationRequests,
  approveRegistrationRequest,
  rejectRegistrationRequest
};
