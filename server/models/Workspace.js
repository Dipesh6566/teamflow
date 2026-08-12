import mongoose from 'mongoose';

/**
 * Represents a Workspace in TeamFlow, acting as a container for projects and team members.
 * Real-world analogy: A company or a specific department's organization.
 * 
 * Fields:
 * - name: The display name of the workspace.
 * - owner: A reference to the User who created or owns the workspace.
 * - members: An array of users belonging to the workspace, each with a specific role.
 * - plan: The subscription tier ("free" or "pro") governing limits/features.
 */
const workspaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workspace name is required'],
      trim: true,
      minlength: [2, 'Workspace name must be at least 2 characters'],
      maxlength: [100, 'Workspace name cannot exceed 100 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Workspace must have an owner'],
    },
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        role: {
          type: String,
          enum: ['admin', 'member'],
          default: 'member',
        },
      },
    ],
    plan: {
      type: String,
      enum: ['free', 'pro'],
      default: 'free',
    },
    stripeCustomerId: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
// Adding an index on members.user allows us to quickly find all workspaces a user belongs to.
workspaceSchema.index({ 'members.user': 1 });

// Static method to check if a user is a member of a specific workspace
workspaceSchema.statics.isMember = async function (workspaceId, userId) {
  const workspace = await this.findOne({
    _id: workspaceId,
    'members.user': userId,
  });
  return !!workspace; // Returns true if found, false otherwise
};

const Workspace = mongoose.model('Workspace', workspaceSchema);

export default Workspace;
