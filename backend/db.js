const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const JSON_DB_PATH = path.join(__dirname, 'db.json');

// Default initial database state for local JSON fallback
const defaultJsonDb = {
  users: [],
  friends: [],
  history: []
};

// Ensure JSON database file exists
function initJsonDb() {
  if (!fs.existsSync(JSON_DB_PATH)) {
    fs.writeFileSync(JSON_DB_PATH, JSON.stringify(defaultJsonDb, null, 2), 'utf8');
  }
}

let isUsingMongo = false;

// Mongoose Schemas
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  firstName: { type: String, default: '' },
  lastName: { type: String, default: '' },
  snapchatUsername: { type: String, default: '' },
  snapchatEmail: { type: String, default: '' },
  snapchatPhone: { type: String, default: '' }
});

const FriendSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  name: { type: String, required: true },
  username: { type: String, required: true }
});

const HistorySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  friendName: { type: String, required: true },
  friendUsername: { type: String, required: true },
  status: { type: String, required: true }, // 'WAITING FOR RESPONSE', 'RESOLVED', 'FAILED', 'CANCELLED'
  timestamp: { type: Date, default: Date.now }
});

let UserModel, FriendModel, HistoryModel;

async function connectDb() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.log('No MONGODB_URI found. Using local JSON database (db.json) for Auth.');
    initJsonDb();
    return false;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB Auth cluster.');
    isUsingMongo = true;
    
    UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
    FriendModel = mongoose.models.Friend || mongoose.model('Friend', FriendSchema);
    HistoryModel = mongoose.models.History || mongoose.model('History', HistorySchema);

    return true;
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    console.log('Falling back to local JSON database (db.json) for Auth.');
    initJsonDb();
    return false;
  }
}

// JSON Database Helper operations
function readJsonDb() {
  initJsonDb();
  try {
    const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
    const parsed = JSON.parse(data);
    
    // Auto-migrate schema: ensure collections exist as arrays
    if (!parsed.users) parsed.users = [];
    if (!parsed.friends) parsed.friends = [];
    if (!parsed.history) parsed.history = [];
    
    return parsed;
  } catch (e) {
    console.error('Error reading JSON DB, fallback to defaults:', e.message);
    return defaultJsonDb;
  }
}

function writeJsonDb(data) {
  fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// --- USER OPERATIONS ---
async function getUserByEmail(email) {
  const lowerEmail = email.toLowerCase().trim();
  if (isUsingMongo) {
    return await UserModel.findOne({ email: lowerEmail });
  } else {
    const db = readJsonDb();
    return db.users.find(u => u.email === lowerEmail) || null;
  }
}

async function getUserById(id) {
  if (isUsingMongo) {
    return await UserModel.findById(id);
  } else {
    const db = readJsonDb();
    return db.users.find(u => u.id === id) || null;
  }
}

async function createUser(email, passwordHash, firstName = '', lastName = '') {
  const lowerEmail = email.toLowerCase().trim();
  if (isUsingMongo) {
    const newUser = new UserModel({
      email: lowerEmail,
      passwordHash,
      firstName,
      lastName
    });
    return await newUser.save();
  } else {
    const db = readJsonDb();
    const newUser = {
      id: Date.now().toString(),
      email: lowerEmail,
      passwordHash,
      firstName,
      lastName,
      snapchatUsername: '',
      snapchatEmail: '',
      snapchatPhone: ''
    };
    db.users.push(newUser);
    writeJsonDb(db);
    return newUser;
  }
}

async function saveDetailsForUser(userId, newDetails) {
  if (isUsingMongo) {
    const user = await UserModel.findById(userId);
    if (!user) throw new Error('User not found');
    user.snapchatUsername = newDetails.username || '';
    user.snapchatEmail = newDetails.email || '';
    user.snapchatPhone = newDetails.phone || '';
    return await user.save();
  } else {
    const db = readJsonDb();
    const index = db.users.findIndex(u => u.id === userId);
    if (index !== -1) {
      db.users[index].snapchatUsername = newDetails.username || '';
      db.users[index].snapchatEmail = newDetails.email || '';
      db.users[index].snapchatPhone = newDetails.phone || '';
      writeJsonDb(db);
      return db.users[index];
    }
    throw new Error('User not found');
  }
}

// --- FRIEND OPERATIONS (USER SCOPED) ---
async function getFriendsForUser(userId) {
  if (isUsingMongo) {
    return await FriendModel.find({ userId });
  } else {
    const db = readJsonDb();
    return db.friends.filter(f => f.userId === userId);
  }
}

async function addFriendForUser(userId, friendData) {
  const uppercaseName = friendData.name.toUpperCase();
  const lowercaseUser = friendData.username.toLowerCase();

  if (isUsingMongo) {
    const friend = new FriendModel({
      userId,
      name: uppercaseName,
      username: lowercaseUser
    });
    return await friend.save();
  } else {
    const db = readJsonDb();
    const newFriend = {
      id: Date.now().toString(),
      userId,
      name: uppercaseName,
      username: lowercaseUser
    };
    db.friends.push(newFriend);
    writeJsonDb(db);
    return newFriend;
  }
}

async function updateFriendForUser(userId, friendId, friendData) {
  const uppercaseName = friendData.name.toUpperCase();
  const lowercaseUser = friendData.username.toLowerCase();

  if (isUsingMongo) {
    return await FriendModel.findOneAndUpdate(
      { _id: friendId, userId },
      { name: uppercaseName, username: lowercaseUser },
      { new: true }
    );
  } else {
    const db = readJsonDb();
    const index = db.friends.findIndex(f => f.id === friendId && f.userId === userId);
    if (index !== -1) {
      db.friends[index].name = uppercaseName;
      db.friends[index].username = lowercaseUser;
      writeJsonDb(db);
      return db.friends[index];
    }
    throw new Error('Friend not found or unauthorized');
  }
}

async function deleteFriendForUser(userId, friendId) {
  if (isUsingMongo) {
    return await FriendModel.findOneAndDelete({ _id: friendId, userId });
  } else {
    const db = readJsonDb();
    const filtered = db.friends.filter(f => !(f.id === friendId && f.userId === userId));
    db.friends = filtered;
    writeJsonDb(db);
    return { success: true };
  }
}

// --- HISTORY OPERATIONS (USER SCOPED) ---
async function getHistoryForUser(userId) {
  if (isUsingMongo) {
    return await HistoryModel.find({ userId }).sort({ timestamp: -1 });
  } else {
    const db = readJsonDb();
    return db.history
      .filter(h => h.userId === userId)
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }
}

async function addHistoryForUser(userId, entryData) {
  if (isUsingMongo) {
    const entry = new HistoryModel({
      userId,
      friendName: entryData.friendName,
      friendUsername: entryData.friendUsername,
      status: entryData.status || 'WAITING FOR RESPONSE',
      timestamp: entryData.timestamp || new Date()
    });
    return await entry.save();
  } else {
    const db = readJsonDb();
    const newEntry = {
      id: 'h' + Date.now().toString(),
      userId,
      friendName: entryData.friendName,
      friendUsername: entryData.friendUsername,
      status: entryData.status || 'WAITING FOR RESPONSE',
      timestamp: entryData.timestamp || new Date().toISOString()
    };
    db.history.push(newEntry);
    writeJsonDb(db);
    return newEntry;
  }
}

module.exports = {
  connectDb,
  getUserByEmail,
  getUserById,
  createUser,
  saveDetailsForUser,
  getFriendsForUser,
  addFriendForUser,
  updateFriendForUser,
  deleteFriendForUser,
  getHistoryForUser,
  addHistoryForUser
};
