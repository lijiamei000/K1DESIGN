import React, { useState, useCallback } from 'react';
import { Card, Table, Typography, Button, Tag, Drawer, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { ReactFlow, Node, Edge, Controls, Background, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { PlusOutlined, MinusOutlined } from '@ant-design/icons';

interface AttackClueRecord {
    key: string;
    lastAttackTime: string;
    clueName: string;
    tags: string[];
    attackIp: string;
    targetIp: string;
    attackCount: number;
}

interface AttackEventRecord {
    key: string;
    lastAttackTime: string;
    eventName: string;
    tags: string[];
    attackIp: string;
    targetIp: string;
    attackCount: number;
}

interface DetailRecord {
    key: string;
    attackIp: string;
    targetIp: string;
    targetIpCount: number;
    lastAttackTime: string;
}

interface AttackedIpDetailRecord {
    key: string;
    targetIp: string;
    assetType: string;
    judgmentBasis: string;
}

const tabList = [
    { key: 'clues', tab: '攻击线索' },
    { key: 'events', tab: '攻击事件' },
];

// 自定义可展开节点组件
const ExpandableNode = ({ data }: { data: any }) => {
    const isExpanded = data.isExpanded;
    const hasChildren = data.children && data.children.length > 0;

    return (
        <div
            style={{
                padding: '12px 16px',
                borderRadius: '6px',
                border: '1px solid #d9d9d9',
                background: data.level === 0 ? '#1677ff' : data.level === 1 ? '#fff' : '#f5f5f5',
                color: data.level === 0 ? '#fff' : '#000',
                minWidth: '120px',
                position: 'relative',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
        >
            <Handle
                type="target"
                position={Position.Left}
                style={{ opacity: 0, pointerEvents: 'none' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <Typography.Text
                    strong={data.level === 0}
                    style={{ color: data.level === 0 ? '#fff' : '#000', fontSize: data.level === 0 ? '14px' : '13px' }}
                >
                    {data.label}
                </Typography.Text>
                {hasChildren && (
                    <Button
                        type="text"
                        size="small"
                        icon={isExpanded ? <MinusOutlined /> : <PlusOutlined />}
                        onClick={data.onToggle}
                        style={{
                            padding: '0 4px',
                            height: '20px',
                            minWidth: '20px',
                            color: '#bfbfbf',
                        }}
                    />
                )}
            </div>
            <Handle
                type="source"
                position={Position.Right}
                style={{ opacity: 0, pointerEvents: 'none' }}
            />
        </div>
    );
};

const nodeTypes = {
    expandable: ExpandableNode,
};

const AttackClues: React.FC = () => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [selectedClue, setSelectedClue] = useState<AttackClueRecord | null>(null);
    const [activeTabKey, setActiveTabKey] = useState<string>('clues');
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['clues-parent', 'events-parent']));

    // 模拟数据
    const mockData: AttackClueRecord[] = Array.from({ length: 10 }, (_, index) => {
        const clueOptions = [
            { name: 'SQL注入', tags: ['SQL注入', 'Web攻击', '高危'] },
            { name: '跨站脚本攻击', tags: ['XSS', 'Web攻击', '中危'] },
            { name: '命令注入', tags: ['命令注入', 'RCE', '严重'] },
            { name: '反序列化漏洞', tags: ['反序列化', '漏洞利用', '高危'] },
            { name: '应用程序暴力破解攻击', tags: ['暴力破解', '认证攻击', '中危'] },
            { name: '未授权访问', tags: ['未授权', '权限绕过', '高危'] },
            { name: '组件漏洞攻击', tags: ['组件漏洞', 'Web攻击', '高危'] },
            { name: '文件包含', tags: ['文件包含', 'Web攻击', '中危'] },
            { name: '会话劫持', tags: ['会话劫持', '认证攻击', '高危'] },
            { name: 'DNS恶意请求攻击', tags: ['DNS攻击', '网络攻击', '中危'] },
        ];

        const clue = clueOptions[index % clueOptions.length];

        return {
            key: String(index + 1),
            lastAttackTime: dayjs().subtract(index * 2, 'hour').format('YYYY-MM-DD HH:mm:ss'),
            clueName: clue.name,
            tags: clue.tags,
            attackIp: `192.168.10.${100 + index}`,
            targetIp: `10.0.1.${200 + index}`,
            attackCount: Math.floor(Math.random() * 500) + 1,
        };
    });

    // 攻击事件模拟数据
    const mockEventData: AttackEventRecord[] = Array.from({ length: 10 }, (_, index) => {
        const eventOptions = [
            { name: 'HW2026', tags: ['APT攻击', '重保', '严重'] },
            { name: '银狐', tags: ['木马', '恶意软件', '高危'] },
            { name: '数据库入侵事件', tags: ['数据泄露', 'SQL注入', '高危'] },
            { name: 'WebShell植入事件', tags: ['后门', 'Web攻击', '严重'] },
            { name: '勒索软件攻击', tags: ['勒索', '恶意软件', '严重'] },
            { name: '僵尸网络感染', tags: ['僵尸网络', 'C2通信', '高危'] },
            { name: '钓鱼攻击事件', tags: ['钓鱼', '社会工程', '中危'] },
            { name: '横向移动攻击', tags: ['横向移动', 'APT', '高危'] },
            { name: '权限提升攻击', tags: ['提权', '漏洞利用', '高危'] },
            { name: '数据外泄事件', tags: ['数据外泄', '异常流量', '严重'] },
        ];

        const event = eventOptions[index % eventOptions.length];

        return {
            key: String(index + 1),
            lastAttackTime: dayjs().subtract(index * 2, 'hour').format('YYYY-MM-DD HH:mm:ss'),
            eventName: event.name,
            tags: event.tags,
            attackIp: `192.168.10.${100 + index}`,
            targetIp: `10.0.1.${200 + index}`,
            attackCount: Math.floor(Math.random() * 500) + 1,
        };
    });

    // 抽屉详情数据
    const mockDetailData: DetailRecord[] = Array.from({ length: 5 }, (_, index) => ({
        key: String(index + 1),
        attackIp: `192.168.10.${100 + index}`,
        targetIp: `10.0.1.${200 + index}`,
        targetIpCount: Math.floor(Math.random() * 5) + 1,
        lastAttackTime: dayjs().subtract(index * 3, 'hour').format('YYYY-MM-DD HH:mm:ss'),
    }));

    // 被攻击IP详情数据
    const mockAttackedIpData: AttackedIpDetailRecord[] = Array.from({ length: 3 }, (_, index) => ({
        key: String(index + 1),
        targetIp: `10.0.1.${200 + index}`,
        assetType: ['Web应用', '数据库服务器', '核心业务服务器'][index % 3],
        judgmentBasis: [
            '情报命中',
            '情报命中，规则命中',
            '情报命中，结果判定'
        ][index % 3],
    }));

    const handleDetailClick = (record: AttackClueRecord | AttackEventRecord) => {
        setSelectedClue(record as AttackClueRecord);
        setDrawerOpen(true);
    };

    // 切换节点展开/折叠状态
    const toggleNode = useCallback((nodeId: string) => {
        setExpandedNodes(prev => {
            const newSet = new Set(prev);
            if (newSet.has(nodeId)) {
                newSet.delete(nodeId);
            } else {
                newSet.add(nodeId);
            }
            return newSet;
        });
    }, []);

    // 生成 ReactFlow 节点和边
    const getFlowData = useCallback(() => {
        const nodes: Node[] = [];
        const edges: Edge[] = [];

        // 第二层：攻击线索和攻击事件
        const cluesData = [
            { name: 'SQL注入', count: 15 },
            { name: '跨站脚本攻击', count: 8 },
            { name: '命令注入', count: 23 },
        ];

        const eventsData = [
            { name: 'HW2026', count: 5 },
            { name: '银狐', count: 3 },
        ];

        const nodeSpacing = 70;

        // 计算攻击线索子节点的Y坐标和中点
        const cluesStartY = 20;
        const cluesChildrenYs = cluesData.map((_, index) => cluesStartY + index * nodeSpacing);
        const cluesParentY = (cluesChildrenYs[0] + cluesChildrenYs[cluesChildrenYs.length - 1]) / 2;

        // 计算攻击事件子节点的Y坐标和中点
        const eventsStartY = 260;
        const eventsChildrenYs = eventsData.map((_, index) => eventsStartY + index * nodeSpacing);
        const eventsParentY = (eventsChildrenYs[0] + eventsChildrenYs[eventsChildrenYs.length - 1]) / 2;

        // 计算攻击IP的Y坐标（攻击线索和攻击事件的中点）
        const attackIpY = (cluesParentY + eventsParentY) / 2;

        // 第一层：攻击IP节点
        const attackIp = '192.168.10.100';
        nodes.push({
            id: 'attack-ip',
            type: 'expandable',
            position: { x: 50, y: attackIpY },
            data: {
                label: attackIp,
                level: 0,
                isExpanded: false,
                children: [],
            },
        });

        // 攻击线索节点（父节点居中于子节点）
        nodes.push({
            id: 'clues-parent',
            type: 'expandable',
            position: { x: 300, y: cluesParentY },
            data: {
                label: `攻击线索 (${cluesData.length})`,
                level: 1,
                isExpanded: expandedNodes.has('clues-parent'),
                children: cluesData,
                onToggle: () => toggleNode('clues-parent'),
            },
        });

        edges.push({
            id: 'e-attack-clues',
            source: 'attack-ip',
            target: 'clues-parent',
            animated: true,
        });

        // 如果攻击线索展开，显示子节点
        if (expandedNodes.has('clues-parent')) {
            cluesData.forEach((clue, index) => {
                nodes.push({
                    id: `clue-${index}`,
                    type: 'expandable',
                    position: { x: 600, y: cluesChildrenYs[index] },
                    data: {
                        label: `${clue.name} (${clue.count})`,
                        level: 2,
                        isExpanded: false,
                        children: [],
                    },
                });

                edges.push({
                    id: `e-clues-${index}`,
                    source: 'clues-parent',
                    target: `clue-${index}`,
                    animated: true,
                });
            });
        }

        // 攻击事件节点（父节点居中于子节点）
        nodes.push({
            id: 'events-parent',
            type: 'expandable',
            position: { x: 300, y: eventsParentY },
            data: {
                label: `攻击事件 (${eventsData.length})`,
                level: 1,
                isExpanded: expandedNodes.has('events-parent'),
                children: eventsData,
                onToggle: () => toggleNode('events-parent'),
            },
        });

        edges.push({
            id: 'e-attack-events',
            source: 'attack-ip',
            target: 'events-parent',
            animated: true,
        });

        // 如果攻击事件展开，显示子节点
        if (expandedNodes.has('events-parent')) {
            eventsData.forEach((event, index) => {
                nodes.push({
                    id: `event-${index}`,
                    type: 'expandable',
                    position: { x: 600, y: eventsChildrenYs[index] },
                    data: {
                        label: `${event.name} (${event.count})`,
                        level: 2,
                        isExpanded: false,
                        children: [],
                    },
                });

                edges.push({
                    id: `e-events-${index}`,
                    source: 'events-parent',
                    target: `event-${index}`,
                    animated: true,
                });
            });
        }

        return { nodes, edges };
    }, [expandedNodes, toggleNode]);

    const columns: ColumnsType<AttackClueRecord> = [
        {
            title: '最近攻击时间',
            dataIndex: 'lastAttackTime',
            key: 'lastAttackTime',
            width: 180,
        },
        {
            title: '攻击线索',
            dataIndex: 'clueName',
            key: 'clueName',
            ellipsis: true,
            render: (text, record) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <Typography.Text>{text}</Typography.Text>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {record.tags.map((tag, index) => (
                            <Tag key={index} color="geekblue" bordered={false}>
                                {tag}
                            </Tag>
                        ))}
                    </div>
                </div>
            ),
        },
        {
            title: '攻击IP',
            dataIndex: 'attackIp',
            key: 'attackIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 20) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '被攻击IP',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 5) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '攻击次数',
            dataIndex: 'attackCount',
            key: 'attackCount',
            width: 120,
            sorter: (a, b) => a.attackCount - b.attackCount,
            render: (count) => (
                <Typography.Text>
                    {count.toLocaleString()}
                </Typography.Text>
            ),
        },
        {
            title: '操作',
            key: 'operation',
            fixed: 'right',
            width: 100,
            render: (_, record) => (
                <Button type="link" size="small" onClick={() => handleDetailClick(record)}>
                    详情
                </Button>
            ),
        },
    ];

    const eventColumns: ColumnsType<AttackEventRecord> = [
        {
            title: '最近攻击时间',
            dataIndex: 'lastAttackTime',
            key: 'lastAttackTime',
            width: 180,
        },
        {
            title: '攻击事件',
            dataIndex: 'eventName',
            key: 'eventName',
            ellipsis: true,
            render: (text, record) => (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <Typography.Text>{text}</Typography.Text>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {record.tags.map((tag, index) => (
                            <Tag key={index} color="geekblue" bordered={false}>
                                {tag}
                            </Tag>
                        ))}
                    </div>
                </div>
            ),
        },
        {
            title: '攻击IP',
            dataIndex: 'attackIp',
            key: 'attackIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 20) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '被攻击IP',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 5) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '攻击次数',
            dataIndex: 'attackCount',
            key: 'attackCount',
            width: 120,
            sorter: (a, b) => a.attackCount - b.attackCount,
            render: (count) => (
                <Typography.Text>
                    {count.toLocaleString()}
                </Typography.Text>
            ),
        },
        {
            title: '操作',
            key: 'operation',
            fixed: 'right',
            width: 100,
            render: (_, record) => (
                <Button type="link" size="small" onClick={() => handleDetailClick(record)}>
                    详情
                </Button>
            ),
        },
    ];

    // 抽屉内表格列定义
    const detailColumns: ColumnsType<DetailRecord> = [
        {
            title: '攻击IP',
            dataIndex: 'attackIp',
            key: 'attackIp',
        },
        {
            title: '被攻击IP',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (ip, record) => (
                <Typography.Text>
                    {ip}(共{record.targetIpCount}个)
                </Typography.Text>
            ),
        },
        {
            title: '最近攻击时间',
            dataIndex: 'lastAttackTime',
            key: 'lastAttackTime',
        },
        {
            title: '操作',
            key: 'operation',
            width: 100,
            render: () => (
                <Button type="link" size="small">
                    加黑
                </Button>
            ),
        },
    ];

    // 被攻击IP表格列定义
    const attackedIpColumns: ColumnsType<AttackedIpDetailRecord> = [
        {
            title: '被攻击IP',
            dataIndex: 'targetIp',
            key: 'targetIp',
            width: 150,
        },
        {
            title: '防护资产类型',
            dataIndex: 'assetType',
            key: 'assetType',
            width: 150,
        },
        {
            title: '判断依据',
            dataIndex: 'judgmentBasis',
            key: 'judgmentBasis',
            ellipsis: true,
        },
    ];

    // 展开行内容
    const expandedRowRender = () => {
        const { nodes, edges } = getFlowData();

        return (
            <Tabs
                defaultActiveKey="1"
                items={[
                    {
                        key: '1',
                        label: '关联分析',
                        children: (
                            <div style={{ height: '400px', width: '100%', position: 'relative' }}>
                                <ReactFlow
                                    nodes={nodes}
                                    edges={edges}
                                    nodeTypes={nodeTypes}
                                    fitView
                                    minZoom={0.5}
                                    maxZoom={1.5}
                                    defaultEdgeOptions={{
                                        type: 'smoothstep',
                                        animated: false,
                                        style: {
                                            stroke: '#b1b1b7',
                                            strokeWidth: 2,
                                            strokeDasharray: '5 5',
                                        },
                                    }}
                                    proOptions={{ hideAttribution: true }}
                                >
                                    <Background />
                                    <Controls />
                                </ReactFlow>
                                <style>
                                    {`
                                        .react-flow__attribution {
                                            display: none !important;
                                        }
                                    `}
                                </style>
                            </div>
                        ),
                    },
                    {
                        key: '2',
                        label: '被攻击IP',
                        children: (
                            <div style={{ background: '#fff', padding: '16px', borderRadius: '6px' }}>
                                <Table
                                    columns={attackedIpColumns}
                                    dataSource={mockAttackedIpData}
                                    pagination={false}
                                    style={{
                                        background: '#fff',
                                    }}
                                />
                            </div>
                        ),
                    },
                ]}
            />
        );
    };

    const contentList: Record<string, React.ReactNode> = {
        clues: (
            <Table
                columns={columns}
                dataSource={mockData}
                pagination={{
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条线索`,
                }}
            />
        ),
        events: (
            <Table
                columns={eventColumns}
                dataSource={mockEventData}
                pagination={{
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条事件`,
                }}
            />
        ),
    };

    return (
        <>
            <Card
                bordered={false}
                tabList={tabList}
                activeTabKey={activeTabKey}
                onTabChange={(key) => setActiveTabKey(key)}
                tabProps={{ size: 'large' }}
            >
                {contentList[activeTabKey]}
            </Card>

            <Drawer
                title={selectedClue ? ('clueName' in selectedClue ? selectedClue.clueName : (selectedClue as any).eventName) : '详情'}
                placement="right"
                width={1000}
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
            >
                <Table
                    columns={detailColumns}
                    dataSource={mockDetailData}
                    pagination={false}
                    expandable={{
                        expandedRowRender,
                        defaultExpandAllRows: false,
                    }}
                />
            </Drawer>
        </>
    );
};

export default AttackClues;