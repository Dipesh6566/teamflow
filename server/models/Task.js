import mongoose from 'mongoose';

/**
 * Represents an individual Task or ticket.
 * Real-world analogy: A specific piece of work that needs to be completed, such as "Design login screen".
 * 
 * Fields:
 * - title: Short summary of the task.
 * - description: Detailed context or instructions.
 * - status: The current state of the task (todo, in-progress, done).
 * - assignee: Optional reference to the User responsible for completing it.
 * - project: Reference to the parent Project this task belongs to.
 * - dueDate: Optional deadline for completion.
 * - position: A number used to manually order tasks within a specific column (status) on a Kanban board.
 */
const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['todo', 'in-progress', 'done'],
      default: 'todo',
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Task must belong to a project'],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    position: {
      type: Number,
      required: [true, 'Task position is required for ordering'],
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
// The most frequent query will be fetching all tasks for a specific project. 
// A compound index on project and status/position helps Kanban boards load efficiently.
taskSchema.index({ project: 1, status: 1, position: 1 });
// Also useful to quickly find tasks assigned to a specific user
taskSchema.index({ assignee: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
