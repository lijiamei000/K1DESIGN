import React from 'react';
import { Card, Progress, Button, Space, Typography, Tag } from 'antd';
import {
    CloseOutlined,
    MinusOutlined,
    UpOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    LoadingOutlined
} from '@ant-design/icons';
import { useTask } from '@/contexts/TaskContext';
import type { Task } from '@/contexts/TaskContext';

const { Text } = Typography;

const TaskProgressNotification: React.FC = () => {
    const { tasks, removeTask, isMinimized, setIsMinimized } = useTask();

    // 只显示未完成的任务
    const activeTasks = tasks.filter(task => task.status !== 'completed' && task.status !== 'failed');
    const completedTasks = tasks.filter(task => task.status === 'completed' || task.status === 'failed');

    // 如果没有任务，不显示
    if (tasks.length === 0) {
        return null;
    }

    const getStatusIcon = (status: Task['status']) => {
        switch (status) {
            case 'uploading':
                return <LoadingOutlined style={{ color: '#1890ff' }} />;
            case 'processing':
                return <LoadingOutlined style={{ color: '#1890ff' }} />;
            case 'completed':
                return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
            case 'failed':
                return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
            default:
                return null;
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                bottom: 24,
                right: 24,
                width: 720,
                maxHeight: isMinimized ? 'auto' : '80vh',
                zIndex: 1000,
                boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
                borderRadius: '8px',
                overflow: 'hidden',
            }}
        >
            <Card
                title={<Text strong style={{ fontSize: 16 }}>任务进度</Text>}
                extra={
                    <Button
                        type="text"
                        icon={isMinimized ? <UpOutlined /> : <MinusOutlined />}
                        onClick={() => setIsMinimized(!isMinimized)}
                    />
                }
                bodyStyle={{
                    padding: isMinimized ? 0 : '16px 20px',
                    maxHeight: isMinimized ? 0 : '60vh',
                    overflow: 'auto',
                    display: isMinimized ? 'none' : 'block',
                }}
                headStyle={{
                    minHeight: '56px',
                    padding: '0 20px',
                }}
            >
                <Space direction="vertical" style={{ width: '100%' }} size={0}>
                    {activeTasks.map((task, index) => (
                        <div key={task.id} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            width: '100%',
                            padding: '12px 0',
                            borderBottom: index < activeTasks.length - 1 || completedTasks.length > 0 ? '1px solid #f0f0f0' : 'none'
                        }}>
                            <div style={{ fontSize: 16, flexShrink: 0 }}>{getStatusIcon(task.status)}</div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{ fontSize: 14 }} ellipsis={{ tooltip: task.name }}>
                                    {task.name}
                                </Text>
                            </div>
                            <div style={{ flex: 1, minWidth: 100 }}>
                                <Progress
                                    percent={task.progress}
                                    status={task.status === 'failed' ? 'exception' : 'active'}
                                    size="small"
                                    format={(percent) => `${percent}%`}
                                />
                            </div>
                            {(task.status === 'completed' || task.status === 'failed') && (
                                <Button
                                    type="text"
                                    size="small"
                                    icon={<CloseOutlined />}
                                    onClick={() => removeTask(task.id)}
                                    style={{ flexShrink: 0 }}
                                />
                            )}
                        </div>
                    ))}

                    {completedTasks.map((task, index) => (
                        <div key={task.id} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            width: '100%',
                            padding: '12px 0',
                            borderBottom: index < completedTasks.length - 1 ? '1px solid #f0f0f0' : 'none'
                        }}>
                            <div style={{ fontSize: 16, flexShrink: 0 }}>{getStatusIcon(task.status)}</div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <Text
                                    type={task.status === 'failed' ? 'danger' : undefined}
                                    style={{ fontSize: 14 }}
                                    ellipsis={{ tooltip: task.name }}
                                >
                                    {task.name}
                                </Text>
                            </div>
                            {task.status === 'failed' && (
                                <Tag color="error">失败</Tag>
                            )}
                            <Button
                                type="text"
                                size="small"
                                icon={<CloseOutlined />}
                                onClick={() => removeTask(task.id)}
                                style={{ flexShrink: 0 }}
                            />
                        </div>
                    ))}
                </Space>
            </Card>
        </div>
    );
};

export default TaskProgressNotification;
