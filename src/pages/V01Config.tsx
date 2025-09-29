import React, { useState } from 'react';
import { Card, Form, Button, Space, Switch, Table, Popconfirm, message, Modal, Input, Radio, Tooltip } from 'antd';
import LabelInput from '@/components/LabelInput';
import { SaveOutlined, UndoOutlined, ApiOutlined, PlusOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import type { TableColumnsType } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import dayjs from 'dayjs';

interface ConfigSet {
    id: string;
    name: string;
    enabled: boolean;
    ruleCount: number;
    createTime: string;
}

const V01Config: React.FC = () => {
    const [channelForm] = Form.useForm();
    const [setForm] = Form.useForm();
    const location = useLocation();
    const [activeTabKey, setActiveTabKey] = useState<string>(location.state?.defaultTab || 'channel');
    const navigate = useNavigate();

    // --- 通道配置相关状态和处理函数 ---
    const handleChannelSave = (values: any) => {
        console.log('Channel Form values:', values);
        message.success('通道配置已保存');
    };

    const handleChannelReset = () => {
        channelForm.resetFields();
    };

    const handleChannelTest = () => {
        channelForm.validateFields().then(values => {
            console.log('Testing with values:', values);
            const key = 'testChannel';
            message.loading({ content: '正在测试KV联动通道...', key });

            setTimeout(() => {
                const isSuccess = Math.random() > 0.3; // 70% chance of success
                if (isSuccess) {
                    message.success({ content: 'KV联动通道测试成功！', key });
                } else {
                    message.error({ content: 'KV联动通道测试失败，请检查配置。', key });
                }
            }, 2000);
        }).catch(info => {
            console.log('Validate Failed:', info);
            message.error('请先填写完整的通道配置！');
        });
    };

    // --- 取证配置相关状态和处理函数 ---
    const [configSets, setConfigSets] = useState<ConfigSet[]>([
        {
            id: 'default',
            name: '默认配置（全规则取证）',
            enabled: true,
            ruleCount: 7,
            createTime: '2024-01-01 00:00:00'
        },
        {
            id: '1',
            name: '高风险威胁监控',
            enabled: false,
            ruleCount: 2,
            createTime: '2024-01-01 10:00:00'
        },
        {
            id: '2',
            name: '忽略可信业务流量',
            enabled: false,
            ruleCount: 1,
            createTime: '2024-01-02 11:30:00'
        },
        {
            id: '3',
            name: '研发环境测试策略',
            enabled: false,
            ruleCount: 5,
            createTime: '2024-01-03 14:00:00'
        },
    ]);
    const [isSetModalVisible, setIsSetModalVisible] = useState(false);
    const [editingSet, setEditingSet] = useState<ConfigSet | null>(null);

    const handleToggleEnable = (id: string, enabled: boolean) => {
        if (enabled) {
            // If a switch is being turned ON, turn all others OFF to enforce single-enable.
            setConfigSets(configSets.map(cs =>
                cs.id === id ? { ...cs, enabled: true } : { ...cs, enabled: false }
            ));
            message.success('配置已启用');
        } else {
            // If a switch is being turned OFF, just turn it off.
            setConfigSets(configSets.map(cs =>
                cs.id === id ? { ...cs, enabled: false } : cs
            ));
            message.info('配置已禁用');
        }
    };

    const handleDeleteSet = (id: string) => {
        if (id === 'default') {
            message.error('默认配置不可删除');
            return;
        }
        setConfigSets(configSets.filter(cs => cs.id !== id));
        message.success('配置组已删除');
    };

    const showSetModal = (configSet: ConfigSet | null) => {
        setEditingSet(configSet);
        if (configSet) {
            setForm.setFieldsValue({ name: configSet.name });
        } else {
            setForm.resetFields();
        }
        setIsSetModalVisible(true);
    };

    const handleSetModalCancel = () => {
        setIsSetModalVisible(false);
        setEditingSet(null);
        setForm.resetFields();
    };

    const handleSetModalOk = (values: any) => {
        if (editingSet) {
            setConfigSets(configSets.map(cs => cs.id === editingSet.id ? { ...cs, ...values } : cs));
            message.success('配置修改成功');
        } else {
            const newSet: ConfigSet = {
                id: Date.now().toString(),
                name: values.name,
                enabled: false, // 默认关闭
                ruleCount: 0,
                createTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
            };
            setConfigSets([...configSets, newSet]);
            message.success('配置新增成功');
        }
        handleSetModalCancel();
    };

    // --- 渲染函数 ---

    const tabList = [
        {
            key: 'channel',
            tab: '通道配置',
        },
        {
            key: 'forensics',
            tab: '取证配置',
        },
    ];

    const configSetColumns: TableColumnsType<ConfigSet> = [
        {
            title: '配置名称',
            dataIndex: 'name',
            key: 'name',
            render: (name, record) => (
                <span style={{ fontWeight: record.id === 'default' ? 'bold' : 'normal' }}>
                    {name}
                </span>
            )
        },
        {
            title: '规则数量',
            dataIndex: 'ruleCount',
            key: 'ruleCount',
            width: 100
        },
        {
            title: '启用状态',
            dataIndex: 'enabled',
            key: 'enabled',
            width: 100,
            render: (enabled: boolean, record: ConfigSet) => <Switch checked={enabled} onChange={(checked) => handleToggleEnable(record.id, checked)} />
        },
        {
            title: '创建时间',
            dataIndex: 'createTime',
            key: 'createTime',
            width: 180
        },
        {
            title: '操作',
            key: 'operation',
            width: 240,
            render: (_, record) => (
                <Space>
                    <Button type="link" onClick={() => navigate(`/v01-config/rules/${record.id}`)}>管理规则</Button>
                    <Button type="link" onClick={() => showSetModal(record)}>编辑</Button>
                    {record.id !== 'default' && (
                        <Popconfirm title="确定删除此配置组吗?" onConfirm={() => handleDeleteSet(record.id)} okText="确定" cancelText="取消">
                            <Button type="link" danger>删除</Button>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    const contentList: Record<string, React.ReactNode> = {
        channel: (
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '24px' }}>
                <Form
                    form={channelForm}
                    layout="vertical"
                    onFinish={handleChannelSave}
                    style={{ width: '40%', minWidth: '400px' }}
                >
                    <Form.Item name="v01Address" rules={[{ required: true, message: '请输入V01访问地址' }]}>
                        <LabelInput label="V01访问地址" placeholder="请输入V01访问地址" required />
                    </Form.Item>
                    <Form.Item name="appKey" rules={[{ required: true, message: '请输入APPKEY' }]}>
                        <LabelInput label="APPKEY" placeholder="请输入APPKEY" required />
                    </Form.Item>
                    <Form.Item name="appSecret" rules={[{ required: true, message: '请输入APPSECRET' }]}>
                        <LabelInput label="APPSECRET" placeholder="请输入APPSECRET" required />
                    </Form.Item>
                    <Form.Item
                        name="forensicsMode"
                        initialValue="exact"
                        rules={[{ required: true, message: '请选择取证模式' }]}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ color: '#ff4d4f', fontFamily: 'SimSun, sans-serif' }}>*</span>
                            <span>取证模式:</span>
                            <Tooltip title="精准模式按照五元组进行匹配，模糊匹配按照目的IP和端口进行匹配。">
                                <QuestionCircleOutlined style={{ color: '#8c8c8c', cursor: 'pointer' }} />
                            </Tooltip>
                            <Radio.Group style={{ marginLeft: '12px' }}>
                                <Radio value="exact">精准匹配</Radio>
                                <Radio value="fuzzy" style={{ marginLeft: '12px' }}>模糊匹配</Radio>
                            </Radio.Group>
                        </div>
                    </Form.Item>
                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>保存</Button>
                            <Button onClick={handleChannelReset} icon={<UndoOutlined />}>重置</Button>
                            <Button onClick={handleChannelTest} icon={<ApiOutlined />}>测试KV联动通道</Button>
                        </Space>
                    </Form.Item>
                </Form>
            </div>
        ),
        forensics: (
            <div>
                <div style={{ marginBottom: 16, textAlign: 'right' }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => showSetModal(null)}>新增配置</Button>
                </div>
                <Table
                    columns={configSetColumns}
                    dataSource={configSets}
                    rowKey="id"
                    pagination={{
                        total: configSets.length,
                        pageSize: 10,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `共 ${total} 条记录`,
                    }}
                />
                <Modal
                    title={editingSet ? '编辑配置' : '新增配置'}
                    open={isSetModalVisible}
                    onCancel={handleSetModalCancel}
                    footer={null}
                    destroyOnClose
                >
                    <Form
                        form={setForm}
                        onFinish={handleSetModalOk}
                        layout="vertical"
                        name="setForm"
                    >
                        <Form.Item
                            name="name"
                            rules={[{ required: true, message: '请输入配置名称' }]}
                        >
                            <LabelInput
                                label="配置名称"
                                placeholder="请输入配置名称"
                                required
                            />
                        </Form.Item>

                        <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                            <Space>
                                <Button onClick={handleSetModalCancel}>取消</Button>
                                <Button type="primary" htmlType="submit">
                                    确定
                                </Button>
                            </Space>
                        </Form.Item>
                    </Form>
                </Modal>
            </div>
        ),
    };

    const onTabChange = (key: string) => {
        setActiveTabKey(key);
    };

    return (
        <div>
            <Card
                style={{ width: '100%' }}
                tabList={tabList}
                activeTabKey={activeTabKey}
                onTabChange={onTabChange}
            >
                {contentList[activeTabKey]}
            </Card>
        </div>
    );
};

export default V01Config;
