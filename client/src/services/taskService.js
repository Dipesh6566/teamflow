import api from './api';

export const taskService = {
  getProjectTasks: async (projectId) => {
    const { data } = await api.get(`/projects/${projectId}/tasks`);
    return data.data;
  },
  
  getTask: async (taskId) => {
    const { data } = await api.get(`/tasks/${taskId}`);
    return data.data;
  },
  
  createTask: async (projectId, taskData) => {
    const { data } = await api.post(`/projects/${projectId}/tasks`, taskData);
    return data.data;
  },
  
  updateTask: async (taskId, updateData) => {
    const { data } = await api.patch(`/tasks/${taskId}`, updateData);
    return data.data;
  },

  reorderTask: async (taskId, position, status) => {
    const { data } = await api.patch(`/tasks/${taskId}/reorder`, { position, status });
    return data.data;
  },
  
  deleteTask: async (taskId) => {
    const { data } = await api.delete(`/tasks/${taskId}`);
    return data.data;
  }
};
