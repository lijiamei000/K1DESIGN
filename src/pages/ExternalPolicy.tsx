import React, { useState } from 'react';
import { Card, Table, Button, Space, Switch, Row, Col, message, Modal, Form } from 'antd';
import { ExclamationCircleOutlined, PlusOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelTextArea from '@/components/LabelTextArea';

interface PolicyData {
    key: string;
    policyName: string;
    assetGroup: string[];
    intelligenceSource: string[];
    action: string;
    description: string;
    status: boolean;
}

// New interfaces for URL and IP lists
interface CustomUrlData {
    key: string;
    url: string;
    description: string;
}

interface CustomIpData {
    key: string;
    ip: string;
    description: string;
}

const tabList = [
    { key: 'policy', tab: '策略列表' },
    { key: 'customUrl', tab: '自定义外联URL' },
    { key: 'customIp', tab: '自定义外联IP' },
];

const intelSourceOptions = [
    { label: '公有情报源', value: 'public' },
    { label: '自定义外联URL', value: 'custom_url' },
    { label: '自定义外联IP', value: 'custom_ip' },
];

const ExternalPolicy: React.FC = () => {
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingPolicy, setEditingPolicy] = useState<PolicyData | null>(null);
    const [policyData, setPolicyData] = useState<PolicyData[]>([
        {
            key: '1',
            policyName: '默认外联检测策略',
            assetGroup: ['所有资产'],
            intelligenceSource: ['public'],
            action: '阻断',
            description: '系统默认的外联检测策略',
            status: true,
        },
    ]);

    const [customUrlData] = useState<CustomUrlData[]>([
        { key: '1', url: 'http://example.com/malicious', description: '恶意软件下载地址' }
    ]);
    const [customIpData] = useState<CustomIpData[]>([
        { key: '1', ip: '1.2.3.4', description: 'C&C服务器' }
    ]);

    const [activeTabKey, setActiveTabKey] = useState<string>('policy');
    const [form] = Form.useForm();

    const handleStatusChange = (checked: boolean, record: PolicyData) => {
        const newData = policyData.map(item => {
            if (item.key === record.key) {
                return { ...item, status: checked };
            }
            return item;
        });
        setPolicyData(newData);
        if (checked) {
            message.success(`${record.policyName} 已启用`);
        } else {
            message.warning(`${record.policyName} 已禁用`);
        }
    };

    const showModal = () => {
        setEditingPolicy(null);
        form.resetFields();
        setIsModalVisible(true);
    };

    const showEditModal = (record: PolicyData) => {
        setEditingPolicy(record);
        form.setFieldsValue({
            policyName: record.policyName,
            assetGroup: record.assetGroup.map(label => assetGroupOptions.find(option => option.label === label)?.value).filter(Boolean),
            intelligenceSource: record.intelligenceSource,
            action: actionOptions.find(option => option.label === record.action)?.value,
            description: record.description,
        });
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingPolicy(null);
        form.resetFields();
    };

    const handleDelete = (record: PolicyData) => {
        Modal.confirm({
            title: '确认删除',
            icon: <ExclamationCircleOutlined />,
            content: `确定要删除策略"${record.policyName}"吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk() {
                const newData = policyData.filter(item => item.key !== record.key);
                setPolicyData(newData);
                message.success('删除成功');
            },
        });
    };

    const handleAdd = (values: any) => {
        const assetGroupLabels = (values.assetGroup || []).map((value: string) =>
            assetGroupOptions.find(option => option.value === value)?.label || ''
        ).filter(Boolean);
        const actionLabel = actionOptions.find(option => option.value === values.action)?.label || '';

        if (editingPolicy) {
            const newData = policyData.map(item => {
                if (item.key === editingPolicy.key) {
                    return {
                        ...item,
                        policyName: values.policyName,
                        assetGroup: assetGroupLabels,
                        intelligenceSource: values.intelligenceSource,
                        action: actionLabel,
                        description: values.description || '',
                    };
                }
                return item;
            });
            setPolicyData(newData);
            message.success('策略更新成功！');
        } else {
            const newPolicy: Omit<PolicyData, 'key' | 'status'> & { key?: string; status?: boolean } = {
                policyName: values.policyName,
                assetGroup: assetGroupLabels,
                intelligenceSource: values.intelligenceSource,
                action: actionLabel,
                description: values.description || '',
            };
            newPolicy.key = (policyData.length + 1).toString();
            newPolicy.status = false;
            setPolicyData([...policyData, newPolicy as PolicyData]);
            message.success('策略添加成功！');
        }
        setIsModalVisible(false);
        setEditingPolicy(null);
        form.resetFields();
    };

    const assetGroupOptions = [
        { label: '所有资产', value: 'all' },
        { label: '测试服务器组', value: 'test' },
        { label: '开发服务器组', value: 'dev' },
        { label: '生产服务器组', value: 'prod' },
    ];

    const actionOptions = [
        { label: '阻断', value: 'block' },
        { label: '监控', value: 'monitor' },
    ];

    const policyColumns = [
        { title: '策略名称', dataIndex: 'policyName', key: 'policyName' },
        {
            title: '资产分组',
            dataIndex: 'assetGroup',
            key: 'assetGroup',
            render: (groups: string[]) => (Array.isArray(groups) ? groups.join(', ') : ''),
        },
        {
            title: '情报源设置',
            dataIndex: 'intelligenceSource',
            key: 'intelligenceSource',
            render: (sources: string[]) => {
                if (!Array.isArray(sources)) return '';
                return sources.map(sourceValue => {
                    const option = intelSourceOptions.find(opt => opt.value === sourceValue);
                    return option ? option.label : sourceValue;
                }).join(', ');
            }
        },
        { title: '处理动作', dataIndex: 'action', key: 'action' },
        { title: '备注', dataIndex: 'description', key: 'description' },
        { title: '状态', dataIndex: 'status', key: 'status', render: (status: boolean, record: PolicyData) => (<Switch checked={status} onChange={(checked) => handleStatusChange(checked, record)} />) },
        { title: '操作', key: 'action', width: 150, render: (_: any, record: PolicyData) => (<Space><Button type="link" onClick={() => showEditModal(record)}>编辑</Button><Button type="link" danger onClick={() => handleDelete(record)}>删除</Button></Space>) },
    ];

    const customUrlColumns = [
        { title: 'URL', dataIndex: 'url', key: 'url' },
        { title: '描述', dataIndex: 'description', key: 'description' },
        { title: '操作', key: 'action', width: 150, render: () => (<Space><Button type="link">编辑</Button><Button type="link" danger>删除</Button></Space>) },
    ];

    const customIpColumns = [
        { title: 'IP', dataIndex: 'ip', key: 'ip' },
        { title: '描述', dataIndex: 'description', key: 'description' },
        { title: '操作', key: 'action', width: 150, render: () => (<Space><Button type="link">编辑</Button><Button type="link" danger>删除</Button></Space>) },
    ];

    const handleBatchDelete = () => {
        Modal.confirm({
            title: '确认删除',
            icon: <ExclamationCircleOutlined />,
            content: `确定要删除选中的 ${selectedRowKeys.length} 条策略吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk() {
                const newData = policyData.filter(item => !selectedRowKeys.includes(item.key));
                setPolicyData(newData);
                setSelectedRowKeys([]);
                message.success('批量删除成功');
            },
        });
    };

    const contentList: Record<string, React.ReactNode> = {
        policy: (
            <div>
                <Row justify="space-between" style={{ marginBottom: 16 }}>
                    <Col>
                        <Space>
                            <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>
                                添加策略
                            </Button>
                            {selectedRowKeys.length > 0 && (
                                <Button danger icon={<DeleteOutlined />} onClick={handleBatchDelete}>
                                    批量删除
                                </Button>
                            )}
                        </Space>
                    </Col>
                    <Col>
                        <Button icon={<ReloadOutlined />} onClick={() => message.success('刷新成功')}>
                            刷新
                        </Button>
                    </Col>
                </Row>
                <Table
                    rowSelection={{
                        selectedRowKeys,
                        onChange: (newSelectedRowKeys: React.Key[]) => {
                            setSelectedRowKeys(newSelectedRowKeys);
                        },
                        columnWidth: 50
                    }}
                    columns={policyColumns}
                    dataSource={policyData}
                    pagination={{ total: policyData.length, pageSize: 10, showSizeChanger: true, showQuickJumper: true, showTotal: (total) => `共 ${total} 条` }}
                />
            </div>
        ),
        customUrl: (
            <div>
                <Row justify="end" style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />}>添加URL</Button>
                </Row>
                <Table columns={customUrlColumns} dataSource={customUrlData} />
            </div>
        ),
        customIp: (
            <div>
                <Row justify="end" style={{ marginBottom: 16 }}>
                    <Button type="primary" icon={<PlusOutlined />}>添加IP</Button>
                </Row>
                <Table columns={customIpColumns} dataSource={customIpData} />
            </div>
        ),
    };

    return (
        <Card
            tabList={tabList}
            activeTabKey={activeTabKey}
            onTabChange={(key) => setActiveTabKey(key)}
            tabProps={{ size: 'large' }}
        >
            {contentList[activeTabKey]}

            <Modal
                title={editingPolicy ? "编辑策略" : "添加策略"}
                open={isModalVisible}
                onOk={() => form.submit()}
                onCancel={handleCancel}
                okText="确定"
                cancelText="取消"
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleAdd}
                >
                    <Form.Item name="policyName" rules={[{ required: true, message: '请输入策略名称' }]}>
                        <LabelInput label="策略名称" required placeholder="请输入策略名称" />
                    </Form.Item>
                    <Form.Item name="assetGroup">
                        <LabelSelect label="资产分组" mode="multiple" placeholder="请选择资产分组" options={assetGroupOptions} />
                    </Form.Item>
                    <Form.Item name="intelligenceSource">
                        <LabelSelect
                            label="情报源设置"
                            mode="multiple"
                            placeholder="请选择情报源"
                            options={intelSourceOptions}
                        />
                    </Form.Item>
                    <Form.Item name="action" rules={[{ required: true, message: '请选择处理动作' }]}>
                        <LabelSelect
                            label="处理动作"
                            required
                            placeholder="请选择处理动作"
                            options={actionOptions}
                            tooltip="如果策略存在冲突（相同资产，相同情报源，使用不同处理动作），优先实行阻断。"
                        />
                    </Form.Item>
                    <Form.Item name="description">
                        <LabelTextArea label="备注" placeholder="请输入备注信息" autoSize={{ minRows: 2, maxRows: 6 }} />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default ExternalPolicy;
