import mongoose from 'mongoose';

/**
 * Represents a Project within a Workspace.
 * Real-world analogy: A specific initiative, software build, or marketing campaign.
 * 
 * Fields:
 * - name: The title of the project.
 * - description: Detailed text explaining the project's goals.
 * - workspace: Reference to the parent Workspace owning this project.
 * - createdBy: Reference to the User who created the project.
 */
const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: [true, 'Project must belong to a workspace'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project must have a creator'],
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
// Indexing on workspace is critical because the most common query will be finding all projects for a specific workspace.
projectSchema.index({ workspace: 1 });

const Project = mongoose.model('Project', projectSchema);

export default Project;
