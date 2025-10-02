import React, { useState, useCallback } from 'react';
import {
    Card, Button, Space, Popconfirm, message, Typography, Table, Modal, Form, Tag
} from 'antd';
import type { TableColumnsType } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { LeftOutlined, PlusOutlined, MenuOutlined } from '@ant-design/icons';
import LabelSelect from '@/components/LabelSelect';
import { DndContext } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const { Title } = Typography;

// --- Interfaces and Constants ---
interface Rule {
    id: string;
    type?: string;
    value?: any;
    action?: 'forensics' | 'ignore';
}

// Draggable Row
interface DraggableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
    'data-row-key': string;
}

const DraggableRow = (props: DraggableRowProps) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: props['data-row-key'],
    });

    const style: React.CSSProperties = {
        ...props.style,
        transform: CSS.Transform.toString(transform && { ...transform, scaleY: 1 }),
        transition,
        ...(isDragging ? { position: 'relative', zIndex: 9999, background: '#f5f5f5' } : {}),
    };

    return <tr {...props} ref={setNodeRef} style={style} {...attributes} {...listeners} />;
};


const RULE_TYPE_OPTIONS = [
    { label: '威胁等级', value: 'threatLevel' },
    { label: 'IP归属地', value: 'geolocation' },
    { label: '目标类型', value: 'targetType' },
    { label: '黑白名单', value: 'blackWhiteList' },
    { label: '防护资产', value: 'assetGroup' },
    { label: '情报源', value: 'intelSource' },
];

const THREAT_LEVEL_OPTIONS = [
    { label: '高危', value: 'high' },
    { label: '中危', value: 'medium' },
    { label: '低危', value: 'low' },
];

const GEOLOCATION_OPTIONS = [
    { label: '境外', value: 'foreign' },
    { label: '境内', value: 'domestic' },
];

const ACTION_OPTIONS = [
    { label: '执行取证', value: 'forensics' },
    { label: '不执行取证', value: 'ignore' },
];

const TARGET_TYPES = ['僵尸网络类', '挖矿软件类', '恶意代码下载', '社工钓鱼类', '后门软件'];

const BLACKWHITE_LIST_OPTIONS = [
    { label: 'IP黑名单', value: 'ipBlacklist' },
    { label: 'IP白名单', value: 'ipWhitelist' },
    { label: 'URL黑名单', value: 'urlBlacklist' },
    { label: 'URL白名单', value: 'urlWhitelist' },
];

const ASSET_GROUP_OPTIONS = [
    { label: '全局', value: 'global' },
    { label: '核心业务资产组', value: '1' },
    { label: '测试环境资产组', value: '2' },
];

const INTEL_SOURCE_OPTIONS = [
    { label: '奇安信威胁情报', value: 'qianxin' },
    { label: '腾讯威胁情报', value: 'tencent' },
    { label: '360威胁情报', value: '360' },
    { label: '阿里云威胁情报', value: 'aliyun' },
    { label: '华为威胁情报', value: 'huawei' },
    { label: '绿盟威胁情报', value: 'nsfocus' },
    { label: '长亭威胁情报', value: 'chaitin' },
    { label: '知道创宇威胁情报', value: 'knownsec' },
];

// --- Helper function to render rule summary ---
const renderRuleSummary = (rule: Rule) => {
    if (!rule.type) return '无效规则';

    const typeMap: Record<string, string> = {
        threatLevel: '威胁等级',
        geolocation: 'IP归属地',
        targetType: '目标类型',
        blackWhiteList: '黑白名单',
        assetGroup: '防护资产',
        intelSource: '情报源',
    };

    const valueMap: Record<string, Record<string, string>> = {
        threatLevel: { high: '高危', medium: '中危', low: '低危' },
        geolocation: { foreign: '境外', domestic: '境内' },
        blackWhiteList: { ipBlacklist: 'IP黑名单', ipWhitelist: 'IP白名单', urlBlacklist: 'URL黑名单', urlWhitelist: 'URL白名单' },
        assetGroup: { 'global': '全局', '1': '核心业务资产组', '2': '测试环境资产组' },
        intelSource: {
            qianxin: '奇安信威胁情报',
            tencent: '腾讯威胁情报',
            '360': '360威胁情报',
            aliyun: '阿里云威胁情报',
            huawei: '华为威胁情报',
            nsfocus: '绿盟威胁情报',
            chaitin: '长亭威胁情报',
            knownsec: '知道创宇威胁情报'
        },
    };

    let valueText = rule.value;
    if (Array.isArray(rule.value)) {
        const specificValueMap = valueMap[rule.type] || {};
        valueText = rule.value.map(v => specificValueMap[v] || v).join(', ');
    } else {
        const specificValueMap = valueMap[rule.type] || {};
        valueText = specificValueMap[rule.value] || rule.value;
    }

    return `${typeMap[rule.type]} 为 [${valueText || '未设置'}]`;
};


