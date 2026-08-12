import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';

const KanbanColumn = ({ status, title, tasks, onTaskClick, onAddTask }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Setup droppable area
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: {
      type: 'Column',
      status,
    },
  });

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      setIsAdding(false);
      return;
    }
    
    onAddTask({ title: newTaskTitle, status });
    setNewTaskTitle('');
    setIsAdding(false);
  };

  return (
    <div className="flex flex-col bg-gray-100 rounded-xl w-80 max-h-full overflow-hidden shrink-0 border border-gray-200">
      {/* Column Header */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-xl">
        <h3 className="font-semibold text-gray-700">{title}</h3>
        <span className="bg-gray-200 text-gray-600 text-xs font-bold px-2 py-1 rounded-full">
          {tasks.length}
        </span>
      </div>

      {/* Droppable Task List */}
      <div 
        ref={setNodeRef} 
        className={`flex-1 overflow-y-auto p-3 flex flex-col gap-3 transition-colors ${isOver ? 'bg-blue-50/50' : ''}`}
      >
        <SortableContext items={tasks.map(t => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <TaskCard key={task._id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>

        {/* Quick Add Form */}
        {isAdding ? (
          <form onSubmit={handleAddTask} className="mt-2 bg-white p-3 rounded-lg shadow-sm border border-blue-300">
            <input
              type="text"
              autoFocus
              placeholder="What needs to be done?"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="w-full text-sm outline-none mb-3"
            />
            <div className="flex items-center gap-2">
              <button 
                type="submit" 
                className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded font-medium hover:bg-blue-700"
              >
                Save
              </button>
              <button 
                type="button" 
                onClick={() => setIsAdding(false)}
                className="text-gray-500 text-xs px-2 py-1.5 hover:bg-gray-100 rounded"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center text-gray-500 hover:text-gray-800 hover:bg-gray-200 p-2 rounded-lg text-sm font-medium transition-colors w-full mt-2"
          >
            <Plus size={16} className="mr-2" />
            Add Task
          </button>
        )}
      </div>
    </div>
  );
};

export default KanbanColumn;
