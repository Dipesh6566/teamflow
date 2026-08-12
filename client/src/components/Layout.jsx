import { useContext } from 'react';
import { Outlet, Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AuthContext } from '../context/AuthContext';
import { workspaceService } from '../services/workspaceService';

const Layout = () => {
  const { user, logout } = useContext(AuthContext);
  const { workspaceId } = useParams();

  // Fetch workspaces globally for the top-nav switcher
  const { data: workspaces, isLoading } = useQuery({
    queryKey: ['workspaces'],
    queryFn: workspaceService.getWorkspaces,
  });

  const currentWorkspace = workspaces?.find((w) => w._id === workspaceId);

  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-4 text-2xl font-black text-blue-500 border-b border-gray-800">
          TeamFlow
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link
            to="/workspaces"
            className="block px-4 py-2 rounded-md hover:bg-gray-800 transition-colors"
          >
            All Workspaces
          </Link>
          
          {currentWorkspace && (
            <>
              <div className="pt-4 pb-2 px-4 text-xs font-bold text-gray-500 uppercase tracking-wider">
                Current Workspace
              </div>
              <Link
                to={`/workspaces/${workspaceId}`}
                className="block px-4 py-2 rounded-md hover:bg-gray-800 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to={`/workspaces/${workspaceId}/settings`}
                className="block px-4 py-2 rounded-md hover:bg-gray-800 transition-colors"
              >
                Billing Settings
              </Link>
              {/* Only show Admin link if user is admin - in a real app you'd check role here */}
              <Link
                to={`/workspaces/${workspaceId}/admin`}
                className="block px-4 py-2 rounded-md hover:bg-gray-800 transition-colors text-purple-400"
              >
                Admin Panel
              </Link>
            </>
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation */}
        <header className="h-16 bg-white border-b flex items-center justify-between px-6 shadow-sm">
          <div className="flex items-center">
            {currentWorkspace ? (
              <span className="font-semibold text-gray-800 text-lg">
                Workspace: <span className="text-blue-600">{currentWorkspace.name}</span>
              </span>
            ) : (
              <span className="font-semibold text-gray-800 text-lg">Global Dashboard</span>
            )}
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-gray-600">
              {user?.name}
            </span>
            <button
              onClick={logout}
              className="px-3 py-1 bg-red-50 text-red-600 text-sm font-medium rounded-md hover:bg-red-100 transition-colors"
            >
              Log Out
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="flex-1 overflow-auto p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
