import api from './api';

export const workspaceService = {
  getWorkspaces: async () => {
    const { data } = await api.get('/workspaces');
    return data.data; // Return the inner data array from the backend response structure
  },
  
  getWorkspaceById: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}`);
    return data.data;
  },
  
  createWorkspace: async (workspaceData) => {
    const { data } = await api.post('/workspaces', workspaceData);
    return data.data;
  },
  
  inviteMember: async (workspaceId, email, role) => {
    const { data } = await api.post(`/workspaces/${workspaceId}/invite`, { email, role });
    return data.data;
  },

  removeMember: async (workspaceId, userId) => {
    const { data } = await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
    return data.data;
  },

  createCheckoutSession: async (workspaceId) => {
    const { data } = await api.post(`/workspaces/${workspaceId}/billing/checkout`);
    return data.url; // Returns the Stripe redirect URL
  },

  updateMemberRole: async (workspaceId, userId, role) => {
    const { data } = await api.patch(`/workspaces/${workspaceId}/members/${userId}/role`, { role });
    return data.data;
  },

  getWorkspaceAnalytics: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}/analytics`);
    return data.data;
  }
};
