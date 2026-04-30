import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import {
  compareLocalPassword,
  createLocalUser,
  findLocalUserByEmail
} from '../config/db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'docktrack-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

// Register new user
export const register = async (req, res) => {
  const { username, email, password, role, department } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email and password are required' });
  }

  if (role === 'admin') {
    return res.status(403).json({ error: 'Admin accounts must be created by an existing admin' });
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      await createLocalUser({
        username,
        email,
        password,
        role: role || 'student',
        department: department || 'General',
        status: 'pending'
      });
      return res.status(201).json({ message: 'Registration request sent to admin for approval.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'User email already exists' });
    }

    const user = new User({
      username,
      email,
      password,
      role: role || 'student',
      status: 'pending',
      department: department || 'General'
    });

    await user.save();
    return res.status(201).json({ message: 'Registration request sent to admin for approval.' });
  } catch (error) {
    if (error.code === 11000 || error.code === 'DUPLICATE_USER') {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
};

// Login
export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    if (mongoose.connection.readyState !== 1) {
      const user = await findLocalUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.status === 'pending') {
        return res.status(403).json({ error: 'Your registration request is waiting for admin approval.' });
      }

      if (user.status === 'rejected') {
        return res.status(403).json({ error: 'Your registration request was rejected by admin.' });
      }

      const passwordMatches = await compareLocalPassword(user, password);
      if (!passwordMatches) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          department: user.department
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      return res.json({
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          department: user.department
        }
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ error: 'Your registration request is waiting for admin approval.' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ error: 'Your registration request was rejected by admin.' });
    }

    const passwordMatches = await user.comparePassword(password);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        department: user.department
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        department: user.department
      }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Login failed' });
  }
};

export default { register, login };
