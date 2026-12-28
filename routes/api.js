const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const User = require('../models/User');
const HabitData = require('../models/HabitData');
const { requireAuth } = require('../middleware/auth');
const { MASTER_PLAN_DATA, isMasterPlanOwner } = require('../data/masterPlanData');

router.use(requireAuth);

// Precompute allowed IDs for defense-in-depth validation
const VALID_DAILY_IDS = new Set(MASTER_PLAN_DATA.dailyRoutine.map(item => item.id));
const VALID_PHASE_IDS = new Set();
MASTER_PLAN_DATA.phases.forEach(phase => {
  phase.groups.forEach(group => {
    group.items.forEach(item => VALID_PHASE_IDS.add(item.id));
  });
});

function sanitizeProgress(raw) {
  const progress = raw && typeof raw === 'object' ? raw : {};
  return {
    dailyChecks: progress.dailyChecks && typeof progress.dailyChecks === 'object' ? progress.dailyChecks : {},
    phaseChecks: progress.phaseChecks && typeof progress.phaseChecks === 'object' ? progress.phaseChecks : {},
    srChecks: progress.srChecks && typeof progress.srChecks === 'object' ? progress.srChecks : {},
    mockLogs: Array.isArray(progress.mockLogs) ? progress.mockLogs : [],
    mistakes: Array.isArray(progress.mistakes) ? progress.mistakes : [],
    mistakeNotes: typeof progress.mistakeNotes === 'string' ? progress.mistakeNotes : '',
    updatedAt: progress.updatedAt || null
  };
}

async function requireMasterPlanOwner(req, res) {
  const user = await User.findById(req.userId).select('email masterPlan');
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return null;
  }
  if (!isMasterPlanOwner(user)) {
    res.status(403).json({ error: 'Forbidden' });
    return null;
  }
  return user;
}

// Get tracker data for month/year
router.get('/data', async (req, res) => {
  try {
    const month = parseInt(req.query.month) || 0;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let habitData = await HabitData.findOne({ userId: req.userId, month, year });
    const hasAnyData = await HabitData.exists({ userId: req.userId });

    res.json({
      habits: habitData ? habitData.habits : [],
      notes: habitData ? habitData.notes : {},
      settings: {
        coins: user.coins || 0,
        motto: user.motto || '"Every dog has a day. This dog\'s day hasn\'t come yet. So this dog works until it does."',
        rules: user.rules || [],
        medals: user.medals || { bronze: 0, silver: 0, gold: 0, honor: 0 },
        darkMode: user.darkMode || false,
        soundEnabled: user.soundEnabled !== false,
        achievements: user.achievements || {},
        hasAnyData: !!hasAnyData,
        isMasterPlanOwner: isMasterPlanOwner(user)
      },
      rewards: user.rewards || [],
      examScores: user.examScores || [],
      wishlistItems: user.wishlistItems || []
    });
  } catch (err) {
    console.error('API /data error:', err);
    res.status(500).json({ error: 'Server error fetching data' });
  }
});

// Private 8-Month Master Study Command Center endpoints (strictly owner-only)
router.get('/master-plan', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    res.set('Cache-Control', 'no-store');
    res.json({
      plan: MASTER_PLAN_DATA,
      progress: sanitizeProgress(user.masterPlan)
    });
  } catch (err) {
    console.error('API /master-plan GET error:', err);
    res.status(500).json({ error: 'Server error fetching master plan' });
  }
});

router.post('/master-plan/toggle-daily', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const { dateKey, itemId, checked } = req.body || {};
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid dateKey' });
    }
    if (typeof itemId !== 'string' || !VALID_DAILY_IDS.has(itemId)) {
      return res.status(400).json({ error: 'Invalid itemId' });
    }

    const now = new Date();
    const fieldPath = `masterPlan.dailyChecks.${dateKey}.${itemId}`;
    await User.findByIdAndUpdate(
      req.userId,
      { $set: { [fieldPath]: !!checked, 'masterPlan.updatedAt': now } },
      { new: false }
    );

    res.json({ success: true, dateKey, itemId, checked: !!checked, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/toggle-daily error:', err);
    res.status(500).json({ error: 'Server error saving daily check' });
  }
});

