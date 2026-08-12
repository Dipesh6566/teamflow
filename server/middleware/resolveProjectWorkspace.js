import Project from '../models/Project.js';

export const resolveProjectWorkspace = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    if (!projectId) return res.status(400).json({ success: false, message: 'Project ID is required' });

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    req.workspaceId = project.workspace;
    req.project = project; // Cache for controller
    next();
  } catch (error) {
    next(error);
  }
};
