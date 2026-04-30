import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import Layout from './components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileUp, Eye, CheckCircle, XCircle, Clock, Search, Edit3, ShieldCheck, Workflow, ArrowRight, GraduationCap, Building2, BookOpenText, NotebookTabs, UserSquare2 } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [historyLogs, setHistoryLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [settingsData, setSettingsData] = useState({ username: '', email: '', department: '', password: '' });
  const [uploadData, setUploadData] = useState({ title: '', description: '', department: '' });

  // Auth States
  const [isLogin, setIsLogin] = useState(true);
  const [authData, setAuthData] = useState({ username: '', email: '', password: '', role: 'employee', department: 'General' });

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (token && savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setSettingsData({
        username: parsedUser.username || '',
        email: parsedUser.email || '',
        department: parsedUser.department || '',
        password: ''
      });
      fetchDocuments(token);
    } else {
      setActiveTab('login');
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'history') {
      const token = localStorage.getItem('token');
      if (token) fetchHistoryLogs(token);
    }
  }, [activeTab]);

  const fetchDocuments = async (token) => {
    try {
      const res = await fetch('/api/documents', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDocuments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistoryLogs = async (token) => {
    try {
      const res = await fetch('/api/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryLogs(data);
      } else {
        setHistoryLogs([]);
      }
    } catch (err) {
      console.error(err);
      setHistoryLogs([]);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
          setUser(data.user);
          fetchDocuments(data.token);
          setActiveTab('dashboard');
          toast.success('Welcome back!');
        } else {
          setIsLogin(true);
          toast.success('Registration successful! Please login.');
        }
      } else {
        toast.error(data.error || 'Authentication failed');
      }
    } catch (err) {
      toast.error('Something went wrong');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setActiveTab('login');
  };

  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return toast.error('Not authenticated');

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(settingsData)
      });
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { error: text || res.statusText };
      }

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        setSettingsData({ ...settingsData, password: '' });
        toast.success('Account updated successfully');
      } else {
        toast.error(data.error || data.message || 'Update failed');
      }
    } catch (err) {
      console.error('Settings update error:', err);
      toast.error(`Unable to update account: ${err.message || 'Network error'}`);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('/api/documents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        toast.success('Document uploaded successfully');
        fetchDocuments(token);
        fetchHistoryLogs(token);
        e.target.reset();
        setUploadData({ title: '', description: '', department: '' });
      }
    } catch (err) {
      toast.error('Upload failed');
    }
  };

  const updateStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/documents/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, comment: `Status changed to ${status}` })
      });
      if (res.ok) {
        toast.success(`Document ${status}`);
        fetchDocuments(token);
        if (activeTab === 'history') fetchHistoryLogs(token);
      }
    } catch (err) {
      toast.error('Update failed');
    }
  };

  const filteredDocs = documents.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.uploadedByName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (activeTab === 'login') {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#e8e4de_0%,#ddd8d0_48%,#d2ccc4_100%)] text-slate-900">
        <div className="mx-auto grid min-h-screen w-full max-w-7xl gap-8 px-4 py-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-10">
          <section className="flex flex-col justify-between rounded-[2rem] border border-[#2d2d2d]/15 bg-[#faf8f5] p-6 shadow-[0_22px_60px_rgba(45,45,45,0.08)] sm:p-8 lg:p-10">
            <div className="space-y-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2d2d2d]/12 pb-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2d2d2d]/15 bg-[#2d2d2d] text-[#f5f2ed] shadow-lg">
                    <GraduationCap className="h-8 w-8" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#5a5a5a]">College Project Submission</p>
                    <h1 className="mt-2 text-3xl font-black tracking-tight text-[#2d2d2d] sm:text-5xl">DocTrack Portal</h1>
                    <p className="mt-2 text-sm text-slate-600 sm:text-base">Academic document workflow system for project review, verification, and record tracking.</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#5a5a5a]/20 bg-[#f5f2ed] px-4 py-3 text-right">
                  <p className="text-xs uppercase tracking-[0.28em] text-[#5a5a5a]">Session</p>
                  <p className="mt-1 text-lg font-bold text-[#2d2d2d]">2025 - 2026</p>
                  <p className="text-sm text-slate-500">Internal evaluation</p>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-[1.75rem] border border-[#2d2d2d]/12 bg-[linear-gradient(135deg,#2d2d2d_0%,#3a3a3a_55%,#4a4a4a_100%)] p-6 text-white shadow-[0_24px_70px_rgba(45,45,45,0.22)]">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-100">
                    <BookOpenText className="h-3.5 w-3.5" />
                    Submission Overview
                  </div>
                  <h2 className="mt-5 max-w-lg text-3xl font-black leading-tight sm:text-4xl">
                    Structured like a proper college project front page.
                  </h2>
                  <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200 sm:text-base">
                    Present project records, uploads, approvals, and audit movement in a format that feels ready for faculty review and final submission.
                  </p>

                  <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/12 bg-white/10 p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Module</p>
                      <p className="mt-2 font-semibold text-white">Document Tracking</p>
                    </div>
                    <div className="rounded-2xl border border-white/12 bg-white/10 p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Category</p>
                      <p className="mt-2 font-semibold text-white">Major Project</p>
                    </div>
                    <div className="rounded-2xl border border-white/12 bg-white/10 p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Access</p>
                      <p className="mt-2 font-semibold text-white">Secure Login</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-[#5a5a5a]/15 bg-[#f7f4ef] p-6 shadow-[0_18px_45px_rgba(90,90,90,0.08)]">
                  <div className="flex items-center gap-2 text-[#5a5a5a]">
                    <Building2 className="h-5 w-5" />
                    <p className="text-sm font-semibold uppercase tracking-[0.24em]">Project Details</p>
                  </div>
                  <div className="mt-5 space-y-4 text-sm">
                    {[
                      ['Project Title', 'Document Tracking and Approval System'],
                      ['Department', 'Computer Science / Information Technology'],
                      ['Submitted For', 'Project demonstration and internal assessment'],
                      ['Managed By', 'Students, faculty reviewers, and coordinators'],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-2xl border border-[#5a5a5a]/10 bg-white px-4 py-3">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#5a5a5a]">{label}</p>
                        <p className="mt-1 font-medium text-slate-700">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-[1.5rem] border border-[#2d2d2d]/12 bg-white p-5 shadow-sm">
                  <ShieldCheck className="mb-4 h-8 w-8 text-[#2d2d2d]" />
                  <h3 className="font-semibold text-[#2d2d2d]">Verified Access</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Only authorized users can review, update, and monitor submitted project files.</p>
                </div>
                <div className="rounded-[1.5rem] border border-[#2d2d2d]/12 bg-white p-5 shadow-sm">
                  <Workflow className="mb-4 h-8 w-8 text-[#5a5a5a]" />
                  <h3 className="font-semibold text-[#2d2d2d]">Review Workflow</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Move records from submission to verification with clear approval and rejection actions.</p>
                </div>
                <div className="rounded-[1.5rem] border border-[#2d2d2d]/12 bg-white p-5 shadow-sm">
                  <NotebookTabs className="mb-4 h-8 w-8 text-[#4a4a4a]" />
                  <h3 className="font-semibold text-[#2d2d2d]">Submission Record</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Maintain traceable history logs that support project viva and documentation review.</p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-[1.75rem] border border-dashed border-[#2d2d2d]/20 bg-[#f5f2ed] p-5">
              <div className="flex items-center gap-3">
                <UserSquare2 className="h-6 w-6 text-[#5a5a5a]" />
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#5a5a5a]">Submission Note</p>
                  <p className="mt-1 text-sm text-slate-600">You can replace the sample academic details with your college name, guide name, team members, and submission year later.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="flex items-center">
            <div className="w-full rounded-[2rem] border border-[#2d2d2d]/15 bg-white p-3 shadow-[0_24px_80px_rgba(45,45,45,0.12)]">
              <div className="rounded-[1.65rem] border border-[#5a5a5a]/10 bg-[linear-gradient(180deg,#faf8f5_0%,#f2efe9_100%)] p-6 sm:p-8">
                <div className="mb-8 flex flex-col gap-4 border-b border-[#2d2d2d]/10 pb-6 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#5a5a5a]/15 bg-[#f0ede7] px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-[#5a5a5a]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isLogin ? 'Candidate Login' : 'New Submission Access'}
                    </div>
                    <h2 className="mt-4 text-3xl font-black tracking-tight text-[#2d2d2d] sm:text-4xl">
                      {isLogin ? 'Sign In to Continue' : 'Create Submission Account'}
                    </h2>
                    <p className="mt-3 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
                      {isLogin
                        ? 'Use your registered credentials to access the dashboard, upload records, and manage project review activity.'
                        : 'Register a new account to participate in submission tracking, document upload, and approval workflow.'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#2d2d2d]/10 bg-white px-4 py-3 text-right">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Portal Type</p>
                    <p className="mt-1 text-xl font-bold text-[#2d2d2d]">Academic</p>
                    <p className="text-sm text-slate-500">Formal review access</p>
                  </div>
                </div>

                <form onSubmit={handleAuth} className="space-y-4">
                  {!isLogin && (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Full Name / Username</label>
                        <Input
                          placeholder="Enter username"
                          required
                          value={authData.username}
                          onChange={e => setAuthData({ ...authData, username: e.target.value })}
                          className="h-12 border-[#2d2d2d]/12 bg-white text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Access Role</label>
                        <Select onValueChange={v => setAuthData({ ...authData, role: v })} value={authData.role}>
                          <SelectTrigger className="h-12 border-[#2d2d2d]/12 bg-white text-slate-900">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="employee">Student</SelectItem>
                            <SelectItem value="manager">Faculty Reviewer</SelectItem>
                            <SelectItem value="admin">Project Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-slate-700">Department</label>
                        <Input
                          placeholder="Enter department"
                          required
                          value={authData.department}
                          onChange={e => setAuthData({ ...authData, department: e.target.value })}
                          className="h-12 border-[#2d2d2d]/12 bg-white text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                    </>
                  )}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Email Address</label>
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      required
                      value={authData.email}
                      onChange={e => setAuthData({ ...authData, email: e.target.value })}
                      className="h-12 border-[#2d2d2d]/12 bg-white text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Password</label>
                    <Input
                      type="password"
                      placeholder="Enter password"
                      required
                      value={authData.password}
                      onChange={e => setAuthData({ ...authData, password: e.target.value })}
                      className="h-12 border-[#2d2d2d]/12 bg-white text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2d2d2d] px-5 py-3.5 text-base font-bold text-[#f5f2ed] shadow-[0_14px_30px_rgba(45,45,45,0.18)] transition-colors duration-200 hover:bg-[#3a3a3a]"
                  >
                    {isLogin ? 'Login to Dashboard' : 'Create Account'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-6 rounded-2xl border border-[#5a5a5a]/10 bg-white px-4 py-3 text-sm text-slate-600">
                  <p className="font-medium text-[#2d2d2d]">Recommended for your submission screen</p>
                  <p className="mt-1">Update the academic labels with your exact college, course, guide, and batch details before final submission.</p>
                </div>

                <div className="mt-6 flex flex-col gap-4 border-t border-[#2d2d2d]/10 pt-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                  <p>{isLogin ? 'Need a new account for project access?' : 'Already registered for the portal?'}</p>
                  <button
                    type="button"
                    onClick={() => setIsLogin(!isLogin)}
                    className="inline-flex items-center gap-2 font-semibold text-[#5a5a5a] transition-colors hover:text-[#444]"
                  >
                    {isLogin ? 'Register here' : 'Back to login'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>
          <Toaster position="top-right" />
        </div>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab} user={user} onLogout={handleLogout}>
      <Toaster position="top-right" />

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Total Documents</p>
                    <h3 className="text-2xl font-bold">{documents.length}</h3>
                  </div>
                  <div className="rounded-full bg-[#e8e4de] p-3 text-[#2d2d2d]">
                    <FileUp className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Pending Review</p>
                    <h3 className="text-2xl font-bold">
                      {documents.filter(d => d.status === 'Submitted').length}
                    </h3>
                  </div>
                  <div className="rounded-full bg-[#e8e4de] p-3 text-[#5a5a5a]">
                    <Clock className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">Approved</p>
                    <h3 className="text-2xl font-bold">
                      {documents.filter(d => d.status === 'Approved').length}
                    </h3>
                  </div>
                  <div className="rounded-full bg-[#e8e4de] p-3 text-[#3a3a3a]">
                    <CheckCircle className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Documents</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search documents..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Uploaded By</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocs.slice(0, 5).map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">{doc.title}</TableCell>
                      <TableCell>{doc.uploadedByName}</TableCell>
                      <TableCell>{doc.department}</TableCell>
                      <TableCell>
                        <Badge variant={
                          doc.status === 'Approved' ? 'default' :
                          doc.status === 'Rejected' ? 'destructive' : 'secondary'
                        }>
                          {doc.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(doc.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => window.open(doc.fileUrl || '#', '_blank')}>
                            <Eye className="mr-2 h-4 w-4" /> View
                          </Button>
                          {(user?.role === 'admin' || user?.role === 'user') && doc.status === 'Submitted' && (
                            <>
                              <Button size="sm" className="bg-[#3a3a3a] text-white hover:bg-[#4a4a4a]" onClick={() => updateStatus(doc.id, 'Approved')}>
                                <CheckCircle className="mr-2 h-4 w-4" /> Approve
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => updateStatus(doc.id, 'Rejected')}>
                                <XCircle className="mr-2 h-4 w-4" /> Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload New Document</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Title</label>
                  <Input
                    name="title"
                    required
                    placeholder="Project Proposal"
                    value={uploadData.title}
                    onChange={e => setUploadData({ ...uploadData, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Department</label>
                  <input type="hidden" name="department" value={uploadData.department} />
                  <Select
                    required
                    value={uploadData.department}
                    onValueChange={value => setUploadData({ ...uploadData, department: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Finance">Finance</SelectItem>
                      <SelectItem value="HR">HR</SelectItem>
                      <SelectItem value="Operations">Operations</SelectItem>
                      <SelectItem value="IT">IT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    name="description"
                    required
                    placeholder="Brief description of the document"
                    value={uploadData.description}
                    onChange={e => setUploadData({ ...uploadData, description: e.target.value })}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">File</label>
                  <Input name="file" type="file" required />
                </div>
                <Button type="submit" className="bg-[#2d2d2d] hover:bg-[#3a3a3a] md:col-span-2">
                  Upload Document
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>All Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Uploaded By</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">{doc.title}</TableCell>
                      <TableCell>
                        <Badge variant={
                          doc.status === 'Approved' ? 'default' :
                          doc.status === 'Rejected' ? 'destructive' : 'secondary'
                        }>
                          {doc.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{doc.uploadedByName}</TableCell>
                      <TableCell>{new Date(doc.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => window.open(doc.fileUrl || '#', '_blank')}>
                            <Eye className="mr-2 h-4 w-4" /> View
                          </Button>
                          {(user?.role === 'admin' || user?.role === 'user') && doc.status === 'Submitted' && (
                            <>
                              <Button size="sm" className="bg-[#3a3a3a] text-white hover:bg-[#4a4a4a]" onClick={() => updateStatus(doc.id, 'Approved')}>
                                <CheckCircle className="mr-2 h-4 w-4" /> Approve
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => updateStatus(doc.id, 'Rejected')}>
                                <XCircle className="mr-2 h-4 w-4" /> Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'history' && (
        <Card>
          <CardHeader>
            <CardTitle>Document Movement History</CardTitle>
          </CardHeader>
          <CardContent>
            {historyLogs.length === 0 ? (
              <div className="py-10 text-center text-slate-500">No history records available yet.</div>
            ) : (
              <div className="space-y-4">
                {historyLogs.map(log => (
                  <div key={log.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h4 className="font-semibold text-slate-900">{log.title}</h4>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{log.department}</p>
                      </div>
                      <div className="text-right text-xs text-slate-400">
                        <p>{new Date(log.timestamp).toLocaleString()}</p>
                        <p>{log.action}</p>
                      </div>
                    </div>
                    <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-3">
                      <div>
                        <p className="text-xs uppercase text-slate-500">Updated By</p>
                        <p className="font-medium">{log.updatedByName}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase text-slate-500">Comment</p>
                        <p>{log.comment || 'No comment provided'}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase text-slate-500">Document ID</p>
                        <p className="truncate font-medium">{log.documentId}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900">Account Information</h2>
                  <div className="mt-4 space-y-3 text-sm text-slate-700">
                    <div>
                      <p className="text-xs uppercase text-slate-500">Username</p>
                      <p className="font-medium">{user?.username || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-slate-500">Email</p>
                      <p className="font-medium">{user?.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-slate-500">Role</p>
                      <p className="font-medium capitalize">{user?.role || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-slate-500">Department</p>
                      <p className="font-medium">{user?.department || 'N/A'}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-slate-900">Edit Account</h2>
                  <form onSubmit={handleSettingsSubmit} className="mt-4 space-y-4 text-sm text-slate-700">
                    <div>
                      <label className="text-xs uppercase text-slate-500">Username</label>
                      <Input
                        value={settingsData.username}
                        onChange={e => setSettingsData({ ...settingsData, username: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase text-slate-500">Email</label>
                      <Input
                        type="email"
                        value={settingsData.email}
                        onChange={e => setSettingsData({ ...settingsData, email: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase text-slate-500">Department</label>
                      <Input
                        value={settingsData.department}
                        onChange={e => setSettingsData({ ...settingsData, department: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase text-slate-500">New Password</label>
                      <Input
                        type="password"
                        value={settingsData.password}
                        onChange={e => setSettingsData({ ...settingsData, password: e.target.value })}
                        placeholder="Leave blank to keep current password"
                      />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button type="submit" className="bg-[#2d2d2d] hover:bg-[#3a3a3a]">
                        <Edit3 className="mr-2 h-4 w-4" /> Save Changes
                      </Button>
                      <Button variant="outline" onClick={() => user && setSettingsData({ username: user.username, email: user.email, department: user.department, password: '' })}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                  <div className="mt-6 flex items-center gap-3">
                    <Button variant="outline" onClick={handleLogout}>Logout</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </Layout>
  );
}