router.post('/master-plan/toggle-phase', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const { itemId, checked } = req.body || {};
    if (typeof itemId !== 'string' || !VALID_PHASE_IDS.has(itemId)) {
      return res.status(400).json({ error: 'Invalid itemId' });
    }

    const now = new Date();
    const fieldPath = `masterPlan.phaseChecks.${itemId}`;
    await User.findByIdAndUpdate(
      req.userId,
      { $set: { [fieldPath]: !!checked, 'masterPlan.updatedAt': now } },
      { new: false }
    );

    res.json({ success: true, itemId, checked: !!checked, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/toggle-phase error:', err);
    res.status(500).json({ error: 'Server error saving phase check' });
  }
});

router.post('/master-plan/toggle-sr', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const { dateKey, srKey, checked } = req.body || {};
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid dateKey' });
    }
    if (typeof srKey !== 'string' || !/^[a-z0-9_]{2,40}$/i.test(srKey)) {
      return res.status(400).json({ error: 'Invalid srKey' });
    }

    const now = new Date();
    const fieldPath = `masterPlan.srChecks.${dateKey}.${srKey}`;
    await User.findByIdAndUpdate(
      req.userId,
      { $set: { [fieldPath]: !!checked, 'masterPlan.updatedAt': now } },
      { new: false }
    );

    res.json({ success: true, dateKey, srKey, checked: !!checked, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/toggle-sr error:', err);
    res.status(500).json({ error: 'Server error saving revision check' });
  }
});

router.post('/master-plan/notes', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const rawNotes = req.body && typeof req.body.mistakeNotes === 'string' ? req.body.mistakeNotes : '';
    const mistakeNotes = rawNotes.slice(0, 50000);
    const now = new Date();

    await User.findByIdAndUpdate(
      req.userId,
      { $set: { 'masterPlan.mistakeNotes': mistakeNotes, 'masterPlan.updatedAt': now } },
      { new: false }
    );

    res.json({ success: true, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/notes error:', err);
    res.status(500).json({ error: 'Server error saving mistake notebook' });
  }
});

router.post('/master-plan/mock/add', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const body = req.body || {};
    const title = String(body.title || '').trim().slice(0, 120);
    const maxScore = Math.max(1, Math.min(1000, Number(body.maxScore) || 100));
    const score = Math.max(0, Math.min(maxScore, Number(body.score) || 0));
    const accuracy = Math.max(0, Math.min(100, Number(body.accuracy) || 0));
    const weakAreas = String(body.weakAreas || '').trim().slice(0, 500);
    const date = typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : new Date().toISOString().slice(0, 10);

    if (!title) {
      return res.status(400).json({ error: 'Mock test name is required' });
    }

    const entry = {
      id: 'mk_' + crypto.randomBytes(6).toString('hex'),
      title,
      score,
      maxScore,
      accuracy,
      weakAreas,
      date,
      createdAt: new Date().toISOString()
    };

    const now = new Date();
    await User.findByIdAndUpdate(req.userId, {
      $push: { 'masterPlan.mockLogs': { $each: [entry], $position: 0 } },
      $set: { 'masterPlan.updatedAt': now }
    });

    res.json({ success: true, entry, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/mock/add error:', err);
    res.status(500).json({ error: 'Server error saving mock log' });
  }
});

router.post('/master-plan/mock/delete', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const id = req.body && typeof req.body.id === 'string' ? req.body.id : '';
    if (!id) return res.status(400).json({ error: 'Invalid mock id' });

    const now = new Date();
    await User.findByIdAndUpdate(req.userId, {
      $pull: { 'masterPlan.mockLogs': { id } },
      $set: { 'masterPlan.updatedAt': now }
    });

    res.json({ success: true, id, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/mock/delete error:', err);
    res.status(500).json({ error: 'Server error deleting mock log' });
  }
});

