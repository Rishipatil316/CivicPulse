const Issue = require('../models/issue');
const User = require('../models/User');

// CREATE - Add a new issue (with photo upload)
const createIssue = async (req, res) => {
  try {
    const { title, description, category, priority, address, latitude, longitude } = req.body;

    const issue = await Issue.create({
      title,
      description,
      category,
      priority: priority || 'Medium',
      location: {
        address,
        latitude: latitude || null,
        longitude: longitude || null
      },
      photo: req.file ? req.file.path : null, // comes from multer/cloudinary
      createdBy: req.user.id // comes from auth middleware (logged-in user)
    });

    res.status(201).json(issue);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// READ - Get all issues (with optional filters)
const getIssues = async (req, res) => {
  try {
    const { status, category, department } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (department) filter.department = department;

    const issues = await Issue.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json(issues);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ - Get a single issue by ID
const getIssueById = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('supporters', 'name');

    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }
    res.status(200).json(issue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// READ - Get issues created by the logged-in user (for "track your reports")
const getMyIssues = async (req, res) => {
  try {
    const issues = await Issue.find({ createdBy: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json(issues);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE - Update status (admin only)
const updateStatus = async (req, res) => {
  try {
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }
    res.status(200).json(issue);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// UPDATE - Assign department (admin only)
const assignDepartment = async (req, res) => {
  try {
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { department: req.body.department },
      { new: true, runValidators: true }
    );
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }
    res.status(200).json(issue);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// UPDATE - Support/unsupport an issue (toggle)
const toggleSupport = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    const userId = req.user.id;
    const alreadySupported = issue.supporters.includes(userId);

    if (alreadySupported) {
      issue.supporters = issue.supporters.filter(id => id.toString() !== userId);
    } else {
      issue.supporters.push(userId);
    }

    await issue.save();
    res.status(200).json(issue);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE - Remove an issue
const deleteIssue = async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    // Only the creator or an admin can delete
    if (issue.createdBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this issue' });
    }

    await Issue.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Issue deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET - Statistics for admin dashboard
const getStats = async (req, res) => {
  try {
    const total = await Issue.countDocuments();
    const pending = await Issue.countDocuments({ status: 'Pending' });
    const inProgress = await Issue.countDocuments({ status: 'In Progress' });
    const resolved = await Issue.countDocuments({ status: 'Resolved' });

    const byCategory = await Issue.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      total,
      pending,
      inProgress,
      resolved,
      byCategory
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// GET - Nearby issues based on lat/long (simple distance calculation)
const getNearbyIssues = async (req, res) => {
  try {
    const { lat, lng, radiusKm = 5 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const allIssues = await Issue.find({
      'location.latitude': { $exists: true, $ne: null },
      'location.longitude': { $exists: true, $ne: null }
    }).populate('createdBy', 'name');

    // Simple distance formula (Haversine) to filter nearby ones
    const toRad = (val) => (val * Math.PI) / 180;
    const nearby = allIssues.filter((issue) => {
      const dLat = toRad(issue.location.latitude - lat);
      const dLng = toRad(issue.location.longitude - lng);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(Number(lat))) * Math.cos(toRad(issue.location.latitude)) *
        Math.sin(dLng / 2) ** 2;
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distanceKm = 6371 * c; // Earth radius in km
      return distanceKm <= radiusKm;
    });

    res.status(200).json(nearby);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET - Public landing page stats & recently resolved issues
const getPublicStats = async (req, res) => {
  try {
    const [totalReported, totalResolved, activeCitizens, recentlyResolved] = await Promise.all([
      Issue.countDocuments(),
      Issue.countDocuments({ status: 'Resolved' }),
      User.countDocuments({ role: 'citizen' }),
      Issue.find({ status: 'Resolved' })
        .select('title category location status photo updatedAt createdAt')
        .sort({ updatedAt: -1 })
        .limit(3)
    ]);

    res.status(200).json({
      totalReported,
      totalResolved,
      activeCitizens,
      recentlyResolved
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createIssue,
  getIssues,
  getIssueById,
  getNearbyIssues,
  getMyIssues,
  updateStatus,
  assignDepartment,
  toggleSupport,
  deleteIssue,
  getStats,
  getPublicStats
};