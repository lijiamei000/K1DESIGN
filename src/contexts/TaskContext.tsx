import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Task {
    id: string;
    name: string;
    type: 'import' | 'export' | 'parse';
    status: 'uploading' | 'processing' | 'completed' | 'failed';
    progress: number;
    message?: string;
    createTime: Date;
}

interface TaskContextType {
    tasks: Task[];
    addTask: (task: Omit<Task, 'id' | 'createTime'>) => string;
    updateTask: (id: string, updates: Partial<Task>) => void;
    removeTask: (id: string) => void;
    isMinimized: boolean;
    setIsMinimized: (minimized: boolean) => void;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export const TaskProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [isMinimized, setIsMinimized] = useState(false);

    const addTask = (task: Omit<Task, 'id' | 'createTime'>) => {
        const id = `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const newTask: Task = {
            ...task,
            id,
            createTime: new Date(),
        };
        setTasks(prev => [...prev, newTask]);
        return id;
    };

    const updateTask = (id: string, updates: Partial<Task>) => {
        setTasks(prev => prev.map(task =>
            task.id === id ? { ...task, ...updates } : task
        ));
    };

    const removeTask = (id: string) => {
        setTasks(prev => prev.filter(task => task.id !== id));
    };

    return (
        <TaskContext.Provider value={{
            tasks,
            addTask,
            updateTask,
            removeTask,
            isMinimized,
            setIsMinimized,
        }}>
            {children}
        </TaskContext.Provider>
    );
};

export const useTask = () => {
    const context = useContext(TaskContext);
    if (!context) {
        throw new Error('useTask must be used within a TaskProvider');
    }
    return context;
};
