import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AuthProvider, AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { useContext } from 'react';

// Mock the API
vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  }
}));

const TestComponent = () => {
  const { user, login, logout, loading } = useContext(AuthContext);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div data-testid="user">{user ? user.email : 'No user'}</div>
      <button onClick={() => login('test@test.com', 'pass')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
};

describe('AuthContext', () => {
  it('should start with no user', async () => {
    api.get.mockResolvedValueOnce({ data: { success: false } });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('No user');
    });
  });

  it('should update user on login', async () => {
    api.get.mockResolvedValueOnce({ data: { success: false } });
    api.post.mockResolvedValueOnce({ data: { success: true, user: { email: 'test@test.com' } } });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    // Wait for initial load
    await waitFor(() => expect(screen.getByTestId('user')).toHaveTextContent('No user'));

    // Trigger login
    screen.getByText('Login').click();

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('test@test.com');
    });
  });
});
