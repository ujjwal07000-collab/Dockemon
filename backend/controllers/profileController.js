import mongoose from 'mongoose';
import User from '../models/User.js';
import { findLocalUserById, updateLocalUser } from '../config/db.js';

// Get user profile
export const getProfile = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const user = await findLocalUserById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      const { password, ...safeUser } = user;
      return res.json(safeUser);
    }

    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  const { username, email, department, password } = req.body;

  try {
    if (mongoose.connection.readyState !== 1) {
      const updatedUser = await updateLocalUser(req.user.id, { username, email, department, password });
      if (!updatedUser) {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.json({ message: 'Profile updated successfully', user: updatedUser });
    }

    const existing = await User.findOne({ email, _id: { $ne: req.user.id } });
    if (existing) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const updates = {};
    if (username) updates.username = username;
    if (email) updates.email = email;
    if (department) updates.department = department;
    if (password) {
      const user = await User.findById(req.user.id);
      user.password = password;
      updates.password = user.password;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    return res.json({ message: 'Profile updated successfully', user: updatedUser });
  } catch (error) {
    if (error.code === 'EMAIL_IN_USE') {
      return res.status(400).json({ error: 'Email already in use' });
    }
    return res.status(500).json({ error: 'Failed to update profile' });
  }
};

export default { getProfile, updateProfile };
