import Task from '../models/Task.js';

// @desc    Create a new task
// @route   POST /api/projects/:projectId/tasks
// @access  Private (Workspace Member)
export const createTask = async (req, res, next) => {
  try {
    const { title, description, status, assignee, dueDate } = req.body;
    const { projectId } = req.params;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Task title is required' });
    }

    // Determine position: put at the end of the current status list
    const highestPosTask = await Task.findOne({ project: projectId, status: status || 'todo' })
      .sort('-position')
      .exec();
    const position = highestPosTask ? highestPosTask.position + 1024 : 1024; // Arbitrary gap for reordering

    const task = await Task.create({
      title,
      description,
      status,
      assignee,
      project: projectId,
      dueDate,
      position,
    });

    // Populate assignee before emitting
    await task.populate('assignee', 'name email avatar');

    // Emit real-time event
    req.io.to(`project:${projectId}`).emit('task:created', task);

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks for a project
// @route   GET /api/projects/:projectId/tasks
// @access  Private (Workspace Member)
export const listTasksForProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const tasks = await Task.find({ project: projectId })
      .populate('assignee', 'name email avatar')
      .sort('status position');

    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single task
// @route   GET /api/tasks/:taskId
// @access  Private (Workspace Member)
export const getTask = async (req, res, next) => {
  try {
    // req.task is already fetched and populated by resolveTaskWorkspace middleware
    res.status(200).json({ success: true, data: req.task });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task (General data like title, description)
// @route   PATCH /api/tasks/:taskId
// @access  Private (Workspace Member)
export const updateTask = async (req, res, next) => {
  try {
    const { title, description, status, assignee, dueDate } = req.body;

    const task = await Task.findByIdAndUpdate(
      req.task._id,
      { title, description, status, assignee, dueDate },
      { new: true, runValidators: true }
    ).populate('assignee', 'name email avatar');

    // Emit real-time event
    req.io.to(`project:${task.project}`).emit('task:updated', task);

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Reorder task (Drag and drop)
// @route   PATCH /api/tasks/:taskId/reorder
// @access  Private (Workspace Member)
export const reorderTask = async (req, res, next) => {
  try {
    const { position, status } = req.body;
    const task = req.task;

    if (position === undefined) {
       return res.status(400).json({ success: false, message: 'New position is required' });
    }
    
    // Update position and potentially status (if dragged across columns)
    task.position = position;
    if (status) task.status = status;
    
    await task.save();
    // It's already populated by the resolver, but we re-populate to be safe after saving
    await task.populate('assignee', 'name email avatar');

    // Emit real-time event
    req.io.to(`project:${task.project}`).emit('task:reordered', task);

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:taskId
// @access  Private (Workspace Member)
export const deleteTask = async (req, res, next) => {
  try {
    const task = req.task;

    await task.deleteOne();

    // Emit real-time event
    req.io.to(`project:${task.project}`).emit('task:deleted', { _id: task._id });

    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};
