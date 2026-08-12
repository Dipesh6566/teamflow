import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors 
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { taskService } from '../services/taskService';
import { useSocket } from '../hooks/useSocket';
import KanbanColumn from '../components/KanbanColumn';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import { User, Wifi, WifiOff } from 'lucide-react';

const COLUMNS = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' }
];

const ProjectBoard = () => {
  const { projectId } = useParams();
  const queryClient = useQueryClient();
  const [activeTask, setActiveTask] = useState(null);
  const [editingTask, setEditingTask] = useState(null);

  // Real-time Collaboration Hook
  const { activeUsers, subscribeToEvent, isConnected } = useSocket(projectId);

  // Fetch Tasks
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => taskService.getProjectTasks(projectId),
  });

  // --- REAL-TIME CACHE UPDATERS ---
  
  useEffect(() => {
    const unsubCreated = subscribeToEvent('task:created', (newTask) => {
      queryClient.setQueryData(['tasks', projectId], (oldTasks = []) => {
        return [...oldTasks, newTask].sort((a, b) => a.position - b.position);
      });
    });

    const unsubUpdated = subscribeToEvent('task:updated', (updatedTask) => {
      queryClient.setQueryData(['tasks', projectId], (oldTasks = []) => {
        return oldTasks.map(t => t._id === updatedTask._id ? updatedTask : t);
      });
    });

    const unsubReordered = subscribeToEvent('task:reordered', (reorderedTask) => {
      queryClient.setQueryData(['tasks', projectId], (oldTasks = []) => {
        return oldTasks.map(t => t._id === reorderedTask._id ? reorderedTask : t)
          .sort((a, b) => a.position - b.position);
      });
    });

    const unsubDeleted = subscribeToEvent('task:deleted', (data) => {
      queryClient.setQueryData(['tasks', projectId], (oldTasks = []) => {
        return oldTasks.filter(t => t._id !== data._id);
      });
    });

    return () => {
      if (unsubCreated) unsubCreated();
      if (unsubUpdated) unsubUpdated();
      if (unsubReordered) unsubReordered();
      if (unsubDeleted) unsubDeleted();
    };
  }, [projectId, queryClient, subscribeToEvent]);

  // Re-fetch everything if we reconnect to catch up on missed events
  useEffect(() => {
    if (isConnected) {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    }
  }, [isConnected, projectId, queryClient]);

  // --- MUTATIONS WITH OPTIMISTIC UPDATES ---

  const reorderMutation = useMutation({
    mutationFn: ({ taskId, position, status }) => taskService.reorderTask(taskId, position, status),
    onMutate: async ({ taskId, position, status }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks', projectId] });
      const previousTasks = queryClient.getQueryData(['tasks', projectId]);

      queryClient.setQueryData(['tasks', projectId], (oldTasks) => {
        if (!oldTasks) return [];
        return oldTasks.map(t => 
          t._id === taskId 
            ? { ...t, position, status: status || t.status } 
            : t
        ).sort((a, b) => a.position - b.position);
      });

      return { previousTasks };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['tasks', projectId], context.previousTasks);
      alert("Failed to move task. Reverting.");
    },
    // The fallback: always invalidate after a mutation finishes (success or error).
    // This allows setQueryData to give an instant UI update from the socket,
    // while React Query's background refetch ensures consistency if an event was missed.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: (taskData) => taskService.createTask(projectId, taskData),
    onError: (error) => {
      // Custom error message from our enforceLimits middleware
      if (error.message && error.message.includes('Free plan limit reached')) {
        alert(`${error.message}\n\nGo to Workspace Settings to upgrade.`);
      } else {
        alert(`Failed to create task: ${error.message}`);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    }
  });

  // --- DND HANDLERS ---

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event) => {
    const { active } = event;
    const task = tasks.find((t) => t._id === active.id);
    setActiveTask(task);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeTask = tasks.find(t => t._id === active.id);
    const overId = over.id;

    if (!activeTask) return;

    let newStatus = activeTask.status;
    const isOverColumn = COLUMNS.find(c => c.id === overId);
    
    if (isOverColumn) {
      newStatus = overId;
    } else {
      const overTask = tasks.find(t => t._id === overId);
      if (overTask) newStatus = overTask.status;
    }

    const columnTasks = tasks.filter(t => t.status === newStatus).sort((a, b) => a.position - b.position);
    
    let newPosition = 1024; 

    if (isOverColumn) {
      if (columnTasks.length > 0) {
        newPosition = columnTasks[columnTasks.length - 1].position + 1024;
      }
    } else {
      const overIndex = columnTasks.findIndex(t => t._id === overId);
      
      if (overIndex === 0) {
        newPosition = columnTasks[0].position / 2;
      } else if (overIndex > 0) {
        const prevPos = columnTasks[overIndex - 1].position;
        const nextPos = columnTasks[overIndex].position;
        newPosition = (prevPos + nextPos) / 2;
      }
    }

    if (activeTask.status === newStatus && activeTask.position === newPosition) {
      return;
    }

    reorderMutation.mutate({
      taskId: activeTask._id,
      position: newPosition,
      status: newStatus
    });
  };

  if (isLoading) return <div className="p-8 text-gray-500">Loading Kanban board...</div>;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      
      {/* Header & Presence */}
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Project Board</h1>
          <p className="text-sm text-gray-500">Drag and drop tasks to organize your workflow.</p>
        </div>
        
        {/* Presence Avatars */}
        <div className="flex items-center">
          {/* Connection Status Indicator */}
          {!isConnected ? (
            <div className="flex items-center text-xs text-red-500 mr-6 bg-red-50 px-2 py-1 rounded-full font-medium shadow-sm animate-pulse" title="Disconnected. Trying to reconnect...">
              <WifiOff size={14} className="mr-1.5" />
              <span>Offline</span>
            </div>
          ) : (
            <div className="flex items-center text-xs text-green-600 mr-6 bg-green-50 px-2 py-1 rounded-full font-medium shadow-sm" title="Connected to real-time sync">
              <Wifi size={14} className="mr-1.5" />
              <span>Live</span>
            </div>
          )}
          
          <span className="text-xs text-gray-400 mr-3 font-medium uppercase tracking-wider">Currently Viewing</span>
          <div className="flex -space-x-2">
            {activeUsers.map((client) => (
              <div 
                key={client.socketId} 
                className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-600 border-2 border-white shadow-sm ring-1 ring-gray-100"
                title={client.user?.name}
              >
                {client.user?.name ? client.user.name.charAt(0).toUpperCase() : <User size={14} />}
              </div>
            ))}
            {activeUsers.length === 0 && (
              <span className="text-sm text-gray-400 italic">Just you</span>
            )}
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex flex-1 gap-6 overflow-x-auto pb-4">
          {COLUMNS.map((col) => {
            const columnTasks = tasks
              .filter((t) => t.status === col.id)
              .sort((a, b) => a.position - b.position);

            return (
              <KanbanColumn
                key={col.id}
                status={col.id}
                title={col.title}
                tasks={columnTasks}
                onTaskClick={(task) => setEditingTask(task)}
                onAddTask={(data) => createTaskMutation.mutate(data)}
              />
            );
          })}
        </div>

        <DragOverlay>
          {activeTask ? <TaskCard task={activeTask} onClick={() => {}} /> : null}
        </DragOverlay>
      </DndContext>

      {editingTask && (
        <TaskModal
          task={editingTask}
          projectId={projectId}
          onClose={() => setEditingTask(null)}
        />
      )}
    </div>
  );
};

export default ProjectBoard;
