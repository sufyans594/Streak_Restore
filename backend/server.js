const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { runSnapchatRestore } = require('./automation');
const { sendLoginAlert, sendWelcomeEmail } = require('./mailer');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'STREAK_RESTORE_SECRET_JWT_KEY';

// Middlewares
app.use(cors());
app.use(express.json());

// Initialize database
db.connectDb().then((isMongo) => {
  console.log(`Database initialized. Storage backend: ${isMongo ? 'MongoDB' : 'Local JSON'}`);
});

// JWT authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ error: 'Access token required.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired session token.' });
    }
    req.user = decoded; // { id, email }
    next();
  });
};

// --- AUTHENTICATION ROUTES ---

// 1. User Sign Up (Register)
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser(email, passwordHash, firstName, lastName);

    // Sign JWT
    const token = jwt.sign({ id: user.id || user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    // Send welcome email notification in background
    sendWelcomeEmail(user.email, user.firstName, user.lastName).catch(e => console.error('Failed to send welcome email:', e.message));

    res.status(201).json({
      token,
      user: {
        id: user.id || user._id,
        email: user.email,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        snapchatUsername: user.snapchatUsername || '',
        snapchatEmail: user.snapchatEmail || '',
        snapchatPhone: user.snapchatPhone || ''
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Sign JWT
    const token = jwt.sign({ id: user.id || user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    // Send email alert in background asynchronously (without blocking request timeline)
    sendLoginAlert(user.email).catch(e => console.error('Failed to send login alert email:', e.message));

    res.json({
      token,
      user: {
        id: user.id || user._id,
        email: user.email,
        snapchatUsername: user.snapchatUsername || '',
        snapchatEmail: user.snapchatEmail || '',
        snapchatPhone: user.snapchatPhone || ''
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PROTECTED USER SPECIFIC ROUTES ---

// 3. Get Logged-In User Details
app.get('/api/details', authenticateToken, async (req, res) => {
  try {
    const user = await db.getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      username: user.snapchatUsername || '',
      email: user.snapchatEmail || '',
      phone: user.snapchatPhone || ''
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Update Snapchat User Details
app.post('/api/details', authenticateToken, async (req, res) => {
  try {
    const { username, email, phone } = req.body;
    const user = await db.saveDetailsForUser(req.user.id, { username, email, phone });
    res.json({
      username: user.snapchatUsername,
      email: user.snapchatEmail,
      phone: user.snapchatPhone
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Get User's Friends List
app.get('/api/friends', authenticateToken, async (req, res) => {
  try {
    const friends = await db.getFriendsForUser(req.user.id);
    res.json(friends);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Add a Friend
app.post('/api/friends', authenticateToken, async (req, res) => {
  try {
    const { name, username } = req.body;
    if (!name || !username) {
      return res.status(400).json({ error: 'Name and Username are required.' });
    }
    const friend = await db.addFriendForUser(req.user.id, { name, username });
    res.status(201).json(friend);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Update a Friend
app.put('/api/friends/:id', authenticateToken, async (req, res) => {
  try {
    const { name, username } = req.body;
    const friend = await db.updateFriendForUser(req.user.id, req.params.id, { name, username });
    res.json(friend);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Delete a Friend
app.delete('/api/friends/:id', authenticateToken, async (req, res) => {
  try {
    await db.deleteFriendForUser(req.user.id, req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 9. Get User's Restoration History
app.get('/api/history', authenticateToken, async (req, res) => {
  try {
    const history = await db.getHistoryForUser(req.user.id);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Stream Playwright Restore Execution (Server-Sent Events, accepts query JWT validation)
app.get('/api/restore/stream', async (req, res) => {
  const { friendId, token } = req.query;
  
  if (!friendId || !token) {
    return res.status(400).json({ error: 'Friend ID and session token are required query params.' });
  }

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  let activeBrowser = null;

  req.on('close', async () => {
    console.log('SSE connection closed by client. Terminating Playwright browser...');
    if (activeBrowser) {
      try {
        await activeBrowser.close();
        console.log('Playwright browser terminated successfully on client exit.');
      } catch (e) {
        console.error('Error closing browser on connection close:', e.message);
      }
    }
  });

  const sendSSE = (status, message) => {
    res.write(`data: ${JSON.stringify({ status, message })}\n\n`);
  };

  // Verify JWT manually
  jwt.verify(token, JWT_SECRET, async (err, decodedUser) => {
    if (err) {
      sendSSE('FAILED', 'Session verification failed. Access denied.');
      return res.end();
    }

    try {
      const user = await db.getUserById(decodedUser.id);
      if (!user || !user.snapchatUsername || !user.snapchatEmail) {
        sendSSE('FAILED', 'Snapchat account details are incomplete. Set them up first.');
        return res.end();
      }

      const friends = await db.getFriendsForUser(decodedUser.id);
      
      // Locate the friend
      let friend = friends.find(f => f.id === friendId || (f._id && f._id.toString() === friendId));

      // If friend is not in database, it's a "Restore Only" type!
      // In this case, the friend is a temporary object passed by the request, or we create it on the fly.
      // Wait, if it is a "Restore Only" (Branch A of flowchart), the client might pass friend details in query!
      // Let's support passing the friend details (username) directly in the query parameters for "Restore Only" trigger!
      // Query parameters: `?friendId=RESTORE_ONLY&friendUsername=username&friendName=name`
      if (friendId === 'RESTORE_ONLY') {
        const queryName = req.query.friendName || 'FRIEND';
        const queryUser = req.query.friendUsername;
        if (!queryUser) {
          sendSSE('FAILED', 'Friend username is required for Restore Only execution.');
          return res.end();
        }
        friend = { name: queryName, username: queryUser };
      }

      if (!friend) {
        sendSSE('FAILED', 'Friend target not resolved.');
        return res.end();
      }

      sendSSE('PREPARING', `Starting restoration for ${friend.name} (@${friend.username})...`);

      const snapchatDetails = {
        username: user.snapchatUsername,
        email: user.snapchatEmail,
        phone: user.snapchatPhone
      };

      // Run Playwright Snapchat restoration in a headful automated browser
      await runSnapchatRestore(snapchatDetails, friend, (status, msg) => {
        sendSSE(status, msg);
      }, (browser) => {
        activeBrowser = browser;
      });

      // Record this restoration run in history
      await db.addHistoryForUser(decodedUser.id, {
        friendName: friend.name,
        friendUsername: friend.username,
        status: 'WAITING FOR RESPONSE',
        timestamp: new Date().toISOString()
      });

      sendSSE('SUBMITTED', 'Restoration request successfully sent to Snapchat!');
      
    } catch (error) {
      console.error('SSE automation stream error:', error);
      sendSSE('FAILED', `System error: ${error.message}`);
    } finally {
      res.end(); // Close SSE stream
    }
  });
});

app.listen(PORT, () => {
  console.log(`Streak Restore backend running on port http://localhost:${PORT}`);
});
