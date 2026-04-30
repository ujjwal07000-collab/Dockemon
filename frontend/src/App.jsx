import { useEffect, useState } from 'react';
import {
  FileText,
  UploadCloud,
  LogOut,
  ShieldCheck,
  Users,
  UserPlus,
  Trash2,
  CheckCircle,
  XCircle,
  Shield,
  Lock,
  Eye,
  EyeOff,
  LayoutDashboard,
  Clock3,
  Inbox
} from 'lucide-react';

const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [mode, setMode] = useState('login');
  const [loginType, setLoginType] = useState('user');
  const [activeView, setActiveView] = useState('dashboard');
  const [authData, setAuthData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'student',
    department: 'General'
  });
  const [documents, setDocuments] = useState([]);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    department: 'General',
    password: ''
  });
  const [uploadData, setUploadData] = useState({
    title: '',
    description: '',
    department: 'General',
    file: null
  });
  const [newUserData, setNewUserData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'student',
    department: 'General'
  });
  const [message, setMessage] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem('docktrack-user');
    const savedToken = localStorage.getItem('docktrack-token');
    if (savedUser && savedToken) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setToken(savedToken);
      fetchDocuments(savedToken);
      fetchHistory(savedToken);
      fetchProfile(savedToken);
      if (parsedUser.role === 'admin') {
        fetchUsers(savedToken);
        fetchRequests(savedToken);
      }
    }
  }, []);

  const fetchDocuments = async (authToken) => {
    try {
      const res = await fetch(`${apiBase}/documents`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        setDocuments(await res.json());
      }
    } catch (error) {
      setMessage('Unable to load documents.');
    }
  };

  const fetchUsers = async (authToken) => {
    try {
      const res = await fetch(`${apiBase}/admin/users`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        setUsers(await res.json());
      }
    } catch (error) {
      setMessage('Unable to load users.');
    }
  };

  const fetchRequests = async (authToken) => {
    try {
      const res = await fetch(`${apiBase}/admin/requests`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        setRequests(await res.json());
      }
    } catch (error) {
      setMessage('Unable to load registration requests.');
    }
  };

  const fetchHistory = async (authToken) => {
    try {
      const res = await fetch(`${apiBase}/documents/history`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        setHistory(await res.json());
      }
    } catch (error) {
      setMessage('Unable to load document history.');
    }
  };

  const fetchProfile = async (authToken) => {
    try {
      const res = await fetch(`${apiBase}/profile`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const profile = await res.json();
        setProfileData({
          username: profile.username,
          email: profile.email,
          department: profile.department || 'General',
          password: ''
        });
      }
    } catch (error) {
      setMessage('Unable to load profile.');
    }
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';

    const body = {
      email: authData.email,
      password: authData.password
    };

    if (mode === 'register') {
      body.username = authData.username;
      body.role = authData.role;
      body.department = authData.department;
    }

    try {
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Authentication failed.');
        return;
      }

      if (mode === 'login') {
        const isAdminLogin = loginType === 'admin';
        const isAdminUser = data.user.role === 'admin';

        if (isAdminLogin !== isAdminUser) {
          setMessage(isAdminLogin ? 'Only admin accounts can use admin login.' : 'Please use the admin login page for admin accounts.');
          return;
        }

        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('docktrack-token', data.token);
        localStorage.setItem('docktrack-user', JSON.stringify(data.user));
        setMessage('Login successful.');
        fetchDocuments(data.token);
        fetchHistory(data.token);
        fetchProfile(data.token);
        if (data.user.role === 'admin') {
          fetchUsers(data.token);
          fetchRequests(data.token);
        }
        setActiveView('dashboard');
      } else {
        setMode('login');
        setMessage(data.message || 'Registration request sent to admin for approval.');
      }
    } catch (error) {
      setMessage('Unable to reach the backend.');
    }
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    try {
      const profileBody = {
        username: profileData.username,
        email: profileData.email,
        department: profileData.department
      };
      if (profileData.password.trim()) {
        profileBody.password = profileData.password;
      }

      const res = await fetch(`${apiBase}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(profileBody)
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Unable to update profile.');
        return;
      }
      setUser(data.user);
      localStorage.setItem('docktrack-user', JSON.stringify(data.user));
      setMessage(data.message || 'Profile updated successfully.');
      setProfileData({ ...profileData, password: '' });
    } catch (error) {
      setMessage('Unable to update profile.');
    }
  };

  const handleUploadSubmit = async (event) => {
    event.preventDefault();
    if (!uploadData.title.trim() || !uploadData.description.trim() || !uploadData.department.trim() || !uploadData.file) {
      setMessage('Please complete every upload field and attach a document.');
      return;
    }

    const formData = new FormData();
    formData.append('title', uploadData.title.trim());
    formData.append('description', uploadData.description.trim());
    formData.append('department', uploadData.department.trim());
    formData.append('file', uploadData.file);

    try {
      const res = await fetch(`${apiBase}/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Upload failed.');
        return;
      }
      setMessage('Document uploaded successfully.');
      setUploadData({ title: '', description: '', department: 'General', file: null });
      fetchDocuments(token);
      fetchHistory(token);
    } catch (error) {
      setMessage('Upload failed.');
    }
  };

  const createUser = async (event) => {
    event.preventDefault();
    try {
      const res = await fetch(`${apiBase}/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newUserData)
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Unable to create user.');
        return;
      }
      setMessage('User created successfully.');
      setNewUserData({ username: '', email: '', password: '', role: 'student', department: 'General' });
      fetchUsers(token);
    } catch (error) {
      setMessage('Unable to create user.');
    }
  };

  const deleteDocument = async (id) => {
    try {
      const res = await fetch(`${apiBase}/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Delete failed.');
        return;
      }
      setMessage('Document deleted.');
      fetchDocuments(token);
    } catch (error) {
      setMessage('Delete failed.');
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await fetch(`${apiBase}/documents/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Status update failed.');
        return;
      }
      setMessage(`Document ${status}.`);
      fetchDocuments(token);
      fetchHistory(token);
    } catch (error) {
      setMessage('Status update failed.');
    }
  };

  const deleteUser = async (id) => {
    try {
      const res = await fetch(`${apiBase}/admin/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Unable to remove user.');
        return;
      }
      setMessage('User removed successfully.');
      fetchUsers(token);
    } catch (error) {
      setMessage('Unable to remove user.');
    }
  };

  const approveRequest = async (id) => {
    try {
      const res = await fetch(`${apiBase}/admin/requests/${id}/accept`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Unable to approve request.');
        return;
      }
      setMessage('Registration request approved.');
      fetchRequests(token);
      fetchUsers(token);
    } catch (error) {
      setMessage('Unable to approve request.');
    }
  };

  const rejectRequest = async (id) => {
    try {
      const res = await fetch(`${apiBase}/admin/requests/${id}/reject`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Unable to reject request.');
        return;
      }
      setMessage('Registration request rejected.');
      fetchRequests(token);
    } catch (error) {
      setMessage('Unable to reject request.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('docktrack-token');
    localStorage.removeItem('docktrack-user');
    setUser(null);
    setToken('');
    setDocuments([]);
    setUsers([]);
    setRequests([]);
    setMessage('Logged out successfully.');
    setMode('login');
    setLoginType('user');
    setHistory([]);
    setProfileData({ username: '', email: '', department: 'General', password: '' });
  };

  const showAdminLogin = () => {
    setMode('login');
    setLoginType('admin');
    setAuthData({ ...authData, role: 'admin', email: '', password: '' });
    setShowAuthPassword(false);
    setMessage('');
  };

  const showUserLogin = () => {
    setMode('login');
    setLoginType('user');
    setAuthData({ ...authData, role: 'student', email: '', password: '' });
    setShowAuthPassword(false);
    setMessage('');
  };

  const toggleRegisterMode = () => {
    const nextMode = mode === 'login' ? 'register' : 'login';
    setMode(nextMode);
    setLoginType('user');
    setMessage('');
    setAuthData({
      ...authData,
      role: nextMode === 'register' && authData.role === 'admin' ? 'student' : authData.role
    });
  };

  const canDeleteDocument = (doc) => {
    if (!user) return false;
    const uploadedBy = doc.uploadedBy?._id || doc.uploadedBy || doc.uploadedBy;
    return user.role === 'admin' || (user.role === 'faculty' && (uploadedBy === user.id || uploadedBy === user._id));
  };

  const submittedCount = documents.filter((doc) => doc.status === 'Submitted').length;
  const acceptedCount = documents.filter((doc) => doc.status === 'Accepted').length;
  const ownUploadsCount = documents.filter((doc) => {
    const uploadedBy = doc.uploadedBy?._id || doc.uploadedBy;
    return uploadedBy === user?.id || uploadedBy === user?._id;
  }).length;

  const dashboardCards = user?.role === 'admin'
    ? [
        { label: 'Documents', value: documents.length, detail: `${submittedCount} waiting for review` },
        { label: 'Accepted', value: acceptedCount, detail: 'Approved workflow items' },
        { label: 'Users', value: users.length, detail: 'Student, faculty, and admin accounts' },
        { label: 'Requests', value: requests.length, detail: 'Pending student registrations' }
      ]
    : user?.role === 'faculty'
      ? [
          { label: 'Visible documents', value: documents.length, detail: 'Shared with faculty review' },
          { label: 'My uploads', value: ownUploadsCount, detail: 'Files submitted from this account' },
          { label: 'Activity', value: history.length, detail: 'Recent document events' }
        ]
      : [
          { label: 'Documents', value: documents.length, detail: 'Available from faculty and admin' },
          { label: 'Accepted', value: acceptedCount, detail: 'Approved documents visible to you' },
          { label: 'Updates', value: history.length, detail: 'Recent workflow events' }
        ];

  const dashboardTitle = user?.role === 'admin'
    ? 'Admin dashboard'
    : user?.role === 'faculty'
      ? 'Faculty dashboard'
      : 'Student dashboard';

  const dashboardSubtitle = user?.role === 'admin'
    ? 'Review submissions, manage accounts, and keep the workflow moving.'
    : user?.role === 'faculty'
      ? 'Upload department documents and track review status.'
      : 'View resources and follow document movement.';

  return (
    <div className="app-bg">
      <div className="frame">
        <header className="app-header">
          <div className="brand">
            <FileText className="brand-icon" />
            <div>
              <p className="sup-title">DocTrack Portal</p>
              <h1>Dokemon</h1>
            </div>
          </div>
          {user && (
            <button className="logout-button" onClick={handleLogout}>
              <LogOut className="button-icon" /> Logout
            </button>
          )}
        </header>

        {!user ? (
          <div className="login-container">
            <section className={`auth-panel ${mode === 'register' ? 'register-panel' : ''} ${loginType === 'admin' ? 'admin-panel' : ''}`}>
              <div className="auth-panel-top">
                <div>
                  <p className="sup-title">DocTrack Portal</p>
                  <h2>{loginType === 'admin' ? 'Admin Login' : mode === 'register' ? 'User Register' : 'User Login'}</h2>
                </div>
                {loginType === 'admin' ? (
                  <button type="button" className="ghost-button" onClick={showUserLogin}>
                    <Users className="button-icon" /> User login
                  </button>
                ) : (
                  <button type="button" className="ghost-button" onClick={showAdminLogin}>
                    <Lock className="button-icon" /> Admin login
                  </button>
                )}
              </div>

              <p className="auth-note">
                {loginType === 'admin'
                  ? 'Admin accounts sign in here to manage users, requests, and document approvals.'
                  : mode === 'register'
                    ? 'Create a student or faculty account request. Admin approval is required before login.'
                    : 'Students and faculty sign in here. Admin accounts use the separate admin login.'}
              </p>

              <form className="auth-form" onSubmit={handleAuthSubmit}>
                {mode === 'register' && loginType === 'user' && (
                  <div className="register-fields">
                    <label>
                      Username
                      <input
                        type="text"
                        value={authData.username}
                        onChange={(event) => setAuthData({ ...authData, username: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Department
                      <input
                        type="text"
                        value={authData.department}
                        onChange={(event) => setAuthData({ ...authData, department: event.target.value })}
                      />
                    </label>
                    <label>
                      Role
                      <select
                        value={authData.role}
                        onChange={(event) => setAuthData({ ...authData, role: event.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                      </select>
                    </label>
                  </div>
                )}

                <label>
                  Email
                  <input
                    type="email"
                    value={authData.email}
                    onChange={(event) => setAuthData({ ...authData, email: event.target.value })}
                    required
                  />
                </label>

                <label>
                  Password
                  <div className="password-field">
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      value={authData.password}
                      onChange={(event) => setAuthData({ ...authData, password: event.target.value })}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowAuthPassword((isVisible) => !isVisible)}
                      aria-label={showAuthPassword ? 'Hide password' : 'Show password'}
                      title={showAuthPassword ? 'Hide password' : 'Show password'}
                    >
                      {showAuthPassword ? <Eye className="button-icon" /> : <EyeOff className="button-icon" />}
                    </button>
                  </div>
                </label>

                <button type="submit" className="submit-button">
                  {loginType === 'admin' ? 'Admin Login' : mode === 'login' ? 'Login' : 'Register'}
                </button>
              </form>

              {loginType === 'user' && (
                <div className="footer-row">
                  <button className="link-button" type="button" onClick={toggleRegisterMode}>
                    {mode === 'login' ? 'Register' : 'Back to login'}
                  </button>
                </div>
              )}

              {message && <div className="status-message">{message}</div>}
            </section>
          </div>
        ) : (
          <div className="workspace">
            <aside className="sidebar">
              <div className="profile-card">
                <div className="profile-avatar">{user.username?.[0]?.toUpperCase()}</div>
                <div>
                  <p className="profile-name">{user.username}</p>
                  <p className="profile-meta">{user.role} • {user.department}</p>
                </div>
              </div>
              <nav className="sidebar-nav">
                <button
                  className={activeView === 'dashboard' ? 'nav-item active' : 'nav-item'}
                  onClick={() => setActiveView('dashboard')}
                >
                  <LayoutDashboard className="nav-icon" /> Dashboard
                </button>
                <button
                  className={activeView === 'documents' ? 'nav-item active' : 'nav-item'}
                  onClick={() => setActiveView('documents')}
                >
                  <FileText className="nav-icon" /> Documents
                </button>
                <button
                  className={activeView === 'profile' ? 'nav-item active' : 'nav-item'}
                  onClick={() => setActiveView('profile')}
                >
                  <Users className="nav-icon" /> Profile
                </button>
                <button
                  className={activeView === 'history' ? 'nav-item active' : 'nav-item'}
                  onClick={() => setActiveView('history')}
                >
                  <ShieldCheck className="nav-icon" /> History
                </button>
                {user.role === 'admin' && (
                  <>
                    <button
                      className={activeView === 'requests' ? 'nav-item active' : 'nav-item'}
                      onClick={() => setActiveView('requests')}
                    >
                      <Inbox className="nav-icon" /> Requests
                    </button>
                    <button
                      className={activeView === 'users' ? 'nav-item active' : 'nav-item'}
                      onClick={() => setActiveView('users')}
                    >
                      <UserPlus className="nav-icon" /> Manage Users
                    </button>
                  </>
                )}
              </nav>
            </aside>

            <section className="content-area">
              {activeView === 'dashboard' && (
                <div className="dashboard-stack">
                  <div className="panel dashboard-hero">
                    <div>
                      <p className="sup-title">{user.role} workspace</p>
                      <h2>{dashboardTitle}</h2>
                      <p>{dashboardSubtitle}</p>
                    </div>
                    <div className="role-badge">
                      <ShieldCheck className="button-icon" /> {user.department || 'General'}
                    </div>
                  </div>

                  <div className="dashboard-grid">
                    {dashboardCards.map((card) => (
                      <article className="metric-card" key={card.label}>
                        <p>{card.label}</p>
                        <strong>{card.value}</strong>
                        <span>{card.detail}</span>
                      </article>
                    ))}
                  </div>

                  <div className="dashboard-columns">
                    <div className="panel">
                      <div className="panel-heading">
                        <FileText className="panel-icon" />
                        <div>
                          <h2>Recent documents</h2>
                          <p>Newest files available to this role.</p>
                        </div>
                      </div>
                      <div className="documents-list">
                        {documents.slice(0, 3).map((doc) => (
                          <article key={doc._id || doc.id} className="compact-item">
                            <div>
                              <p className="document-title">{doc.title}</p>
                              <p className="document-meta">{doc.department} / {doc.status}</p>
                            </div>
                          </article>
                        ))}
                        {documents.length === 0 && <p className="empty-state">No documents available yet.</p>}
                      </div>
                    </div>

                    <div className="panel">
                      <div className="panel-heading">
                        <Clock3 className="panel-icon" />
                        <div>
                          <h2>Recent activity</h2>
                          <p>Latest workflow updates from the backend.</p>
                        </div>
                      </div>
                      <div className="history-list">
                        {history.slice(0, 3).map((event) => (
                          <article key={event.id} className="compact-item">
                            <div>
                              <p className="document-title">{event.action}</p>
                              <p className="document-meta">
                                {event.documentTitle || 'Unknown document'} / {new Date(event.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </article>
                        ))}
                        {history.length === 0 && <p className="empty-state">No activity available yet.</p>}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeView === 'documents' && (
                <>
                  {(user.role === 'faculty' || user.role === 'admin') && (
                    <div className="panel upload-panel">
                      <div className="panel-heading">
                        <Shield className="panel-icon" />
                        <div>
                          <h2>Upload document</h2>
                          <p>Faculty and admin can add new files here.</p>
                        </div>
                      </div>
                      <form className="upload-form" onSubmit={handleUploadSubmit}>
                        <label>
                          Title
                          <input
                            type="text"
                            value={uploadData.title}
                            onChange={(event) => setUploadData({ ...uploadData, title: event.target.value })}
                            required
                          />
                        </label>
                        <label>
                          Description
                          <textarea
                            value={uploadData.description}
                            onChange={(event) => setUploadData({ ...uploadData, description: event.target.value })}
                            rows="3"
                            required
                          />
                        </label>
                        <label>
                          Department
                          <input
                            type="text"
                            value={uploadData.department}
                            onChange={(event) => setUploadData({ ...uploadData, department: event.target.value })}
                            required
                          />
                        </label>
                        <label>
                          File
                          <input
                            type="file"
                            onChange={(event) => setUploadData({ ...uploadData, file: event.target.files?.[0] || null })}
                            required
                          />
                        </label>
                        <button className="submit-button" type="submit">
                          <UploadCloud className="button-icon" /> Upload
                        </button>
                      </form>
                    </div>
                  )}

                  <div className="panel docs-panel">
                    <div className="panel-heading">
                      <FileText className="panel-icon" />
                      <div>
                        <h2>Documents</h2>
                        <p>{documents.length} documents available</p>
                      </div>
                    </div>
                    <div className="documents-list">
                      {documents.length === 0 && <p className="empty-state">No documents available.</p>}
                      {documents.map((doc) => (
                        <article key={doc._id || doc.id} className="document-item">
                          <div>
                            <p className="document-title">{doc.title}</p>
                            <p className="document-meta">{doc.department} • {doc.uploadedByName} ({doc.uploadedByRole}) • {doc.status}</p>
                            <p>{doc.description}</p>
                          </div>
                          <div className="document-actions">
                            {doc.fileUrl && (
                              <a className="action-link" href={doc.fileUrl} target="_blank" rel="noreferrer">
                                View
                              </a>
                            )}
                            {user.role === 'admin' && (
                              <>
                                <button className="action-button accept" type="button" onClick={() => updateStatus(doc._id || doc.id, 'Accepted')}>
                                  <CheckCircle className="button-icon" /> Accept
                                </button>
                                <button className="action-button reject" type="button" onClick={() => updateStatus(doc._id || doc.id, 'Rejected')}>
                                  <XCircle className="button-icon" /> Reject
                                </button>
                              </>
                            )}
                            {canDeleteDocument(doc) && (
                              <button className="action-button delete" type="button" onClick={() => deleteDocument(doc._id || doc.id)}>
                                <Trash2 className="button-icon" /> Delete
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activeView === 'history' && (
                <div className="panel history-panel">
                  <div className="panel-heading">
                    <ShieldCheck className="panel-icon" />
                    <div>
                      <h2>Document history</h2>
                      <p>All upload and approval events for documents visible to your role.</p>
                    </div>
                  </div>
                  <div className="history-list">
                    {history.length === 0 ? (
                      <p className="empty-state">No history available.</p>
                    ) : (
                      history.map((event) => (
                        <article key={event.id} className="history-item">
                          <p className="document-title">{event.documentTitle || 'Unknown document'}</p>
                          <p className="document-meta">
                            {new Date(event.timestamp).toLocaleString()} • {event.action}
                          </p>
                          <p>{event.note}</p>
                          <p className="document-meta">By {event.actorName} ({event.actorRole})</p>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeView === 'profile' && (
                <div className="panel profile-panel">
                  <div className="panel-heading">
                    <Users className="panel-icon" />
                    <div>
                      <h2>My profile</h2>
                      <p>Update your account details and password.</p>
                    </div>
                  </div>
                  <form className="upload-form" onSubmit={handleProfileSubmit}>
                    <label>
                      Username
                      <input
                        type="text"
                        value={profileData.username}
                        onChange={(event) => setProfileData({ ...profileData, username: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Email
                      <input
                        type="email"
                        value={profileData.email}
                        onChange={(event) => setProfileData({ ...profileData, email: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Department
                      <input
                        type="text"
                        value={profileData.department}
                        onChange={(event) => setProfileData({ ...profileData, department: event.target.value })}
                      />
                    </label>
                    <label>
                      New password
                      <input
                        type="password"
                        value={profileData.password}
                        onChange={(event) => setProfileData({ ...profileData, password: event.target.value })}
                        placeholder="Leave blank to keep current password"
                      />
                    </label>
                    <button className="submit-button" type="submit">
                      Save profile
                    </button>
                  </form>
                </div>
              )}

              {activeView === 'requests' && user.role === 'admin' && (
                <div className="panel requests-panel">
                  <div className="panel-heading">
                    <Inbox className="panel-icon" />
                    <div>
                      <h2>Requests</h2>
                      <p>Accept or reject pending student registration requests.</p>
                    </div>
                  </div>

                  <div className="documents-list">
                    {requests.length === 0 && <p className="empty-state">No pending registration requests.</p>}
                    {requests.map((request) => (
                      <article key={request._id || request.id} className="document-item">
                        <div>
                          <p className="document-title">{request.username}</p>
                          <p className="document-meta">{request.email} • {request.role} • {request.department}</p>
                          <p>Requested {new Date(request.createdAt).toLocaleString()}</p>
                        </div>
                        <div className="document-actions">
                          <button className="action-button accept" type="button" onClick={() => approveRequest(request._id || request.id)}>
                            <CheckCircle className="button-icon" /> Accept
                          </button>
                          <button className="action-button reject" type="button" onClick={() => rejectRequest(request._id || request.id)}>
                            <XCircle className="button-icon" /> Reject
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeView === 'users' && user.role === 'admin' && (
                <div className="panel users-panel">
                  <div className="panel-heading">
                    <UserPlus className="panel-icon" />
                    <div>
                      <h2>User management</h2>
                      <p>Create or remove student, faculty, and admin users.</p>
                    </div>
                  </div>
                  <form className="upload-form" onSubmit={createUser}>
                    <label>
                      Username
                      <input
                        type="text"
                        value={newUserData.username}
                        onChange={(event) => setNewUserData({ ...newUserData, username: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Email
                      <input
                        type="email"
                        value={newUserData.email}
                        onChange={(event) => setNewUserData({ ...newUserData, email: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Password
                      <input
                        type="password"
                        value={newUserData.password}
                        onChange={(event) => setNewUserData({ ...newUserData, password: event.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Role
                      <select
                        value={newUserData.role}
                        onChange={(event) => setNewUserData({ ...newUserData, role: event.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                        <option value="admin">Admin</option>
                      </select>
                    </label>
                    <label>
                      Department
                      <input
                        type="text"
                        value={newUserData.department}
                        onChange={(event) => setNewUserData({ ...newUserData, department: event.target.value })}
                      />
                    </label>
                    <button className="submit-button" type="submit">
                      <UserPlus className="button-icon" /> Create user
                    </button>
                  </form>

                  <div className="documents-list">
                    {users.length === 0 && <p className="empty-state">No users found.</p>}
                      {users.map((member) => (
                        <article key={member._id || member.id} className="document-item">
                        <div>
                          <p className="document-title">{member.username}</p>
                          <p className="document-meta">{member.email} • {member.role} • {member.department}</p>
                        </div>
                          <div className="document-actions">
                            <button className="action-button delete" type="button" onClick={() => deleteUser(member._id || member.id)}>
                            <Trash2 className="button-icon" /> Remove
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {message && <div className="status-message">{message}</div>}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
