import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import WorkspaceList from './pages/WorkspaceList';
import WorkspaceDashboard from './pages/WorkspaceDashboard';
import ProjectBoard from './pages/ProjectBoard';
import WorkspaceSettings from './pages/WorkspaceSettings';
import AdminDashboard from './pages/AdminDashboard';

// Create a client for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false, // Prevents background refetching during dev
      staleTime: 5 * 60 * 1000, // Data stays fresh for 5 minutes
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Protected Routes wrapped in the Layout shell */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              {/* Redirect root to workspaces */}
              <Route index element={<Navigate to="/workspaces" replace />} />
              <Route path="workspaces" element={<WorkspaceList />} />
              <Route path="workspaces/:workspaceId" element={<WorkspaceDashboard />} />
              <Route path="workspaces/:workspaceId/settings" element={<WorkspaceSettings />} />
              <Route path="workspaces/:workspaceId/admin" element={<AdminDashboard />} />
              <Route path="projects/:projectId" element={<ProjectBoard />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
