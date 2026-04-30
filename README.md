# Dockemon - DockTrack Document Management System

A full-stack document management system built with React (Vite), Node.js/Express, and MongoDB.

## Features

- **User Authentication**: Login/Register with JWT tokens
- **Role-Based Access Control**: Admin, Faculty, and Student roles
- **Document Management**: Upload, view, and manage documents
- **Document History**: Track all document-related activities
- **User Management**: Admin can create and manage users
- **Profile Management**: Users can update their profiles

## Tech Stack

### Frontend
- React 19
- Vite 6
- Lucide React (icons)

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose ODM
- JWT for authentication
- Bcrypt for password hashing
- Multer for file uploads

## Prerequisites

- Node.js (v18 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd Docktrack-master
```

### 2. Install MongoDB

If you don't have MongoDB installed locally, you can:
- Install MongoDB Community Edition from [mongodb.com](https://www.mongodb.com/try/download/community)
- Or use MongoDB Atlas (cloud) - update the `MONGODB_URI` in `backend/.env`

### 3. Install Dependencies

#### Install root dependencies
```bash
npm install
```

#### Install backend dependencies
```bash
cd backend
npm install
cd ..
```

#### Install frontend dependencies
```bash
cd frontend
npm install
cd ..
```

### 4. Configure Environment Variables

The backend uses environment variables defined in `backend/.env`:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/docktrack
JWT_SECRET=docktrack-secret-key-change-in-production
JWT_EXPIRES_IN=8h
ADMIN_EMAIL=admin@doctrack.com
ADMIN_PASSWORD=Admin@123
```

If using MongoDB Atlas, update `MONGODB_URI`:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/docktrack
```

## Running the Application

### Development Mode

Run both frontend and backend concurrently:

```bash
npm run dev
```

Or run them separately:

**Backend:**
```bash
npm run backend
# or
cd backend && npm run dev
```

**Frontend:**
```bash
npm run frontend
# or
cd frontend && npm run dev
```

### Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

### Default Admin Credentials

- **Email**: admin@doctrack.com
- **Password**: Admin@123

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - User login

### Profile
- `GET /api/profile` - Get user profile
- `PATCH /api/profile` - Update user profile

### Documents
- `GET /api/documents` - Get all documents
- `POST /api/documents` - Upload a new document
- `DELETE /api/documents/:id` - Delete a document
- `PATCH /api/documents/:id/status` - Update document status (Admin only)
- `GET /api/documents/history` - Get document history

### Admin
- `GET /api/admin/users` - Get all users (Admin only)
- `POST /api/admin/users` - Create a new user (Admin only)
- `DELETE /api/admin/users/:id` - Delete a user (Admin only)

## User Roles

### Admin
- Full access to all features
- Can upload, view, and delete any document
- Can approve or reject documents
- Can create and manage users

### Faculty
- Can upload and view documents
- Can delete their own uploaded documents
- Cannot manage users

### Student
- Can only view documents uploaded by admin/faculty
- Cannot upload documents
- Cannot manage users

## Project Structure

```
Docktrack-master/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Document.js
│   │   └── DocumentHistory.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── package.json
└── README.md
```

## License

MIT
