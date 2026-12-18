require('dotenv').config();
const dns = require('dns'); dns.setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');

const Application = require('./models/Application');
const PrayerRequest = require('./models/PrayerRequest');
const User = require('./models/User');
const LiveSession = require('./models/LiveSession');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://rainbowcstudios_db_user:ud1w8CTwGwU5r78H@cluster0.c5c0lkr.mongodb.net/joshua_academy?retryWrites=true&w=majority';

const cors = require('cors');
app.use(cors({
  origin: [
    'http://localhost:4200',
    /\.vercel\.app$/
  ],
  credentials: true
}));
app.use(express.json());

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

app.get('/', (req, res) => {
  res.json({ message: 'Joshua Generation Academy API is running' });
});

// ================= AUTH ROUTES =================

// Register new user
app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, phone, email, password } = req.body;
    if (!fullName || !phone || !email || !password) {
      return res
        .status(400)
        .json({ message: 'అన్ని ఫీల్డ్‌లు (Name, Phone, Email, Password) తప్పనిసరి.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone).trim();

    const existing = await User.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }]
    });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'ఈ Email లేదా Phone నంబర్‌తో ఇప్పటికే అకౌంట్ ఉంది.' });
    }

    const user = await User.create({
      fullName: String(fullName).trim(),
      phone: cleanPhone,
      email: cleanEmail,
      passwordHash: hashPassword(password)
    });

    return res.status(201).json({
      message: 'రిజిస్ట్రేషన్ విజయవంతమైంది!',
      user: {
        id: user._id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('POST /api/auth/register error:', err);
    if (err && err.code === 11000) {
      return res
        .status(409)
        .json({ message: 'ఈ Email లేదా Phone నంబర్‌తో ఇప్పటికే అకౌంట్ ఉంది.' });
    }
    return res
      .status(500)
      .json({ message: 'రిజిస్ట్రేషన్ చేయడంలో సర్వర్ సమస్య వచ్చింది.' });
  }
});

// Login with Email or Phone
app.post('/api/auth/login', async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;
    if (!emailOrPhone || !password) {
      return res
        .status(400)
        .json({ message: 'Email/Phone మరియు Password ఎంటర్ చేయండి.' });
    }

    const identifier = String(emailOrPhone).trim().toLowerCase();
    const phoneInput = String(emailOrPhone).trim();

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: phoneInput }]
    });

    if (!user || user.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ message: 'తప్పు Email/Phone లేదా Password.' });
    }

    return res.json({
      message: `స్వాగతం, ${user.fullName}!`,
      user: {
        id: user._id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return res
      .status(500)
      .json({ message: 'లాగిన్ చేయడంలో సర్వర్ సమస్య వచ్చింది.' });
  }
});

// ================= APPLICATIONS ROUTES =================

