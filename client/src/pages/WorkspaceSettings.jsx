import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workspaceService } from '../services/workspaceService';
import { CheckCircle2, AlertCircle } from 'lucide-react';

const WorkspaceSettings = () => {
  const { workspaceId } = useParams();
  const [searchParams] = useSearchParams();
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Fetch workspace details
  const { data: workspace, isLoading } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => workspaceService.getWorkspaceById(workspaceId),
  });

  const paymentStatus = searchParams.get('payment');

  const handleUpgrade = async () => {
    try {
      setIsRedirecting(true);
      const url = await workspaceService.createCheckoutSession(workspaceId);
      window.location.href = url; // Redirect to Stripe
    } catch (error) {
      alert(error.message || 'Failed to start checkout');
      setIsRedirecting(false);
    }
  };

  if (isLoading) return <div className="p-8 text-gray-500">Loading settings...</div>;

  const isPro = workspace?.plan === 'pro';

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Workspace Settings</h1>

      {paymentStatus === 'success' && (
        <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center text-green-800">
          <CheckCircle2 className="mr-3" />
          <span>Payment successful! Your workspace has been upgraded to Pro.</span>
        </div>
      )}

      {paymentStatus === 'cancel' && (
        <div className="mb-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center text-yellow-800">
          <AlertCircle className="mr-3" />
          <span>Checkout was canceled. Your plan has not been changed.</span>
        </div>
      )}

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-6">Billing & Plan</h2>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-gray-50 rounded-xl border border-gray-100">
          <div>
            <p className="text-sm text-gray-500 font-medium uppercase tracking-wider mb-1">Current Plan</p>
            <div className="flex items-center space-x-3">
              <span className={`text-2xl font-black ${isPro ? 'text-purple-600' : 'text-blue-600'} capitalize`}>
                {workspace?.plan || 'Free'}
              </span>
              {isPro && (
                <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-md">
                  Active
                </span>
              )}
            </div>
            {!isPro && (
              <p className="text-sm text-gray-600 mt-2">
                Limited to 1 project and 10 tasks per project.
              </p>
            )}
            {isPro && (
              <p className="text-sm text-gray-600 mt-2">
                Enjoy unlimited projects and tasks!
              </p>
            )}
          </div>

          <div className="mt-6 md:mt-0">
            {!isPro ? (
              <button
                onClick={handleUpgrade}
                disabled={isRedirecting}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-sm transition-colors disabled:opacity-50"
              >
                {isRedirecting ? 'Redirecting to Stripe...' : 'Upgrade to Pro - $9/mo'}
              </button>
            ) : (
              <button
                disabled
                className="px-6 py-3 bg-gray-200 text-gray-500 font-bold rounded-xl cursor-not-allowed"
              >
                You are on Pro
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceSettings;