router.post('/master-plan/mistake/add', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const body = req.body || {};
    const subject = String(body.subject || 'General').trim().slice(0, 80);
    const topic = String(body.topic || '').trim().slice(0, 140);
    const correction = String(body.correction || '').trim().slice(0, 1000);
    const date = typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
      ? body.date
      : new Date().toISOString().slice(0, 10);

    if (!topic && !correction) {
      return res.status(400).json({ error: 'Please enter a topic or correction' });
    }

    const entry = {
      id: 'ms_' + crypto.randomBytes(6).toString('hex'),
      subject,
      topic: topic || subject,
      correction,
      reviewed: false,
      date,
      createdAt: new Date().toISOString()
    };

    const now = new Date();
    await User.findByIdAndUpdate(req.userId, {
      $push: { 'masterPlan.mistakes': { $each: [entry], $position: 0 } },
      $set: { 'masterPlan.updatedAt': now }
    });

    res.json({ success: true, entry, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/mistake/add error:', err);
    res.status(500).json({ error: 'Server error saving mistake' });
  }
});

router.post('/master-plan/mistake/toggle', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const { id, reviewed } = req.body || {};
    if (typeof id !== 'string' || !id) return res.status(400).json({ error: 'Invalid mistake id' });

    const now = new Date();
    await User.updateOne(
      { _id: req.userId, 'masterPlan.mistakes.id': id },
      { $set: { 'masterPlan.mistakes.$.reviewed': !!reviewed, 'masterPlan.updatedAt': now } }
    );

    res.json({ success: true, id, reviewed: !!reviewed, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/mistake/toggle error:', err);
    res.status(500).json({ error: 'Server error updating mistake' });
  }
});

router.post('/master-plan/mistake/delete', async (req, res) => {
  try {
    const user = await requireMasterPlanOwner(req, res);
    if (!user) return;

    const id = req.body && typeof req.body.id === 'string' ? req.body.id : '';
    if (!id) return res.status(400).json({ error: 'Invalid mistake id' });

    const now = new Date();
    await User.findByIdAndUpdate(req.userId, {
      $pull: { 'masterPlan.mistakes': { id } },
      $set: { 'masterPlan.updatedAt': now }
    });

    res.json({ success: true, id, updatedAt: now });
  } catch (err) {
    console.error('API /master-plan/mistake/delete error:', err);
    res.status(500).json({ error: 'Server error deleting mistake' });
  }
});

// Save all data for month/year
router.post('/save', async (req, res) => {
  try {
    const { month, year, habits, notes, settings, rewards, examScores, wishlistItems } = req.body;
    
    if (month !== undefined && year !== undefined) {
      await HabitData.findOneAndUpdate(
        { userId: req.userId, month, year },
        { habits: habits || [], notes: notes || {} },
        { upsert: true, new: true }
      );
    }

    const updateObj = {};
    if (settings) {
      if (settings.coins !== undefined) updateObj.coins = settings.coins;
      if (settings.motto !== undefined) updateObj.motto = settings.motto;
      if (settings.rules !== undefined) updateObj.rules = settings.rules;
      if (settings.medals !== undefined) updateObj.medals = settings.medals;
      if (settings.darkMode !== undefined) updateObj.darkMode = settings.darkMode;
      if (settings.soundEnabled !== undefined) updateObj.soundEnabled = settings.soundEnabled;
      if (settings.achievements !== undefined) updateObj.achievements = settings.achievements;
    }
    if (rewards !== undefined) updateObj.rewards = rewards;
    if (examScores !== undefined) updateObj.examScores = examScores;
    if (wishlistItems !== undefined) updateObj.wishlistItems = wishlistItems;

    if (Object.keys(updateObj).length > 0) {
      await User.findByIdAndUpdate(req.userId, updateObj);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('API /save error:', err);
    res.status(500).json({ error: 'Server error saving data' });
  }
});

// Leaderboard across users
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find({}).select('username displayName coins').sort({ coins: -1 }).limit(10);
    res.json({ leaderboard: users });
  } catch (err) {
    console.error('Leaderboard error:', err);
    res.status(500).json({ error: 'Server error fetching leaderboard' });
  }
});

module.exports = router;
