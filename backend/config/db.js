import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/docktrack';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@doctrack.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'docktrack.json');

const emptyData = {
  users: [],
  documents: [],
  histories: []
};

// Connect to MongoDB
export const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB');

    await ensureAdminUser();
    return mongoose.connection;
  } catch (err) {
    console.log('MongoDB unavailable, using local JSON database fallback.');
    await initLocalDb();
    console.log('Using local JSON database:', dataFile);
    return null;
  }
};

// Ensure default admin user exists
async function ensureAdminUser() {
  try {
    const adminExists = await User.findOne({ email: ADMIN_EMAIL });
    if (!adminExists) {
      const admin = new User({
        username: 'Administrator',
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin',
        department: 'Administration'
      });
      await admin.save();
      console.log('Default admin created:', ADMIN_EMAIL);
    }
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
}

async function readData() {
  try {
    const raw = await fs.readFile(dataFile, 'utf8');
    return { ...emptyData, ...JSON.parse(raw) };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeData(emptyData);
    return { ...emptyData };
  }
}

async function writeData(data) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

function now() {
  return new Date().toISOString();
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function publicUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

export async function initLocalDb() {
  const data = await readData();
  const adminEmail = normalizeEmail(ADMIN_EMAIL);
  const adminExists = data.users.some((user) => normalizeEmail(user.email) === adminEmail);

  if (!adminExists) {
    const createdAt = now();
    data.users.push({
      _id: randomUUID(),
      username: 'Administrator',
      email: adminEmail,
      password: await bcrypt.hash(ADMIN_PASSWORD, 10),
      role: 'admin',
      status: 'active',
      department: 'Administration',
      createdAt,
      updatedAt: createdAt
    });
    await writeData(data);
    console.log('Default local admin created:', adminEmail);
  }
}

export async function createLocalUser({ username, email, password, role = 'student', department = 'General', status = 'active' }) {
  const data = await readData();
  const normalizedEmail = normalizeEmail(email);
  const normalizedUsername = String(username || '').trim().toLowerCase();
  const usernameTaken = data.users.some((user) => user.username.toLowerCase() === normalizedUsername);
  const emailTaken = data.users.some((user) => normalizeEmail(user.email) === normalizedEmail);

  if (usernameTaken || emailTaken) {
    const error = new Error('Username or email already exists');
    error.code = 'DUPLICATE_USER';
    throw error;
  }

  const createdAt = now();
  const user = {
    _id: randomUUID(),
    username: String(username).trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role,
    status,
    department: department || 'General',
    createdAt,
    updatedAt: createdAt
  };

  data.users.push(user);
  await writeData(data);
  return publicUser(user);
}

export async function findLocalUserByEmail(email) {
  const data = await readData();
  return data.users.find((user) => normalizeEmail(user.email) === normalizeEmail(email)) || null;
}

export async function findLocalUserById(id) {
  const data = await readData();
  return data.users.find((user) => user._id === id || user.id === id) || null;
}

export async function compareLocalPassword(user, password) {
  return bcrypt.compare(password, user.password);
}

export async function listLocalUsers() {
  const data = await readData();
  return data.users
    .filter((user) => user.status !== 'pending' && user.status !== 'rejected')
    .map((user) => publicUser({ status: 'active', ...user }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function listLocalRegistrationRequests() {
  const data = await readData();
  return data.users
    .filter((user) => user.status === 'pending')
    .map(publicUser)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function updateLocalUserStatus(id, status) {
  const data = await readData();
  const index = data.users.findIndex((user) => user._id === id || user.id === id);
  if (index === -1) return null;

  data.users[index].status = status;
  data.users[index].updatedAt = now();
  await writeData(data);
  return publicUser(data.users[index]);
}

export async function updateLocalUser(id, updates) {
  const data = await readData();
  const index = data.users.findIndex((user) => user._id === id || user.id === id);
  if (index === -1) return null;

  if (updates.email) {
    const normalizedEmail = normalizeEmail(updates.email);
    const emailTaken = data.users.some((user) => user._id !== data.users[index]._id && normalizeEmail(user.email) === normalizedEmail);
    if (emailTaken) {
      const error = new Error('Email already in use');
      error.code = 'EMAIL_IN_USE';
      throw error;
    }
    data.users[index].email = normalizedEmail;
  }

  if (updates.username) data.users[index].username = String(updates.username).trim();
  if (updates.department) data.users[index].department = updates.department;
  if (updates.status) data.users[index].status = updates.status;
  if (updates.password) data.users[index].password = await bcrypt.hash(updates.password, 10);
  data.users[index].updatedAt = now();

  await writeData(data);
  return publicUser(data.users[index]);
}

export async function deleteLocalUser(id) {
  const data = await readData();
  const originalLength = data.users.length;
  data.users = data.users.filter((user) => user._id !== id && user.id !== id);
  await writeData(data);
  return data.users.length !== originalLength;
}

export async function listLocalDocuments(user) {
  const data = await readData();
  const documents = user.role === 'admin' || user.role === 'faculty'
    ? data.documents
    : data.documents.filter((document) => ['admin', 'faculty'].includes(document.uploadedByRole));

  return documents.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createLocalDocument({ title, description, fileUrl, uploadedBy, uploadedByName, department, uploadedByRole }) {
  const data = await readData();
  const createdAt = now();
  const document = {
    _id: randomUUID(),
    title,
    description,
    fileUrl: fileUrl || '',
    uploadedBy,
    uploadedByName,
    department: department || 'General',
    status: 'Submitted',
    uploadedByRole,
    createdAt,
    updatedAt: createdAt
  };

  data.documents.push(document);
  await writeData(data);
  return document;
}

export async function findLocalDocumentById(id) {
  const data = await readData();
  return data.documents.find((document) => document._id === id || document.id === id) || null;
}

export async function deleteLocalDocument(id) {
  const data = await readData();
  const originalLength = data.documents.length;
  data.documents = data.documents.filter((document) => document._id !== id && document.id !== id);
  await writeData(data);
  return data.documents.length !== originalLength;
}

export async function updateLocalDocumentStatus(id, status) {
  const data = await readData();
  const index = data.documents.findIndex((document) => document._id === id || document.id === id);
  if (index === -1) return null;

  data.documents[index].status = status;
  data.documents[index].updatedAt = now();
  await writeData(data);
  return data.documents[index];
}

export async function addLocalDocumentHistory(documentId, action, actor, note) {
  const data = await readData();
  const createdAt = now();
  data.histories.push({
    _id: randomUUID(),
    documentId,
    action,
    actorId: actor.id,
    actorName: actor.username,
    actorRole: actor.role,
    note: note || '',
    createdAt,
    updatedAt: createdAt
  });
  await writeData(data);
}

export async function listLocalDocumentHistory() {
  const data = await readData();
  return data.histories
    .map((history) => {
      const document = data.documents.find((item) => item._id === history.documentId || item.id === history.documentId);
      return {
        id: history._id,
        documentId: history.documentId,
        documentTitle: document?.title || 'Unknown document',
        action: history.action,
        actorId: history.actorId,
        actorName: history.actorName,
        actorRole: history.actorRole,
        note: history.note,
        timestamp: history.createdAt
      };
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

export { dataFile as localDbPath };

export default connectDB;
