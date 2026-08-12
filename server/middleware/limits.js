import Workspace from '../models/Workspace.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';

export const enforceLimits = async (req, res, next) => {
  try {
    // Project limits: req.params.workspaceId
    // Task limits: req.params.projectId (needs to lookup workspace)
    
    let workspaceId = req.params.workspaceId;
    let isTaskCreation = false;

    if (!workspaceId && req.params.projectId) {
      const project = await Project.findById(req.params.projectId);
      if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
      workspaceId = project.workspace;
      isTaskCreation = true;
    }

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });

    // Pro plan has no limits
    if (workspace.plan === 'pro') {
      return next();
    }

    // Free plan limits
    if (isTaskCreation) {
      // Check task limits (max 10 tasks total in the project)
      const taskCount = await Task.countDocuments({ project: req.params.projectId });
      if (taskCount >= 10) {
        res.status(403);
        return next(new Error('Free plan limit reached: Maximum 10 tasks per project. Please upgrade to Pro.'));
      }
    } else {
      // Check project limits (max 1 project in the workspace)
      const projectCount = await Project.countDocuments({ workspace: workspaceId });
      if (projectCount >= 1) {
        res.status(403);
        return next(new Error('Free plan limit reached: Maximum 1 project per workspace. Please upgrade to Pro.'));
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};
