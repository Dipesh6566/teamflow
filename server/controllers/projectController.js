import Project from '../models/Project.js';
import Workspace from '../models/Workspace.js';
import Task from '../models/Task.js';

// @desc    Create a new project
// @route   POST /api/workspaces/:workspaceId/projects
// @access  Private (Workspace Member)
export const createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const { workspaceId } = req.params; // Or req.workspace._id from middleware

    if (!name) {
      return res.status(400).json({ success: false, message: 'Project name is required' });
    }

    const project = await Project.create({
      name,
      description,
      workspace: workspaceId,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all projects for a specific workspace
// @route   GET /api/workspaces/:workspaceId/projects
// @access  Private (Workspace Member)
export const getWorkspaceProjects = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;

    const projects = await Project.find({ workspace: workspaceId })
      .populate('createdBy', 'name email avatar');

    res.status(200).json({ success: true, count: projects.length, data: projects });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a project
// @route   DELETE /api/projects/:projectId
// @access  Private (Must be Admin of the parent workspace)
export const deleteProject = async (req, res, next) => {
  try {
    // project is already fetched and populated by resolveProjectWorkspace
    const project = req.project;

    // Delete all tasks associated with this project first
    await Task.deleteMany({ project: project._id });

    await project.deleteOne();

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
