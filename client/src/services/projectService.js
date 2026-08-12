import api from './api';

export const projectService = {
  getWorkspaceProjects: async (workspaceId) => {
    const { data } = await api.get(`/workspaces/${workspaceId}/projects`);
    return data.data;
  },
  
  createProject: async (workspaceId, projectData) => {
    const { data } = await api.post(`/workspaces/${workspaceId}/projects`, projectData);
    return data.data;
  },
  
  deleteProject: async (projectId) => {
    const { data } = await api.delete(`/projects/${projectId}`);
    return data.data;
  }
};
