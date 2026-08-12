import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import KanbanColumn from '../components/KanbanColumn';

// @dnd-kit heavily relies on DOM measurement APIs that JSDOM doesn't support well.
// So instead of testing a full physical drag, we test that the columns render correctly
// and pass the right props.

describe('KanbanColumn', () => {
  const mockTasks = [
    { _id: '1', title: 'Task 1', status: 'todo' },
    { _id: '2', title: 'Task 2', status: 'todo' },
  ];

  it('renders the correct title and task count', () => {
    render(
      <KanbanColumn 
        status="todo" 
        title="To Do" 
        tasks={mockTasks} 
        onTaskClick={() => {}} 
        onAddTask={() => {}} 
      />
    );

    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // Count badge
  });

  it('renders all tasks passed to it', () => {
    render(
      <KanbanColumn 
        status="todo" 
        title="To Do" 
        tasks={mockTasks} 
        onTaskClick={() => {}} 
        onAddTask={() => {}} 
      />
    );

    expect(screen.getByText('Task 1')).toBeInTheDocument();
    expect(screen.getByText('Task 2')).toBeInTheDocument();
  });
});
