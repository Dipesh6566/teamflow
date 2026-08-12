import Workspace from '../models/Workspace.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';

// @desc    Create a new workspace
// @route   POST /api/workspaces
// @access  Private
export const createWorkspace = async (req, res, next) => {
  try {
    const { name, plan } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Workspace name is required' });
    }

    const workspace = await Workspace.create({
      name,
      plan: plan || 'free',
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }],
    });

    res.status(201).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all workspaces for current user
// @route   GET /api/workspaces
// @access  Private
export const getWorkspaces = async (req, res, next) => {
  try {
    const workspaces = await Workspace.find({ 'members.user': req.user._id })
      .populate('owner', 'name email avatar');

    res.status(200).json({ success: true, count: workspaces.length, data: workspaces });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single workspace
// @route   GET /api/workspaces/:workspaceId
// @access  Private (Workspace Member)
export const getWorkspaceById = async (req, res, next) => {
  try {
    // req.workspace is provided by requireWorkspaceRole middleware
    const workspace = await Workspace.findById(req.workspace._id)
      .populate('owner', 'name email avatar')
      .populate('members.user', 'name email avatar');

    res.status(200).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

// @desc    Invite a member to a workspace
// @route   POST /api/workspaces/:workspaceId/invite
// @access  Private (Workspace Admin)
export const inviteMember = async (req, res, next) => {
  try {
    const { email, role } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required to invite a user' });
    }

    const userToInvite = await User.findOne({ email });
    if (!userToInvite) {
      return res.status(404).json({ success: false, message: 'No user found with that email' });
    }

    const workspace = req.workspace; // from requireWorkspaceRole

    // Check if user is already a member
    const isAlreadyMember = workspace.members.some(
      (member) => member.user.toString() === userToInvite._id.toString()
    );

    if (isAlreadyMember) {
      return res.status(400).json({ success: false, message: 'User is already a member of this workspace' });
    }

    // Add user to workspace
    workspace.members.push({ user: userToInvite._id, role: role === 'admin' ? 'admin' : 'member' });
    await workspace.save();

    res.status(200).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a member from a workspace
// @route   DELETE /api/workspaces/:workspaceId/members/:userId
// @access  Private (Workspace Admin)
export const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const workspace = req.workspace; // from requireWorkspaceRole

    // Cannot remove the owner
    if (workspace.owner.toString() === userId) {
      return res.status(400).json({ success: false, message: 'Cannot remove the workspace owner' });
    }

    const initialLength = workspace.members.length;
    workspace.members = workspace.members.filter(
      (member) => member.user.toString() !== userId
    );

    if (workspace.members.length === initialLength) {
       return res.status(404).json({ success: false, message: 'User is not a member of this workspace' });
    }

    await workspace.save();

    res.status(200).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a member's role
// @route   PATCH /api/workspaces/:workspaceId/members/:userId/role
// @access  Private (Admin)
export const updateMemberRole = async (req, res, next) => {
  try {
    const { workspaceId, userId } = req.params;
    const { role } = req.body;

    if (!['admin', 'member'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const workspace = await Workspace.findOneAndUpdate(
      { _id: workspaceId, 'members.user': userId },
      { $set: { 'members.$.role': role } },
      { new: true }
    ).populate('members.user', 'name email avatar');

    if (!workspace) {
      return res.status(404).json({ success: false, message: 'Workspace or member not found' });
    }

    res.status(200).json({ success: true, data: workspace });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Workspace Analytics
// @route   GET /api/workspaces/:workspaceId/analytics
// @access  Private (Admin)
export const getWorkspaceAnalytics = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    // 1. Find all project IDs in this workspace
    const projects = await Project.find({ workspace: workspaceId }).select('_id');
    const projectIds = projects.map(p => p._id);

    // If no projects, return empty analytics
    if (projectIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: { tasksByStatus: [], weeklyCompletions: [], memberActivity: [] }
      });
    }

    // 2. Tasks by Status (Pipeline 1)
    const tasksByStatus = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // 3. Tasks completed per week (last 8 weeks) (Pipeline 2)
    const eightWeeksAgo = new Date();
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

    const weeklyCompletions = await Task.aggregate([
      { 
        $match: { 
          project: { $in: projectIds },
          status: 'done',
          updatedAt: { $gte: eightWeeksAgo } // Assuming updatedAt is when it was marked done
        } 
      },
      {
        $group: {
          _id: {
            year: { $year: '$updatedAt' },
            week: { $week: '$updatedAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } }
    ]);

    // Format weekly data for Recharts (e.g., "Week 45")
    const formattedWeekly = weeklyCompletions.map(w => ({
      week: `Week ${w._id.week}`,
      completed: w.count
    }));

    // 4. Member Activity (Pipeline 3)
    const memberActivity = await Task.aggregate([
      { $match: { project: { $in: projectIds }, assignee: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          totalAssigned: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userDetails'
        }
      },
      { $unwind: '$userDetails' },
      {
        $project: {
          _id: 1,
          name: '$userDetails.name',
          totalAssigned: 1,
          completed: 1
        }
      },
      { $sort: { completed: -1 } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        tasksByStatus,
        weeklyCompletions: formattedWeekly,
        memberActivity
      }
    });
  } catch (error) {
    next(error);
  }
};
