import Task from '../models/Task.js';
import Project from '../models/Project.js';

export const resolveTaskWorkspace = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    if (!taskId) return res.status(400).json({ success: false, message: 'Task ID is required' });

    const task = await Task.findById(taskId).populate('assignee', 'name email avatar');
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project) return res.status(404).json({ success: false, message: 'Project not found for this task' });

    req.workspaceId = project.workspace;
    req.task = task; // Cache for controller
    next();
  } catch (error) {
    next(error);
  }
};