const ForensicsRules: React.FC = () => {
    const navigate = useNavigate();
    const { configId } = useParams();
    const [form] = Form.useForm();

    // 根据配置ID获取配置名称
    const getConfigSetName = (configId: string): string => {
        const configMap: Record<string, string> = {
            'default': '默认配置（全规则取证）',
            '1': '高风险威胁监控',
            '2': '忽略可信业务流量',
            '3': '研发环境测试策略',
        };
        return configMap[configId] || '未知配置';
    };

    const configSetName = getConfigSetName(configId || '');

    // 根据配置ID获取初始规则数据
    const getInitialRules = (configId: string): Rule[] => {
        if (configId === 'default') {
            // 默认配置：全规则取证（除了白名单）
            return [
                { id: '1', type: 'threatLevel', value: ['high', 'medium', 'low'], action: 'forensics' },
                { id: '2', type: 'geolocation', value: ['foreign', 'domestic'], action: 'forensics' },
                { id: '3', type: 'targetType', value: TARGET_TYPES, action: 'forensics' },
                { id: '4', type: 'blackWhiteList', value: ['ipBlacklist', 'urlBlacklist'], action: 'forensics' },
                { id: '5', type: 'blackWhiteList', value: ['ipWhitelist', 'urlWhitelist'], action: 'ignore' },
                { id: '6', type: 'assetGroup', value: ['global'], action: 'forensics' },
                { id: '7', type: 'intelSource', value: ['qianxin', 'tencent', '360', 'aliyun', 'huawei', 'nsfocus', 'chaitin', 'knownsec'], action: 'forensics' },
            ];
        } else {
            // 其他配置的示例规则
            return [
                { id: '1', type: 'threatLevel', value: ['high', 'medium'], action: 'forensics' },
                { id: '2', type: 'geolocation', value: 'foreign', action: 'forensics' },
            ];
        }
    };

    const [rules, setRules] = useState<Rule[]>(getInitialRules(configId || ''));
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingRule, setEditingRule] = useState<Rule | null>(null);

    const onDragEnd = useCallback(({ active, over }: DragEndEvent) => {
        if (active.id !== over?.id) {
            setRules((previous) => {
                const activeIndex = previous.findIndex((i) => i.id === active.id);
                const overIndex = previous.findIndex((i) => i.id === over?.id);
                return arrayMove(previous, activeIndex, overIndex);
            });
        }
    }, []);


    // --- Modal and Form Handlers ---
    const showModal = (rule: Rule | null) => {
        setEditingRule(rule);
        if (rule) {
            form.setFieldsValue(rule);
        } else {
            form.resetFields();
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingRule(null);
        form.resetFields();
    };

    const handleOk = (values: any) => {
        // 当规则类型改变时，应清除旧的value值
        const finalValues = { ...values };
        if (editingRule && editingRule.type !== finalValues.type) {
            finalValues.value = undefined;
        }

        if (editingRule) {
            setRules(rules.map(r => r.id === editingRule.id ? { ...r, ...finalValues } : r));
            message.success('规则修改成功');
        } else {
            const newRule = { ...finalValues, id: Date.now().toString() };
            setRules([...rules, newRule]);
            message.success('规则新增成功');
        }
        handleCancel();
    };

    const deleteRule = (id: string) => {
        // 对于默认配置，提供额外提示但仍允许删除
        if (configId === 'default') {
            Modal.confirm({
                title: '删除默认配置规则',
                content: '您正在删除默认配置中的规则，这可能影响整体取证策略。确定要删除吗？',
                onOk: () => {
                    setRules(rules.filter(rule => rule.id !== id));
                    message.success('规则已删除');
                }
            });
        } else {
            setRules(rules.filter(rule => rule.id !== id));
            message.success('规则已删除');
        }
    };

    // --- Dynamic Form Component ---
    const renderValueComponent = () => (
        <Form.Item
            noStyle
            shouldUpdate={(prevValues, currentValues) => prevValues.type !== currentValues.type}
        >
            {({ getFieldValue }) => {
                const ruleType = getFieldValue('type');
                switch (ruleType) {
                    case 'threatLevel':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择威胁等级' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    mode="multiple"
                                    allowClear
                                    placeholder="选择威胁等级"
                                    options={THREAT_LEVEL_OPTIONS}
                                    required
                                />
                            </Form.Item>
                        );
                    case 'geolocation':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择IP归属地' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    placeholder="选择IP归属地"
                                    options={GEOLOCATION_OPTIONS}
                                    required
                                />
                            </Form.Item>
                        );
                    case 'targetType':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择目标类型' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    mode="multiple"
                                    allowClear
                                    placeholder="选择目标类型"
                                    options={TARGET_TYPES.map(t => ({ label: t, value: t }))}
                                    required
                                />
                            </Form.Item>
                        );
                    case 'blackWhiteList':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择黑白名单类型' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    mode="multiple"
                                    allowClear
                                    placeholder="选择黑白名单类型"
                                    options={BLACKWHITE_LIST_OPTIONS}
                                    required
                                />
                            </Form.Item>
                        );
                    case 'assetGroup':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择防护资产' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    mode="multiple"
                                    allowClear
                                    placeholder="选择防护资产"
                                    options={ASSET_GROUP_OPTIONS}
                                    required
                                />
                            </Form.Item>
                        );
                    case 'intelSource':
                        return (
                            <Form.Item name="value" rules={[{ required: true, message: '请选择情报源' }]}>
                                <LabelSelect
                                    label="规则内容"
                                    mode="multiple"
                                    allowClear
                                    placeholder="选择情报源"
                                    options={INTEL_SOURCE_OPTIONS}
                                    required
                                />
                            </Form.Item>
                        );
                    default:
                        return null;
                }
            }}
        </Form.Item>
    );

    // --- Table Columns ---
    const columns: TableColumnsType<Rule> = [
        {
            key: 'sort',
            align: 'center',
            width: 60,
            render: () => <MenuOutlined style={{ cursor: 'grab', color: '#999' }} />,
        },
        {
            title: '优先级',
            key: 'priority',
            width: 80,
            align: 'center',
            render: (_text, _record, index) => <Tag color="blue">{index + 1}</Tag>,
        },
        {
            title: '规则摘要',
            key: 'summary',
            render: (_, record) => renderRuleSummary(record),
        },
        {
            title: '执行动作',
            dataIndex: 'action',
            key: 'action',
            width: 120,
            render: (action) => action === 'forensics' ? '执行取证' : '不执行取证',
        },
        {
            title: '操作',
            key: 'operation',
            width: 150,
            render: (_, record) => (
                <Space>
                    <Button type="link" onClick={() => showModal(record)}>编辑</Button>
                    <Popconfirm title="确定删除此规则吗?" onConfirm={() => deleteRule(record.id)} okText="确定" cancelText="取消">
                        <Button type="link" danger>删除</Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <Card
            title={
                <Space
                    split={
                        <span style={{ margin: '0 8px', color: 'rgba(0, 0, 0, 0.45)' }}>|</span>
                    }
                    align="center"
                >
                    <Button
                        type="link"
                        icon={<LeftOutlined />}
                        onClick={() => navigate('/v01-config', { state: { defaultTab: 'forensics' } })}
                        style={{ padding: '4px 0' }}
                    >
                        返回
                    </Button>
                    <Title level={5} style={{ margin: 0 }}>
                        {configSetName}
                    </Title>
                </Space>
            }
        >
            <div style={{ marginBottom: 16, textAlign: 'right' }}>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal(null)}>新增规则</Button>
            </div>
            <DndContext onDragEnd={onDragEnd}>
                <SortableContext
                    items={rules.map((i) => i.id)}
                    strategy={verticalListSortingStrategy}
                >
                    <Table
                        components={{
                            body: {
                                row: DraggableRow,
                            },
                        }}
                        rowKey="id"
                        columns={columns}
                        dataSource={rules}
                        pagination={{
                            total: rules.length,
                            pageSize: 10,
                            showSizeChanger: true,
                            showQuickJumper: true,
                            showTotal: (total) => `共 ${total} 条记录`,
                        }}
                    />
                </SortableContext>
            </DndContext>
            <Modal
                title={editingRule ? '编辑规则' : '新增规则'}
                open={isModalVisible}
                onCancel={handleCancel}
                footer={null}
                destroyOnClose
                forceRender
            >
                <Form
                    form={form}
                    layout="vertical"
                    name="ruleForm"
                    initialValues={{ action: 'forensics' }}
                    onFinish={handleOk}
                >
                    <Form.Item name="type" rules={[{ required: true, message: '请选择规则类型' }]}>
                        <LabelSelect
                            label="规则类型"
                            placeholder="请选择规则类型"
                            options={RULE_TYPE_OPTIONS}
                            required
                        />
                    </Form.Item>
                    {renderValueComponent()}
                    <Form.Item name="action" rules={[{ required: true, message: '请选择执行动作' }]}>
                        <LabelSelect
                            label="执行动作"
                            placeholder="请选择执行动作"
                            options={ACTION_OPTIONS}
                            required
                        />
                    </Form.Item>

                    <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                        <Space>
                            <Button onClick={handleCancel}>取消</Button>
                            <Button type="primary" htmlType="submit">
                                确定
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default ForensicsRules;