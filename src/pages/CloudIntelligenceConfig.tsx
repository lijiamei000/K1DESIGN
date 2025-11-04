import React, { useState } from 'react';
import { Card, Form, Button, Space, Table, Tag, Modal, message, Switch } from 'antd';
import { SyncOutlined, CheckCircleOutlined, CloseCircleOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelInputNumber from '@/components/LabelInputNumber';

interface CloudConfig {
    key: string;
    name: string;
    serverUrl: string;
    status: 'connected' | 'disconnected' | 'syncing';
    lastSyncTime: string;
    syncInterval: number;
    autoSync: boolean;
    intelType: string[];
}

const CloudIntelligenceConfig: React.FC = () => {
    const [form] = Form.useForm();
    const [configModalVisible, setConfigModalVisible] = useState(false);
    const [editingConfig, setEditingConfig] = useState<CloudConfig | null>(null);
    const [syncing, setSyncing] = useState(false);

    const [configs, setConfigs] = useState<CloudConfig[]>([
        {
            key: '1',
            name: '云端情报中心1',
            serverUrl: 'https://cloud-intel.example.com',
            status: 'connected',
            lastSyncTime: '2024-04-08 15:30:00',
            syncInterval: 30,
            autoSync: true,
            intelType: ['IP情报', 'URL情报', '域名情报']
        },
        {
            key: '2',
            name: '云端情报中心2',
            serverUrl: 'https://cloud-intel2.example.com',
            status: 'disconnected',
            lastSyncTime: '2024-04-08 14:20:00',
            syncInterval: 60,
            autoSync: false,
            intelType: ['IP情报', 'URL情报']
        }
    ]);

    const handleAddConfig = () => {
        setEditingConfig(null);
        form.resetFields();
        setConfigModalVisible(true);
    };

    const handleEditConfig = (record: CloudConfig) => {
        setEditingConfig(record);
        form.setFieldsValue(record);
        setConfigModalVisible(true);
    };

    const handleSaveConfig = () => {
        form.validateFields().then(values => {
            if (editingConfig) {
                // 编辑
                setConfigs(configs.map(config =>
                    config.key === editingConfig.key
                        ? { ...config, ...values }
                        : config
                ));
                message.success('配置更新成功');
            } else {
                // 新增
                const newConfig: CloudConfig = {
                    key: String(Date.now()),
                    ...values,
                    status: 'disconnected',
                    lastSyncTime: '-'
                };
                setConfigs([...configs, newConfig]);
                message.success('配置添加成功');
            }
            setConfigModalVisible(false);
        });
    };

    const handleDeleteConfig = (key: string) => {
        Modal.confirm({
            title: '确认删除',
            icon: <ExclamationCircleOutlined />,
            content: '确定要删除此配置吗？',
            okText: '确定',
            cancelText: '取消',
            onOk: () => {
                setConfigs(configs.filter(config => config.key !== key));
                message.success('删除成功');
            }
        });
    };

    const handleSync = (key: string) => {
        setSyncing(true);
        // 模拟同步
        setTimeout(() => {
            setConfigs(configs.map(config =>
                config.key === key
                    ? {
                        ...config,
                        status: 'connected',
                        lastSyncTime: new Date().toLocaleString('zh-CN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: false
                        }).replace(/\//g, '-')
                    }
                    : config
            ));
            setSyncing(false);
            message.success('同步成功');
        }, 2000);
    };

    const handleToggleAutoSync = (key: string, checked: boolean) => {
        setConfigs(configs.map(config =>
            config.key === key
                ? { ...config, autoSync: checked }
                : config
        ));
        message.success(checked ? '已开启自动同步' : '已关闭自动同步');
    };

    const columns = [
        {
            title: '配置名称',
            dataIndex: 'name',
            key: 'name',
            width: 150
        },
        {
            title: '服务器地址',
            dataIndex: 'serverUrl',
            key: 'serverUrl',
            width: 250
        },
        {
            title: '情报类型',
            dataIndex: 'intelType',
            key: 'intelType',
            width: 200,
            render: (types: string[]) => (
                <>
                    {types.map(type => (
                        <Tag key={type} color="blue">{type}</Tag>
                    ))}
                </>
            )
        },
        {
            title: '同步间隔',
            dataIndex: 'syncInterval',
            key: 'syncInterval',
            width: 120,
            render: (interval: number) => `${interval}分钟`
        },
        {
            title: '连接状态',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (status: string) => {
                const statusConfig = {
                    connected: { color: 'success', icon: <CheckCircleOutlined />, text: '已连接' },
                    disconnected: { color: 'error', icon: <CloseCircleOutlined />, text: '未连接' },
                    syncing: { color: 'processing', icon: <SyncOutlined spin />, text: '同步中' }
                };
                const config = statusConfig[status as keyof typeof statusConfig];
                return (
                    <Tag color={config.color} icon={config.icon}>
                        {config.text}
                    </Tag>
                );
            }
        },
        {
            title: '最近同步时间',
            dataIndex: 'lastSyncTime',
            key: 'lastSyncTime',
            width: 180
        },
        {
            title: '自动同步',
            dataIndex: 'autoSync',
            key: 'autoSync',
            width: 100,
            render: (autoSync: boolean, record: CloudConfig) => (
                <Switch
                    checked={autoSync}
                    onChange={(checked) => handleToggleAutoSync(record.key, checked)}
                />
            )
        },
        {
            title: '操作',
            key: 'action',
            width: 200,
            render: (_: any, record: CloudConfig) => (
                <Space>
                    <Button
                        type="link"
                        size="small"
                        onClick={() => handleSync(record.key)}
                        loading={syncing}
                        disabled={record.status === 'syncing'}
                    >
                        立即同步
                    </Button>
                    <Button
                        type="link"
                        size="small"
                        onClick={() => handleEditConfig(record)}
                    >
                        编辑
                    </Button>
                    <Button
                        type="link"
                        size="small"
                        danger
                        onClick={() => handleDeleteConfig(record.key)}
                    >
                        删除
                    </Button>
                </Space>
            )
        }
    ];

    return (
        <div>
            <Card
                title="云端情报下发配置"
                extra={
                    <Button type="primary" onClick={handleAddConfig}>
                        新增配置
                    </Button>
                }
            >
                <Table
                    columns={columns}
                    dataSource={configs}
                    pagination={false}
                />
            </Card>

            <Modal
                title={editingConfig ? '编辑配置' : '新增配置'}
                open={configModalVisible}
                onOk={handleSaveConfig}
                onCancel={() => setConfigModalVisible(false)}
                width={600}
                okText="保存"
                cancelText="取消"
            >
                <Form
                    form={form}
                    layout="vertical"
                    initialValues={{
                        syncInterval: 30,
                        autoSync: true,
                        intelType: ['IP情报', 'URL情报', '域名情报']
                    }}
                >
                    <Form.Item
                        name="name"
                        label="配置名称"
                        rules={[{ required: true, message: '请输入配置名称' }]}
                    >
                        <LabelInput
                            label="配置名称"
                            placeholder="请输入配置名称"
                            required
                        />
                    </Form.Item>

                    <Form.Item
                        name="serverUrl"
                        label="服务器地址"
                        rules={[
                            { required: true, message: '请输入服务器地址' },
                            { type: 'url', message: '请输入有效的URL地址' }
                        ]}
                    >
                        <LabelInput
                            label="服务器地址"
                            placeholder="https://cloud-intel.example.com"
                            required
                        />
                    </Form.Item>

                    <Form.Item
                        name="intelType"
                        label="情报类型"
                        rules={[{ required: true, message: '请选择情报类型' }]}
                    >
                        <LabelSelect
                            label="情报类型"
                            mode="multiple"
                            placeholder="请选择情报类型"
                            required
                            options={[
                                { label: 'IP情报', value: 'IP情报' },
                                { label: 'URL情报', value: 'URL情报' },
                                { label: '域名情报', value: '域名情报' }
                            ]}
                        />
                    </Form.Item>

                    <Form.Item
                        name="syncInterval"
                        label="同步间隔（分钟）"
                        rules={[{ required: true, message: '请输入同步间隔' }]}
                    >
                        <LabelInputNumber
                            label="同步间隔"
                            placeholder="请输入同步间隔"
                            min={1}
                            max={1440}
                            required
                            style={{ width: '100%' }}
                        />
                    </Form.Item>

                    <Form.Item
                        name="autoSync"
                        label="自动同步"
                        valuePropName="checked"
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: 'rgba(0, 0, 0, 0.45)' }}>自动同步</span>
                            <Switch />
                        </div>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default CloudIntelligenceConfig;