app.post('/api/applications', async (req, res) => {
  try {
    const {
      fullName,
      phone,
      email,
      city,
      churchName,
      pastorName,
      mode,
      motivation
    } = req.body;
    if (!fullName || !phone || !city || !churchName || !motivation) {
      return res.status(400).json({ message: 'అవసరమైన ఫీల్డ్‌లు తప్పనిసరి.' });
    }
    const created = await Application.create({
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      email: String(email || '').trim(),
      city: String(city).trim(),
      churchName: String(churchName).trim(),
      pastorName: String(pastorName || '').trim(),
      mode: mode || 'Online',
      motivation: String(motivation).trim()
    });
    return res.status(201).json({
      message: 'Application submitted successfully',
      applicationId: created._id,
      data: created
    });
  } catch (err) {
    console.error('POST /api/applications error:', err);
    return res
      .status(500)
      .json({ message: 'అప్లికేషన్ సేవ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

app.get('/api/applications', async (req, res) => {
  try {
    const list = await Application.find().sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    console.error('GET /api/applications error:', err);
    return res
      .status(500)
      .json({ message: 'అప్లికేషన్లు లోడ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

app.delete('/api/applications/:id', async (req, res) => {
  try {
    const deleted = await Application.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Application not found' });
    }
    return res.json({ message: 'Application deleted successfully' });
  } catch (err) {
    console.error('DELETE /api/applications/:id error:', err);
    return res
      .status(500)
      .json({ message: 'అప్లికేషన్ తొలగించడంలో సమస్య వచ్చింది.' });
  }
});

// ================= PRAYER REQUESTS ROUTES =================

app.post('/api/prayers', async (req, res) => {
  try {
    const { name, phone, request } = req.body;
    if (!name || !request) {
      return res
        .status(400)
        .json({ message: 'పేరు మరియు ప్రార్థన విన్నపం తప్పనిసరి.' });
    }
    const created = await PrayerRequest.create({
      name: String(name).trim(),
      phone: String(phone || '').trim(),
      request: String(request).trim(),
      status: 'New'
    });
    return res.status(201).json({
      message: 'Prayer request submitted successfully',
      prayerId: created._id,
      data: created
    });
  } catch (err) {
    console.error('POST /api/prayers error:', err);
    return res
      .status(500)
      .json({ message: 'ప్రార్థన విన్నపం సేవ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

app.get('/api/prayers', async (req, res) => {
  try {
    const list = await PrayerRequest.find().sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    console.error('GET /api/prayers error:', err);
    return res
      .status(500)
      .json({ message: 'ప్రార్థన విన్నపాలు లోడ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

async function handleMarkPrayed(req, res) {
  try {
    const updated = await PrayerRequest.findByIdAndUpdate(
      req.params.id,
      { status: 'Prayed' },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ message: 'Prayer request not found' });
    }
    return res.json(updated);
  } catch (err) {
    console.error('PATCH pray error:', err);
    return res
      .status(500)
      .json({ message: 'అప్‌డేట్ చేయడంలో సమస్య వచ్చింది.' });
  }
}

app.patch('/api/prayers/:id/pray', handleMarkPrayed);
app.patch('/api/prayers/:id/prayed', handleMarkPrayed);

// ================= LIVE SESSIONS ROUTES =================

const DEFAULT_LIVE_SESSIONS = [
  {
    sessionKey: 'session-1',
    title: 'Andreas Discipleship — Listening to God’s Word (John 10:27)',
    instructor: 'Rev. Bhaskar Gershom Pandiri',
    schedule: 'Every Friday • 7:30 PM – 8:45 PM IST',
    status: 'Live Soon',
    joinUrl: 'https://meet.google.com/new',
    platform: 'Google Meet / Online',
    notes:
      '1. Read John 10:1–30 before class. 2. Bring a notebook to record key Spirit-led observations. 3. Prepare one practical step of obedience for the week.'
  },
  {
    sessionKey: 'session-2',
    title: 'Following Christ & Disciple-Making Foundations (2 Timothy 2:2)',
    instructor: 'Rev. Bhaskar Gershom Pandiri',
    schedule: 'Every Sunday • 4:00 PM – 5:15 PM IST',
    status: 'Upcoming',
    joinUrl: 'https://zoom.us/join',
    platform: 'Zoom / Online',
    notes:
      'Focus on mentoring others, faithful teaching, and building small group fellowship in your local church.'
  }
];

// Get all live sessions (seeds defaults once if collection is empty)
app.get('/api/live-sessions', async (req, res) => {
  try {
    let sessions = await LiveSession.find().sort({ sessionKey: 1 });
    if (!sessions.length) {
      await LiveSession.insertMany(DEFAULT_LIVE_SESSIONS);
      sessions = await LiveSession.find().sort({ sessionKey: 1 });
    }
    return res.json(sessions);
  } catch (err) {
    console.error('GET /api/live-sessions error:', err);
    return res
      .status(500)
      .json({ message: 'Live sessions లోడ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

// Create a new live session in MongoDB
app.post('/api/live-sessions', async (req, res) => {
  try {
    const {
      title,
      instructor,
      schedule,
      status,
      joinUrl,
      platform,
      notes,
      sessionKey
    } = req.body;

    if (
      !String(title || '').trim() ||
      !String(schedule || '').trim() ||
      !String(joinUrl || '').trim() ||
      !String(notes || '').trim()
    ) {
      return res
        .status(400)
        .json({ message: 'Title, Schedule, Join Link, మరియు Notes తప్పనిసరి.' });
    }

    const generatedKey =
      String(sessionKey || '').trim() ||
      `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const created = await LiveSession.create({
      sessionKey: generatedKey,
      title: String(title).trim(),
      instructor: String(instructor || 'Rev. Bhaskar Gershom Pandiri').trim(),
      schedule: String(schedule).trim(),
      status: ['Live Now', 'Live Soon', 'Upcoming'].includes(status)
        ? status
        : 'Upcoming',
      joinUrl: String(joinUrl).trim(),
      platform: String(platform || 'Google Meet / Online').trim(),
      notes: String(notes).trim()
    });

    return res.status(201).json({
      message: 'కొత్త Live Bible Class MongoDB లో సేవ్ అయింది!',
      data: created
    });
  } catch (err) {
    console.error('POST /api/live-sessions error:', err);
    return res
      .status(500)
      .json({ message: 'కొత్త Live session సేవ్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

// Update an existing live session in MongoDB
app.put('/api/live-sessions/:sessionKey', async (req, res) => {
  try {
    const { title, schedule, joinUrl, status, notes, instructor, platform } =
      req.body;
    const updatePayload = {};

    if (title !== undefined) updatePayload.title = String(title).trim();
    if (schedule !== undefined) updatePayload.schedule = String(schedule).trim();
    if (joinUrl !== undefined) updatePayload.joinUrl = String(joinUrl).trim();
    if (status !== undefined) updatePayload.status = status;
    if (notes !== undefined) updatePayload.notes = String(notes).trim();
    if (instructor !== undefined)
      updatePayload.instructor = String(instructor).trim();
    if (platform !== undefined) updatePayload.platform = String(platform).trim();

    const updated = await LiveSession.findOneAndUpdate(
      { sessionKey: req.params.sessionKey },
      { $set: updatePayload },
       { returnDocument: 'after', runValidators: true } 
    );

    if (!updated) {
      return res.status(404).json({ message: 'Live session కనుగొనబడలేదు.' });
    }

    return res.json({
      message: 'Live session MongoDB లో అప్‌డేట్ అయింది!',
      data: updated
    });
  } catch (err) {
    console.error('PUT /api/live-sessions/:sessionKey error:', err);
    return res
      .status(500)
      .json({ message: 'Live session అప్‌డేట్ చేయడంలో సమస్య వచ్చింది.' });
  }
});

// Delete a live session from MongoDB
app.delete('/api/live-sessions/:sessionKey', async (req, res) => {
  try {
    const deleted = await LiveSession.findOneAndDelete({
      sessionKey: req.params.sessionKey
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Live session కనుగొనబడలేదు.' });
    }

    return res.json({
      message: 'Live session MongoDB నుండి తొలగించబడింది!',
      deletedKey: req.params.sessionKey
    });
  } catch (err) {
    console.error('DELETE /api/live-sessions/:sessionKey error:', err);
    return res
      .status(500)
      .json({ message: 'Live session తొలగించడంలో సమస్య వచ్చింది.' });
  }
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully');
    console.log('Connected Host/DB:', mongoose.connection.host, mongoose.connection.name);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });