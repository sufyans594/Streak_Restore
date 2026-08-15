'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5001';

export default function AppDashboard() {
  // Navigation & View State: 'loading' | 'auth' | 'setup' | 'dashboard' | 'add-friend' | 'edit-friend' | 'settings' | 'confirm-eligibility' | 'confirm-restore' | 'restoring' | 'success' | 'history'
  const [view, setView] = useState('loading');
  const [authSubView, setAuthSubView] = useState('login'); // 'login' | 'signup'
  const [loadingMsg, setLoadingMsg] = useState('Verifying your session...');

  // Auth credentials
  const [authForm, setAuthForm] = useState({ 
    email: '', 
    password: '', 
    firstName: '', 
    lastName: '', 
    confirmPassword: '' 
  });
  const [token, setToken] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // App Data State
  const [details, setDetails] = useState({ username: '', email: '', phone: '' });
  const [friends, setFriends] = useState([]);
  const [history, setHistory] = useState([]);

  // Dashboard Inputs (Flowchart typed entry)
  const [typedFriendUsername, setTypedFriendUsername] = useState('');
  const [restoreModeType, setRestoreModeType] = useState('normal'); // 'normal' (saved) | 'restore-only' (Branch A) | 'save-and-restore' (Branch B)

  // Form inputs for CRUD
  const [friendForm, setFriendForm] = useState({ id: null, name: '', username: '' });
  const [detailsForm, setDetailsForm] = useState({ username: '', email: '', phone: '' });

  // Selected Friend for Restoration
  const [activeFriend, setActiveFriend] = useState(null);

  // Live Stream Logs & States
  const [restoreStep, setRestoreStep] = useState(''); // 'PREPARING' | 'FORM READY' | 'WAITING FOR USER' | 'SUBMITTED' | 'FAILED'
  const [restoreLogs, setRestoreLogs] = useState([]);
  const [activeRow, setActiveRow] = useState(null); // Mobile row expansion index tracker
  const [activeEs, setActiveEs] = useState(null); // SSE stream tracker

  // Countdown timer for 2-hour wait (7200 seconds)
  const [timeLeft, setTimeLeft] = useState(7200);

  // Check login session on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('sr_token');
    const savedUser = localStorage.getItem('sr_user');

    if (savedToken && savedUser) {
      setToken(savedToken);
      const parsedUser = JSON.parse(savedUser);
      setCurrentUser(parsedUser);
      loadUserData(savedToken);
    } else {
      setView('auth');
    }
  }, []);

  // Run ticking timer when success screen is active
  useEffect(() => {
    if (view !== 'success') return;
    setTimeLeft(7200); // 2 hours
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view]);

  // Format time helper
  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // Fetch logged in user details, friends, history
  async function loadUserData(authToken) {
    try {
      // 1. Fetch details
      const resDetails = await fetch(`${BACKEND_URL}/api/details`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (!resDetails.ok) throw new Error('Token verification failed');
      const detailsData = await resDetails.json();
      setDetails(detailsData);
      setDetailsForm(detailsData);

      // 2. Fetch friends
      const resFriends = await fetch(`${BACKEND_URL}/api/friends`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const friendsData = await resFriends.json();
      setFriends(friendsData);

      // 3. Fetch history
      const resHistory = await fetch(`${BACKEND_URL}/api/history`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const historyData = await resHistory.json();
      setHistory(historyData);

      // Transition to next view
      if (!detailsData.username || !detailsData.email) {
        setView('setup');
      } else {
        setView('dashboard');
      }
    } catch (err) {
      console.warn('Backend server offline during session load. Falling back to local mocks.');
      loadLocalFallbacks();
    }
  }

  // Load state fallback if backend connection fails
  function loadLocalFallbacks() {
    const localDetails = localStorage.getItem('sr_details');
    const localFriends = localStorage.getItem('sr_friends');
    const localHistory = localStorage.getItem('sr_history');

    const parsedDetails = localDetails ? JSON.parse(localDetails) : { username: '', email: '', phone: '' };
    const parsedFriends = localFriends ? JSON.parse(localFriends) : [
      { id: '1', name: 'AHMED', username: 'ahmed123' },
      { id: '2', name: 'ALI', username: 'ali456' },
      { id: '3', name: 'HAMZA', username: 'hamza789' }
    ];
    const parsedHistory = localHistory ? JSON.parse(localHistory) : [
      { id: 'h1', friendName: 'AHMED', friendUsername: 'ahmed123', status: 'WAITING FOR RESPONSE', timestamp: '2026-08-16T00:20:00Z' },
      { id: 'h2', friendName: 'ALI', friendUsername: 'ali456', status: 'RESOLVED', timestamp: '2026-08-12T15:30:00Z' }
    ];

    setDetails(parsedDetails);
    setDetailsForm(parsedDetails);
    setFriends(parsedFriends);
    setHistory(parsedHistory);

    if (!parsedDetails.username || !parsedDetails.email) {
      setView('setup');
    } else {
      setView('dashboard');
    }
  }

  // Persist fallback mock data
  function saveLocalDetails(data) {
    localStorage.setItem('sr_details', JSON.stringify(data));
    setDetails(data);
  }
  function saveLocalFriends(data) {
    localStorage.setItem('sr_friends', JSON.stringify(data));
    setFriends(data);
  }
  function saveLocalHistory(data) {
    localStorage.setItem('sr_history', JSON.stringify(data));
    setHistory(data);
  }

  // Handle signup/login submissions
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authForm.email || !authForm.password) {
      alert('Email and Password are required.');
      return;
    }

    if (authSubView === 'signup') {
      if (!authForm.firstName || !authForm.lastName) {
        alert('First Name and Last Name are required for registration.');
        return;
      }
      if (authForm.password !== authForm.confirmPassword) {
        alert('Passwords do not match. Please verify.');
        return;
      }
    }

    setLoadingMsg(authSubView === 'login' ? 'Logging into account...' : 'Creating new profile...');
    const originalView = view;
    setView('loading');

    const endpoint = authSubView === 'login' ? '/api/auth/login' : '/api/auth/signup';
    
    try {
      const res = await fetch(`${BACKEND_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authForm.email,
          password: authForm.password,
          firstName: authForm.firstName,
          lastName: authForm.lastName
        })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        alert(data.error || 'Authentication failed.');
        setView(originalView);
        return;
      }

      localStorage.setItem('sr_token', data.token);
      localStorage.setItem('sr_user', JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);

      // Load user details
      await loadUserData(data.token);

    } catch (err) {
      console.warn('Backend server offline during auth. Performing simulated login.');
      // Offline local auth simulator
      const mockToken = 'mock-jwt-token-xyz';
      const mockUser = { 
        id: 'mock-user-1', 
        email: authForm.email,
        firstName: authForm.firstName || '',
        lastName: authForm.lastName || ''
      };
      
      localStorage.setItem('sr_token', mockToken);
      localStorage.setItem('sr_user', JSON.stringify(mockUser));
      setToken(mockToken);
      setCurrentUser(mockUser);
      
      // Print simulated email notification alert
      console.log('\n==================================================');
      if (authSubView === 'signup') {
        console.log(`[SIMULATOR] Dispatched welcome email to: ${authForm.email}`);
        console.log('Subject: Welcome to STREAK RESTORE! 🎉');
        console.log(`Body: Hello ${authForm.firstName || 'User'} ${authForm.lastName || ''}, your account has been created.`);
      } else {
        console.log(`[SIMULATOR] Dispatched login alert notification to: ${authForm.email}`);
        console.log('Subject: STREAK RESTORE — Login Alert 🔑');
        console.log('Body: You have successfully logged into your account.');
      }
      console.log('==================================================\n');

      loadLocalFallbacks();
    }
  };

  // Sign out
  const handleLogout = () => {
    localStorage.removeItem('sr_token');
    localStorage.removeItem('sr_user');
    setToken(null);
    setCurrentUser(null);
    setView('auth');
    setAuthForm({ email: '', password: '' });
  };

  // Onboarding & Settings updates
  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!detailsForm.username || !detailsForm.email) {
      alert('Snapchat Username and Email are required.');
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/details`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(detailsForm)
      });
      if (!res.ok) throw new Error('Details update failed');
      const data = await res.json();
      setDetails(data);
    } catch (e) {
      saveLocalDetails(detailsForm);
    }

    setView('dashboard');
  };

  // Friends CRUD operations
  const handleSaveFriend = async (e) => {
    e.preventDefault();
    if (!friendForm.name || !friendForm.username) {
      alert('Name and Username are required.');
      return;
    }

    const uppercaseName = friendForm.name.toUpperCase();
    const lowercaseUser = friendForm.username.replace('@', '').toLowerCase();

    if (friendForm.id) {
      // Edit mode
      try {
        const res = await fetch(`${BACKEND_URL}/api/friends/${friendForm.id}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: uppercaseName, username: lowercaseUser })
        });
        if (!res.ok) throw new Error('Edit failed');
        const updated = await res.json();
        setFriends(friends.map(f => f.id === friendForm.id || f._id === friendForm.id ? updated : f));
      } catch (err) {
        const updatedList = friends.map(f => f.id === friendForm.id ? { ...f, name: uppercaseName, username: lowercaseUser } : f);
        saveLocalFriends(updatedList);
      }
    } else {
      // Add mode
      try {
        const res = await fetch(`${BACKEND_URL}/api/friends`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: uppercaseName, username: lowercaseUser })
        });
        if (!res.ok) throw new Error('Add failed');
        const newFriend = await res.json();
        setFriends([...friends, newFriend]);
      } catch (err) {
        const newFriend = { id: Date.now().toString(), name: uppercaseName, username: lowercaseUser };
        saveLocalFriends([...friends, newFriend]);
      }
    }

    setView('dashboard');
    setFriendForm({ id: null, name: '', username: '' });
  };

  const handleDeleteFriend = async (friendId) => {
    if (!confirm('Are you sure you want to delete this friend?')) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/friends/${friendId}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Delete failed');
      setFriends(friends.filter(f => f.id !== friendId && f._id !== friendId));
    } catch (err) {
      const filtered = friends.filter(f => f.id !== friendId);
      saveLocalFriends(filtered);
    }
    setActiveRow(null);
  };

  // Flowchart triggers: Restore Only vs Save & Restore
  const triggerRestoreMode = async (mode) => {
    if (!typedFriendUsername.trim()) {
      alert("Please enter your friend's Snapchat username.");
      return;
    }

    const cleanUsername = typedFriendUsername.replace('@', '').trim().toLowerCase();
    setRestoreModeType(mode);

    if (mode === 'restore-only') {
      // Branch A: Restore Only
      // Create a temporary mock friend object (not saved in list)
      setActiveFriend({
        id: 'RESTORE_ONLY',
        name: 'FRIEND',
        username: cleanUsername
      });
      setView('confirm-eligibility');
    } else if (mode === 'save-and-restore') {
      // Branch B: Save Friend & Restore
      // First save the friend to database
      const nickname = cleanUsername.toUpperCase();
      let newFriend = null;

      try {
        const res = await fetch(`${BACKEND_URL}/api/friends`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ name: nickname, username: cleanUsername })
        });
        if (!res.ok) throw new Error('Failed to save friend');
        newFriend = await res.json();
        setFriends([...friends, newFriend]);
      } catch (err) {
        newFriend = { id: Date.now().toString(), name: nickname, username: cleanUsername };
        saveLocalFriends([...friends, newFriend]);
      }

      setActiveFriend(newFriend);
      setView('confirm-eligibility');
    }
  };

  // Launch stream connection to backend automation
  const startRestorationStream = () => {
    setView('restoring');
    setRestoreStep('PREPARING');
    setRestoreLogs(['[SYSTEM] Initializing automated browser connection...']);

    const friendId = activeFriend.id || activeFriend._id;
    let streamUrl = `${BACKEND_URL}/api/restore/stream?friendId=${friendId}&token=${token}`;
    
    // If it's a Restore Only branch, pass the user details directly
    if (friendId === 'RESTORE_ONLY') {
      streamUrl += `&friendUsername=${activeFriend.username}&friendName=FRIEND`;
    }

    const eventSource = new EventSource(streamUrl);
    setActiveEs(eventSource);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setRestoreStep(data.status);
      setRestoreLogs((prev) => [...prev, `[${data.status}] ${data.message}`]);

      if (data.status === 'SUBMITTED') {
        eventSource.close();
        setActiveEs(null);
        
        // Save to history locally
        const newHistory = {
          id: 'h' + Date.now(),
          friendName: activeFriend.name,
          friendUsername: activeFriend.username,
          status: 'WAITING FOR RESPONSE',
          timestamp: new Date().toISOString()
        };
        setHistory([newHistory, ...history]);
        localStorage.setItem('sr_history', JSON.stringify([newHistory, ...history]));

        setTimeout(() => {
          setView('success');
          setTypedFriendUsername(''); // clear typed field
        }, 1500);
      }

      if (data.status === 'FAILED' || data.status === 'ERROR') {
        eventSource.close();
        setActiveEs(null);
        setRestoreStep('FAILED');
      }
    };

    eventSource.onerror = (err) => {
      console.error('EventSource connection error:', err);
      runMockRestoration();
      eventSource.close();
      setActiveEs(null);
    };
  };

  // User manually clicked submit button override
  const forceCompleteRestoration = () => {
    if (activeEs) {
      try {
        activeEs.close();
      } catch (e) {}
      setActiveEs(null);
    }

    // Save to history locally
    const newHistory = {
      id: 'h' + Date.now(),
      friendName: activeFriend.name,
      friendUsername: activeFriend.username,
      status: 'WAITING FOR RESPONSE',
      timestamp: new Date().toISOString()
    };
    const updatedHistory = [newHistory, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('sr_history', JSON.stringify(updatedHistory));

    setView('success');
    setTypedFriendUsername('');
  };

  // Mock simulator flow
  const runMockRestoration = () => {
    setRestoreLogs((prev) => [...prev, '[SYSTEM SIMULATOR] Running in mock browser environment...']);
    const steps = [
      { step: 'PREPARING', msg: 'Launching virtual chromium context...' },
      { step: 'FORM READY', msg: 'Snapchat support center resolved. prefilling fields...' },
      { step: 'FORM READY', msg: `Injected Username: @${details.username}, Email: ${details.email}, Phone: ${details.phone}` },
      { step: 'FORM READY', msg: `Injected Chat Type: Chat with one friend` },
      { step: 'FORM READY', msg: `Injected Friend Username: @${activeFriend.username}` },
      { step: 'WAITING FOR USER', msg: 'CAPTCHA challenge detected in browser window.' },
      { step: 'SUBMITTED', msg: 'Form successfully submitted. Awaiting reply!' }
    ];

    let current = 0;
    const interval = setInterval(() => {
      if (current < steps.length) {
        setRestoreStep(steps[current].step);
        setRestoreLogs((prev) => [...prev, `[${steps[current].step}] ${steps[current].msg}`]);
        
        if (steps[current].step === 'SUBMITTED') {
          clearInterval(interval);
          const newHistory = {
            id: 'h' + Date.now(),
            friendName: activeFriend.name,
            friendUsername: activeFriend.username,
            status: 'WAITING FOR RESPONSE',
            timestamp: new Date().toISOString()
          };
          const updatedHistory = [newHistory, ...history];
          setHistory(updatedHistory);
          saveLocalHistory(updatedHistory);
          
          setTimeout(() => {
            setView('success');
            setTypedFriendUsername(''); // clear input field
          }, 1500);
        }
        current++;
      }
    }, 2000);
  };

  return (
    <div className="app-layout">
      {/* Brand Header */}
      <header className="app-header">
        <Link href="/" className="brand-logo font-display">
          STREAK<br />RESTORE
        </Link>
        
        {view !== 'auth' && view !== 'loading' && (
          <div className="header-nav">
            <button 
              onClick={() => setView('dashboard')} 
              className={`nav-item font-display ${view === 'dashboard' ? 'active' : ''}`}
            >
              FRIENDS
            </button>
            <button 
              onClick={() => setView('history')} 
              className={`nav-item font-display ${view === 'history' ? 'active' : ''}`}
            >
              HISTORY
            </button>
            <button 
              onClick={() => {
                setDetailsForm(details);
                setView('settings');
              }} 
              className={`nav-item font-display ${view === 'settings' ? 'active' : ''}`}
            >
              SETTINGS
            </button>
            <button 
              onClick={handleLogout} 
              className="nav-item font-display logout-nav-item"
              style={{ backgroundColor: 'var(--color-accent)', color: '#fff', borderLeft: '3px solid var(--color-text)' }}
            >
              LOGOUT
            </button>
          </div>
        )}
      </header>

      {/* Main Panel View Container */}
      <main className="app-container">
        
        {/* VIEW: LOADING */}
        {view === 'loading' && (
          <div className="panel-centered">
            <div className="spinning-logo font-display">⏳</div>
            <p className="loading-message font-display">{loadingMsg}</p>
          </div>
        )}

        {/* VIEW: SIGN IN / SIGN UP */}
        {view === 'auth' && (
          <div className="panel-card">
            <h1 className="form-heading font-display">
              {authSubView === 'login' ? 'SIGN IN.' : 'REGISTER.'}
            </h1>
            <p className="form-subheading">
              {authSubView === 'login' 
                ? 'Sign in to access your details and trigger streak restorations.'
                : 'Create an account to start storing your profiles.'}
            </p>
            <form onSubmit={handleAuthSubmit}>
              {authSubView === 'signup' && (
                <>
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. John" 
                      value={authForm.firstName}
                      onChange={(e) => setAuthForm({ ...authForm, firstName: e.target.value })}
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="e.g. Doe" 
                      value={authForm.lastName}
                      onChange={(e) => setAuthForm({ ...authForm, lastName: e.target.value })}
                      required 
                    />
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="name@email.com" 
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  placeholder="••••••••" 
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  required 
                />
              </div>
              {authSubView === 'signup' && (
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="••••••••" 
                    value={authForm.confirmPassword}
                    onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                    required 
                  />
                </div>
              )}
              <div className="form-actions">
                <button type="submit" className="btn-primary font-display btn-block interactive-hover">
                  {authSubView === 'login' ? 'LOGIN →' : 'REGISTER →'}
                </button>
              </div>
              <div style={{ marginTop: '20px', textAlign: 'center', fontWeight: 'bold' }}>
                {authSubView === 'login' ? (
                  <p>
                    Don't have an account?{' '}
                    <span 
                      onClick={() => setAuthSubView('signup')} 
                      style={{ textDecoration: 'underline', color: 'var(--color-accent)', cursor: 'pointer' }}
                    >
                      Sign Up
                    </span>
                  </p>
                ) : (
                  <p>
                    Already have an account?{' '}
                    <span 
                      onClick={() => setAuthSubView('login')} 
                      style={{ textDecoration: 'underline', color: 'var(--color-accent)', cursor: 'pointer' }}
                    >
                      Login
                    </span>
                  </p>
                )}
              </div>
            </form>
          </div>
        )}

        {/* VIEW: ONBOARDING SETUP */}
        {view === 'setup' && (
          <div className="panel-card">
            <h1 className="form-heading">LET'S<br />GET YOU<br />SET UP.</h1>
            <p className="form-subheading">Enter your Snapchat info once. We remember them securely.</p>
            <form onSubmit={handleSaveDetails}>
              <div className="form-group">
                <label className="form-label">Snapchat Username</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="@username" 
                  value={detailsForm.username}
                  onChange={(e) => setDetailsForm({ ...detailsForm, username: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  placeholder="name@email.com" 
                  value={detailsForm.email}
                  onChange={(e) => setDetailsForm({ ...detailsForm, email: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="+923000000000" 
                  value={detailsForm.phone}
                  onChange={(e) => setDetailsForm({ ...detailsForm, phone: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary font-display btn-block interactive-hover">
                  SAVE &rarr;
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW: DASHBOARD (FRIENDS LIST) */}
        {view === 'dashboard' && (
          <div className="dashboard-content">
            <div className="dashboard-hero">
              <h1 className="welcome-heading font-display">
                WELCOME,<br />
                <span className="user-span">{details.username ? details.username.toUpperCase() : 'SUFYAN'}</span>.
              </h1>
            </div>

            {/* FLOWCHART RESTORE SECTION: Direct input username */}
            <div className="panel-card" style={{ padding: '30px', border: '3px dashed var(--color-text)', boxShadow: '6px 6px 0 var(--color-text)' }}>
              <span className="form-label" style={{ display: 'block', marginBottom: '15px' }}>ENTER FRIEND'S SNAPCHAT USERNAME</span>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="@friend_username" 
                  value={typedFriendUsername}
                  onChange={(e) => setTypedFriendUsername(e.target.value)}
                  style={{ padding: '15px', fontSize: '1.2rem' }}
                />
              </div>
              
              <div className="form-actions-split" style={{ marginTop: '10px' }}>
                <button 
                  onClick={() => triggerRestoreMode('restore-only')} 
                  className="btn-secondary font-display interactive-hover"
                  style={{ padding: '12px 20px', fontSize: '1rem', justifyContent: 'center' }}
                >
                  RESTORE ONLY
                </button>
                <button 
                  onClick={() => triggerRestoreMode('save-and-restore')} 
                  className="btn-primary font-display interactive-hover"
                  style={{ padding: '12px 20px', fontSize: '1rem', justifyContent: 'center' }}
                >
                  SAVE & RESTORE →
                </button>
              </div>
            </div>

            {/* Friends list header */}
            <div className="dashboard-sub" style={{ marginTop: '20px' }}>
              <span className="sub-title">SAVED FRIENDS</span>
              <button 
                onClick={() => {
                  setFriendForm({ id: null, name: '', username: '' });
                  setView('add-friend');
                }} 
                className="btn-secondary add-btn interactive-hover"
              >
                + ADD FRIEND
              </button>
            </div>

            {/* Friends custom table-list */}
            <div className="friend-table">
              {friends.length === 0 ? (
                <div className="empty-state">
                  <p>No saved friends. Enter a friend username above to restore or add friends here.</p>
                </div>
              ) : (
                friends.map((friend, index) => {
                  const displayNum = String(index + 1).padStart(2, '0');
                  const isExpanded = activeRow === index;
                  return (
                    <div 
                      key={friend.id || friend._id} 
                      className={`friend-row-item ${isExpanded ? 'expanded' : ''}`}
                      onMouseEnter={() => setActiveRow(index)}
                      onMouseLeave={() => setActiveRow(null)}
                      onClick={() => handleRowClick(index)}
                    >
                      <div className="row-main">
                        <span className="row-index font-display">{displayNum}</span>
                        <div className="row-ident">
                          <span className="row-name font-display">{friend.name}</span>
                          <span className="row-user">@{friend.username}</span>
                        </div>
                        
                        {/* Desktop Restore Button (Visible on Hover) */}
                        <div className="row-action-desktop">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveFriend(friend);
                              setView('confirm-eligibility');
                            }} 
                            className="btn-primary btn-sm interactive-hover"
                          >
                            RESTORE &rarr;
                          </button>
                        </div>
                      </div>

                      {/* Mobile Expand Action Drawer */}
                      <div className="row-actions-drawer">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFriend(friend);
                            setView('confirm-eligibility');
                          }} 
                          className="btn-primary drawer-btn"
                        >
                          RESTORE &rarr;
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setFriendForm({
                              id: friend.id || friend._id,
                              name: friend.name,
                              username: friend.username
                            });
                            setView('edit-friend');
                          }} 
                          className="btn-secondary drawer-btn"
                        >
                          EDIT
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteFriend(friend.id || friend._id);
                          }} 
                          className="btn-secondary delete-btn drawer-btn"
                        >
                          DELETE
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* VIEW: ELIGIBILITY CHECK */}
        {view === 'confirm-eligibility' && activeFriend && (
          <div className="panel-card">
            <h1 className="form-heading text-accent">IS YOUR STREAK ELIGIBLE?</h1>
            <p className="form-subheading" style={{ marginBottom: '30px' }}>
              First, check Snapchat for the Restore button. If the Restore button isn't available inside the Snapchat application, the Streak may no longer be eligible for restoration.
            </p>
            <div className="captcha-warning-alert" style={{ marginBottom: '40px' }}>
              <span>CHECK SNAPCHAT BEFORE PROCEEDING</span>
              <p>Snapchat support policies restrict ticket restoration to streaks that are verified as lost/eligible. Have you checked your app?</p>
            </div>
            <div className="form-actions-split">
              <button 
                onClick={() => setView('confirm-restore')} 
                className="btn-primary font-display interactive-hover"
              >
                YES — CONTINUE
              </button>
              <button 
                onClick={() => setView('dashboard')} 
                className="btn-secondary font-display interactive-hover"
              >
                NO — CANCEL
              </button>
            </div>
          </div>
        )}

        {/* VIEW: ADD / EDIT FRIEND */}
        {(view === 'add-friend' || view === 'edit-friend') && (
          <div className="panel-card">
            <h1 className="form-heading">
              {view === 'add-friend' ? 'ADD' : 'EDIT'}<br />A FRIEND.
            </h1>
            <form onSubmit={handleSaveFriend}>
              <div className="form-group">
                <label className="form-label">NICKNAME</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. AHMED" 
                  value={friendForm.name}
                  onChange={(e) => setFriendForm({ ...friendForm, name: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">FRIEND USERNAME</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="@friend123" 
                  value={friendForm.username}
                  onChange={(e) => setFriendForm({ ...friendForm, username: e.target.value })}
                  required 
                />
              </div>
              <div className="form-actions-split">
                <button type="submit" className="btn-primary font-display interactive-hover">
                  SAVE &rarr;
                </button>
                <button 
                  type="button" 
                  onClick={() => setView('dashboard')} 
                  className="btn-secondary font-display interactive-hover"
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW: EDIT SETTINGS / DETAILS */}
        {view === 'settings' && (
          <div className="panel-card">
            <h1 className="form-heading">YOUR<br />DETAILS.</h1>
            <form onSubmit={handleSaveDetails}>
              <div className="form-group">
                <label className="form-label">USERNAME</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={detailsForm.username}
                  onChange={(e) => setDetailsForm({ ...detailsForm, username: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">EMAIL</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={detailsForm.email}
                  onChange={(e) => setDetailsForm({ ...detailsForm, email: e.target.value })}
                  required 
                />
              </div>
              <div className="form-group">
                <label className="form-label">PHONE</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={detailsForm.phone}
                  onChange={(e) => setDetailsForm({ ...detailsForm, phone: e.target.value })}
                />
              </div>
              <div className="form-actions-split">
                <button type="submit" className="btn-primary font-display interactive-hover">
                  SAVE CHANGES &rarr;
                </button>
                <button 
                  type="button" 
                  onClick={() => setView('dashboard')} 
                  className="btn-secondary font-display interactive-hover"
                >
                  BACK
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW: CONFIRM RESTORE / REVIEW SCREEN */}
        {view === 'confirm-restore' && activeFriend && (
          <div className="panel-card">
            <h1 className="form-heading">READY TO SUBMIT</h1>
            <p className="form-subheading">Double-check the details below. Snapchat support requires exact usernames.</p>
            
            <div className="confirm-details-box">
              <div className="confirm-section">
                <span className="confirm-label">YOUR ACCOUNT</span>
                <span className="confirm-val">@{details.username}</span>
                <span className="confirm-sub-val" style={{ fontSize: '1rem', color: 'rgba(17,17,17,0.6)', fontWeight: 600 }}>
                  Email: {details.email} {details.phone ? `| Phone: ${details.phone}` : ''}
                </span>
              </div>
              <div className="confirm-section">
                <span className="confirm-label">FRIEND</span>
                <span className="confirm-val">@{activeFriend.username} {activeFriend.name !== 'FRIEND' ? `(${activeFriend.name})` : ''}</span>
              </div>
              <div className="confirm-section">
                <span className="confirm-label">CHAT TYPE</span>
                <span className="confirm-val">Chat with one friend</span>
              </div>
            </div>

            <div className="form-actions-split">
              <button 
                onClick={startRestorationStream} 
                className="btn-primary font-display interactive-hover"
              >
                SUBMIT &rarr;
              </button>
              <button 
                onClick={() => setView('dashboard')} 
                className="btn-secondary font-display interactive-hover"
              >
                &larr; BACK
              </button>
            </div>
          </div>
        )}

        {/* VIEW: RESTORING AUTOMATION STREAM */}
        {view === 'restoring' && activeFriend && (
          <div className="panel-card console-panel">
            <h1 className="form-heading">RESTORING.</h1>
            <p className="form-subheading">Filling form fields automatically. Live console steps:</p>
            
            {/* Steps Visual Progress Tracker */}
            <div className="steps-tracker">
              <div className={`step-circle ${restoreStep === 'PREPARING' ? 'active' : (restoreStep ? 'done' : '')}`}>
                1 <span className="step-tag">PREPARING</span>
              </div>
              <div className={`step-circle ${restoreStep === 'FORM READY' ? 'active' : (restoreStep === 'PREPARING' ? '' : 'done')}`}>
                2 <span className="step-tag">CONNECT</span>
              </div>
              <div className={`step-circle ${restoreStep === 'WAITING FOR USER' ? 'active' : (restoreStep === 'SUBMITTED' ? 'done' : '')}`}>
                3 <span className="step-tag">YOUR TURN</span>
              </div>
              <div className={`step-circle ${restoreStep === 'SUBMITTED' ? 'active' : ''}`}>
                4 <span className="step-tag">SUBMITTED</span>
              </div>
            </div>

             {restoreStep === 'WAITING FOR USER' && (
               <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                 <div className="captcha-warning-alert" style={{ marginBottom: '0px' }}>
                   <span>⚠️ ACTION REQUIRED</span>
                   <p>Snapchat requires you to complete a security check. Please solve the CAPTCHA in the opened browser window, then submit.</p>
                 </div>
                 <button 
                   onClick={forceCompleteRestoration} 
                   className="btn-primary font-display interactive-hover"
                   style={{ padding: '15px', fontSize: '1.1rem', width: '100%', justifyContent: 'center', boxShadow: '5px 5px 0 var(--color-text)' }}
                 >
                   I HAVE CLICKED SUBMIT — FINISH &rarr;
                 </button>
               </div>
             )}

            {/* Live Terminal Log screen */}
            <div className="console-terminal">
              {restoreLogs.map((log, index) => (
                <div key={index} className={`console-line ${log.includes('FAILED') || log.includes('ERROR') ? 'line-err' : log.includes('SUBMITTED') || log.includes('SUCCESS') ? 'line-success' : ''}`}>
                  {log}
                </div>
              ))}
            </div>

            {restoreStep === 'FAILED' && (
              <div className="form-actions-split" style={{ marginTop: '20px' }}>
                <button 
                  onClick={startRestorationStream} 
                  className="btn-primary font-display interactive-hover"
                >
                  RETRY &rarr;
                </button>
                <button 
                  onClick={() => setView('dashboard')} 
                  className="btn-secondary font-display interactive-hover"
                >
                  BACK TO DASHBOARD
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW: RESTORATION SUCCESS / COUNTDOWN TIMER */}
        {view === 'success' && activeFriend && (
          <div className="panel-card success-panel text-center">
            <div className="success-badge font-display">&#10003;</div>
            <h1 className="success-heading">REQUEST<br />SUBMITTED.</h1>
            
            <p className="form-subheading" style={{ color: '#111', fontWeight: 600, fontSize: '1.2rem', marginBottom: '20px' }}>
              Snapchat may take up to 2 hours to respond.<br />
              Please wait before submitting another request for this Streak.
            </p>

            {/* LIVE COUNTDOWN TIMER */}
            <div className="countdown-container" style={{ margin: '30px 0' }}>
              <div className="countdown-timer font-display" style={{ 
                fontSize: '4.5rem', 
                letterSpacing: '0.05em', 
                border: '4px solid #111', 
                display: 'inline-block', 
                padding: '15px 30px', 
                backgroundColor: '#FAF9F6', 
                boxShadow: '6px 6px 0 #111' 
              }}>
                {formatTime(timeLeft)}
              </div>
            </div>
            
            <div className="success-details" style={{ borderColor: '#111' }}>
              <span className="success-name font-display">{activeFriend.name}</span>
              <span className="success-user">@{activeFriend.username}</span>
              <span className="success-date" style={{ color: '#111' }}>SUBMITTED &bull; {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}</span>
            </div>

            <div className="success-actions">
              <button 
                onClick={() => setView('dashboard')} 
                className="btn-secondary font-display interactive-hover"
                style={{ backgroundColor: '#FAF9F6' }}
              >
                DONE
              </button>
            </div>
          </div>
        )}

        {/* VIEW: HISTORY */}
        {view === 'history' && (
          <div className="dashboard-content">
            <div className="dashboard-hero">
              <h1 className="welcome-heading font-display">RESTORATION<br />HISTORY.</h1>
              <div className="dashboard-sub">
                <span className="sub-title">PAST SUBMISSIONS</span>
                <button 
                  onClick={() => setView('dashboard')} 
                  className="btn-secondary add-btn interactive-hover"
                >
                  BACK TO DASHBOARD
                </button>
              </div>
            </div>

            <div className="history-table">
              {history.length === 0 ? (
                <div className="empty-state">
                  <p>No restorations recorded in your history yet.</p>
                </div>
              ) : (
                history.map((item, index) => {
                  const date = new Date(item.timestamp);
                  const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
                  
                  // Map statuses
                  const statusClass = 
                    item.status === 'RESOLVED' || item.status === 'RESTORED' ? 'status-green' :
                    item.status === 'FAILED' ? 'status-red' :
                    item.status === 'CANCELLED' ? 'status-gray' : 'status-yellow';

                  return (
                    <div key={item.id || item._id} className="history-row-item">
                      <div className="history-date font-display">{formattedDate}</div>
                      <div className="history-friend">
                        <span className="hist-name font-display">{item.friendName}</span>
                        <span className="hist-user">@{item.friendUsername}</span>
                      </div>
                      <div className={`history-status font-display ${statusClass}`}>
                        {item.status}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </main>

      <style jsx global>{`
        .app-layout {
          min-height: 100vh;
          width: 100vw;
          display: flex;
          flex-direction: column;
          position: relative;
        }

        .app-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 30px 40px;
          z-index: 100;
        }

        .brand-logo {
          font-size: 1.5rem;
          color: var(--color-text);
          letter-spacing: -0.05em;
          line-height: 0.9;
          text-decoration: none;
        }

        .header-nav {
          display: flex;
          gap: 20px;
          background-color: var(--color-text);
          border: 3px solid var(--color-text);
          padding: 5px;
          box-shadow: 4px 4px 0 rgba(0,0,0,0.15);
        }

        .nav-item {
          background: none;
          border: none;
          color: var(--color-base);
          font-weight: 700;
          font-size: 1.1rem;
          padding: 10px 20px;
          transition: background-color 0.2s ease, color 0.2s ease;
        }

        .nav-item.active {
          background-color: var(--color-primary);
          color: var(--color-text);
          border: 2px solid var(--color-text);
        }

        .app-container {
          flex: 1;
          display: flex;
          justify-content: center;
          padding: 0 40px 60px;
          max-width: 1000px;
          width: 100%;
          margin: 0 auto;
        }

        .panel-centered {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 20px;
          align-self: center;
        }

        .spinning-logo {
          font-size: 5rem;
          animation: spin 3s infinite linear;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .loading-message {
          font-size: 1.5rem;
          text-transform: uppercase;
          color: var(--color-muted);
        }

        .panel-card {
          width: 100%;
          background-color: var(--color-base);
          border: 4px solid var(--color-text);
          padding: 50px;
          box-shadow: 12px 12px 0px var(--color-text);
          align-self: center;
        }

        .form-heading {
          font-size: clamp(3rem, 7vw, 6rem);
          line-height: 0.85;
          margin-bottom: 20px;
        }

        .text-accent {
          color: var(--color-accent);
        }

        .form-subheading {
          font-size: 1.2rem;
          font-weight: 500;
          color: var(--color-muted);
          margin-bottom: 40px;
        }

        .form-actions-split {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-top: 30px;
        }

        .btn-block {
          width: 100%;
          justify-content: center;
        }

        .dashboard-content {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 40px;
        }

        .dashboard-hero {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .welcome-heading {
          font-size: clamp(2.2rem, 5.5vw, 4.2rem);
          line-height: 0.85;
        }

        .user-span {
          color: var(--color-primary);
          -webkit-text-stroke: 2.5px var(--color-text);
        }

        .dashboard-sub {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 4px solid var(--color-text);
          padding-bottom: 15px;
        }

        .sub-title {
          font-family: var(--font-display);
          font-size: 1.4rem;
          font-weight: 800;
        }

        .add-btn {
          padding: 8px 15px;
          font-size: 1rem;
          box-shadow: 4px 4px 0 var(--color-text);
        }

        .friend-table {
          display: flex;
          flex-direction: column;
          border: 4px solid var(--color-text);
          box-shadow: 10px 10px 0 var(--color-text);
          background-color: var(--color-base);
        }

        .friend-row-item {
          display: flex;
          flex-direction: column;
          border-bottom: 3px solid var(--color-text);
          background-color: var(--color-base);
          transition: background-color 0.25s ease;
        }

        .friend-row-item:last-child {
          border-bottom: none;
        }

        .friend-row-item.expanded {
          background-color: var(--color-primary);
        }

        .row-main {
          display: flex;
          align-items: center;
          padding: 25px 40px;
          gap: 30px;
        }

        .row-index {
          font-size: 2.5rem;
          opacity: 0.3;
          transition: transform 0.25s ease;
        }

        .friend-row-item.expanded .row-index {
          transform: rotate(-10deg) scale(1.1);
          opacity: 0.8;
        }

        .row-ident {
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .row-name {
          font-size: 2.2rem;
          line-height: 0.9;
        }

        .row-user {
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--color-muted);
        }

        .row-action-desktop {
          display: none;
        }

        /* Desktop Only hover behaviour */
        @media (min-width: 769px) {
          .friend-row-item:hover {
            background-color: var(--color-primary);
          }
          .friend-row-item:hover .row-action-desktop {
            display: block;
          }
          .friend-row-item:hover .row-index {
            transform: rotate(-15deg);
            opacity: 0.8;
          }
          .row-actions-drawer {
            display: none !important;
          }
        }

        /* Mobile Expand Drawer */
        .row-actions-drawer {
          display: none;
          grid-template-columns: 2fr 1fr 1fr;
          gap: 10px;
          padding: 0 40px 25px;
        }

        .friend-row-item.expanded .row-actions-drawer {
          display: grid;
        }

        .drawer-btn {
          padding: 10px;
          font-size: 0.9rem;
          box-shadow: 3px 3px 0 var(--color-text);
          text-align: center;
          justify-content: center;
        }

        .btn-sm {
          padding: 10px 20px;
          font-size: 1rem;
          box-shadow: 4px 4px 0 var(--color-text);
        }

        .confirm-details-box {
          border: 3px solid var(--color-text);
          padding: 25px;
          background-color: var(--color-primary);
          box-shadow: 6px 6px 0 var(--color-text);
          display: flex;
          flex-direction: column;
          gap: 20px;
          margin-bottom: 30px;
        }

        .confirm-section {
          display: flex;
          flex-direction: column;
          border-bottom: 2px dashed rgba(17,17,17,0.2);
          padding-bottom: 12px;
        }

        .confirm-section:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .confirm-label {
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--color-muted);
        }

        .confirm-val {
          font-family: var(--font-display);
          font-size: 1.8rem;
          color: var(--color-text);
        }

        /* Console styling */
        .console-panel {
          background-color: #1a1a1a;
          border-color: var(--color-text);
          color: #f1f1f1;
        }

        .console-panel .form-heading {
          color: var(--color-primary);
        }

        .console-panel .form-subheading {
          color: #888;
        }

        .steps-tracker {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          border-bottom: 2px solid #333;
          padding-bottom: 20px;
        }

        .step-circle {
          display: flex;
          flex-direction: column;
          align-items: center;
          font-family: var(--font-display);
          font-size: 1.2rem;
          color: #555;
          gap: 5px;
        }

        .step-circle.active {
          color: var(--color-primary);
        }

        .step-circle.done {
          color: #00CC44;
        }

        .step-tag {
          font-family: var(--font-sans);
          font-size: 0.8rem;
          font-weight: 700;
          text-transform: uppercase;
        }

        .console-terminal {
          background-color: #0d0d0d;
          border: 3px solid #333;
          height: 250px;
          padding: 20px;
          font-family: monospace;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 0.95rem;
        }

        .console-line {
          color: #aaa;
        }

        .line-err {
          color: var(--color-accent);
          font-weight: 700;
        }

        .line-success {
          color: #00CC44;
          font-weight: 700;
        }

        .captcha-warning-alert {
          background-color: var(--color-primary);
          color: var(--color-text);
          border: 3px solid var(--color-text);
          box-shadow: 4px 4px 0 rgba(0,0,0,0.2);
          padding: 15px 20px;
          margin-bottom: 25px;
          font-size: 1rem;
          font-weight: 500;
        }

        .captcha-warning-alert span {
          display: block;
          font-weight: 800;
          margin-bottom: 5px;
        }

        /* Success Panel */
        .success-panel {
          background-color: var(--color-primary);
        }

        .success-badge {
          font-size: clamp(5rem, 15vw, 8rem);
          color: #00CC44;
          animation: pop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        @keyframes pop {
          from { transform: scale(0); }
          to { transform: scale(1); }
        }

        .success-heading {
          font-size: clamp(3rem, 7vw, 5rem);
          line-height: 0.85;
          margin: 10px 0 30px;
        }

        .success-details {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 40px;
          border-top: 3px solid var(--color-text);
          border-bottom: 3px solid var(--color-text);
          padding: 20px 0;
        }

        .success-name {
          font-size: 2.2rem;
        }

        .success-user {
          font-size: 1.2rem;
          font-weight: 700;
          opacity: 0.7;
        }

        .success-date {
          font-size: 0.95rem;
          font-weight: 700;
          color: var(--color-muted);
        }

        /* History styling */
        .history-table {
          display: flex;
          flex-direction: column;
          border: 4px solid var(--color-text);
          box-shadow: 10px 10px 0 var(--color-text);
          background-color: var(--color-base);
        }

        .history-row-item {
          display: flex;
          align-items: center;
          padding: 25px 40px;
          border-bottom: 3px solid var(--color-text);
          gap: 35px;
        }

        .history-row-item:last-child {
          border-bottom: none;
        }

        .history-date {
          font-size: 1.5rem;
          color: var(--color-muted);
          width: 80px;
        }

        .history-friend {
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .hist-name {
          font-size: 1.8rem;
          line-height: 0.9;
        }

        .hist-user {
          font-size: 1rem;
          font-weight: 700;
          opacity: 0.7;
        }

        .history-status {
          font-size: 1.1rem;
          font-weight: 700;
          padding: 5px 12px;
          border: 3px solid var(--color-text);
        }

        .status-green {
          background-color: #00CC44;
          color: var(--color-base);
        }

        .status-red {
          background-color: var(--color-accent);
          color: var(--color-base);
        }

        .status-gray {
          background-color: #999999;
          color: var(--color-base);
        }

        .status-yellow {
          background-color: var(--color-primary);
          color: var(--color-text);
        }

        .empty-state {
          padding: 40px;
          text-align: center;
          font-weight: 700;
          color: var(--color-muted);
        }

        .delete-btn {
          color: var(--color-accent) !important;
          border-color: var(--color-accent) !important;
        }

        /* Responsive UI mobile styles */
        @media (max-width: 768px) {
          .app-header {
            padding: 20px;
            flex-direction: column;
            gap: 20px;
            align-items: flex-start;
          }
          .header-nav {
            width: 100%;
            display: flex;
          }
          .nav-item {
            flex: 1;
            padding: 10px 5px;
            font-size: 0.9rem;
            text-align: center;
          }
          .app-container {
            padding: 0 20px 40px;
          }
          .panel-card {
            padding: 30px 20px;
          }
          .row-main {
            padding: 20px;
            gap: 15px;
          }
          .row-name {
            font-size: 1.6rem;
          }
          .row-index {
            font-size: 1.8rem;
          }
          .form-actions-split {
            grid-template-columns: 1fr;
          }
          .steps-tracker {
            gap: 10px;
          }
          .step-circle {
            font-size: 0.9rem;
          }
          .step-tag {
            font-size: 0.7rem;
          }
          .history-row-item {
            padding: 15px 20px;
            gap: 15px;
          }
          .hist-name {
            font-size: 1.4rem;
          }
          .history-date {
            font-size: 1.1rem;
            width: 60px;
          }
          .history-status {
            font-size: 0.9rem;
            padding: 3px 8px;
          }
        }
      `}</style>
    </div>
  );
}
