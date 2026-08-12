import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workspaceService } from '../services/workspaceService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  LineChart, Line 
} from 'recharts';

const AdminDashboard = () => {
  const { workspaceId } = useParams();
  const queryClient = useQueryClient();

  // Fetch workspace details (for member management)
  const { data: workspace, isLoading: wsLoading } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => workspaceService.getWorkspaceById(workspaceId),
  });

  // Fetch analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['analytics', workspaceId],
    queryFn: () => workspaceService.getWorkspaceAnalytics(workspaceId),
  });

  // Mutations
  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }) => workspaceService.updateMemberRole(workspaceId, userId, role),
    onSuccess: () => queryClient.invalidateQueries(['workspace', workspaceId])
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId) => workspaceService.removeMember(workspaceId, userId),
    onSuccess: () => queryClient.invalidateQueries(['workspace', workspaceId])
  });

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');

  const inviteMutation = useMutation({
    mutationFn: (data) => workspaceService.inviteMember(workspaceId, data.email, data.role),
    onSuccess: () => {
      queryClient.invalidateQueries(['workspace', workspaceId]);
      setInviteEmail('');
      setInviteRole('member');
    },
    onError: (err) => {
      alert(`Failed to invite member: ${err.message}`);
    }
  });

  const handleInvite = (e) => {
    e.preventDefault();
    inviteMutation.mutate({ email: inviteEmail, role: inviteRole });
  };

  if (wsLoading || analyticsLoading) return <div className="p-8 text-gray-500">Loading admin dashboard...</div>;

  const { tasksByStatus, weeklyCompletions, memberActivity } = analytics || {};

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 space-y-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Analytics and member management for {workspace?.name}</p>
      </div>

      {/* --- ANALYTICS SECTION --- */}
      <div className="space-y-8">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-2">Workspace Analytics</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Chart 1: Tasks by Status */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-6">Tasks by Status</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tasksByStatus}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="_id" tickFormatter={(val) => val.toUpperCase()} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip cursor={{fill: 'transparent'}} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Weekly Completions */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="font-semibold text-gray-700 mb-6">Tasks Completed (Last 8 Weeks)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyCompletions}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="week" />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip />
                  <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Leaderboard Table */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
          <h3 className="font-semibold text-gray-700 mb-4">Member Activity Leaderboard</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                <tr>
                  <th className="px-4 py-3 rounded-l-lg">Member</th>
                  <th className="px-4 py-3 text-center">Tasks Assigned</th>
                  <th className="px-4 py-3 text-center">Tasks Completed</th>
                  <th className="px-4 py-3 text-center rounded-r-lg">Completion Rate</th>
                </tr>
              </thead>
              <tbody>
                {memberActivity?.length === 0 && (
                  <tr>
                    <td colSpan="4" className="text-center py-4 text-gray-400">No task activity found.</td>
                  </tr>
                )}
                {memberActivity?.map((activity) => (
                  <tr key={activity._id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{activity.name}</td>
                    <td className="px-4 py-3 text-center">{activity.totalAssigned}</td>
                    <td className="px-4 py-3 text-center font-semibold text-green-600">{activity.completed}</td>
                    <td className="px-4 py-3 text-center">
                      {activity.totalAssigned > 0 
                        ? Math.round((activity.completed / activity.totalAssigned) * 100) 
                        : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* --- MEMBER MANAGEMENT SECTION --- */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-gray-800 border-b pb-2">Member Management</h2>
        
        {/* Invite Form */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6">
          <h3 className="font-semibold text-gray-700 mb-4">Invite New Member</h3>
          <form onSubmit={handleInvite} className="flex flex-col md:flex-row gap-4 items-start md:items-end">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="colleague@example.com"
              />
            </div>
            <div className="w-full md:w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={inviteMutation.isLoading || !inviteEmail.trim()}
              className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {inviteMutation.isLoading ? 'Inviting...' : 'Invite Member'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {workspace?.members.map((member) => (
                <tr key={member.user._id} className="border-b border-gray-50 last:border-0">
                  <td className="px-6 py-4 font-medium text-gray-800">{member.user.name}</td>
                  <td className="px-6 py-4">{member.user.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-bold rounded-md ${
                      member.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {member.role.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <select
                      value={member.role}
                      onChange={(e) => updateRoleMutation.mutate({ userId: member.user._id, role: e.target.value })}
                      disabled={updateRoleMutation.isLoading}
                      className="text-sm bg-gray-50 border border-gray-300 text-gray-900 rounded-md py-1.5 px-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => removeMemberMutation.mutate(member.user._id)}
                      disabled={removeMemberMutation.isLoading}
                      className="text-red-500 hover:text-red-700 font-medium px-2 py-1.5 hover:bg-red-50 rounded-md transition-colors"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminDashboard;
