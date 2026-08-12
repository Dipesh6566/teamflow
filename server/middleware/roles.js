import Workspace from '../models/Workspace.js';

/**
 * Middleware to authorize users based on their role in a specific workspace.
 * Assumes `req.user` is already populated by the `protect` middleware.
 * Assumes the workspace ID is available in `req.params.workspaceId`.
 * 
 * @param {string} minRole - The minimum role required ('member' or 'admin')
 */
export const requireWorkspaceRole = (minRole) => {
  return async (req, res, next) => {
    try {
      const workspaceId = req.workspaceId || req.params.workspaceId;

      if (!workspaceId) {
        return res.status(400).json({
          success: false,
          message: 'Workspace ID is required for authorization',
        });
      }

      // Find the workspace and check if the user is a member
      const workspace = await Workspace.findOne({
        _id: workspaceId,
        'members.user': req.user._id,
      });

      if (!workspace) {
        return res.status(403).json({
          success: false,
          message: 'You are not a member of this workspace',
        });
      }

      // Find the user's role in this workspace
      const member = workspace.members.find(
        (m) => m.user.toString() === req.user._id.toString()
      );

      // Check role hierarchy
      // Admin can do anything a member can do.
      if (minRole === 'admin' && member.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to perform this action. Admin role required.',
        });
      }

      // User has required role, attach workspace to request for convenience in controllers
      req.workspace = workspace;
      next();
    } catch (error) {
      next(error);
    }
  };
};
