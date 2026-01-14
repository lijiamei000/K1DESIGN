import React, { useState, useCallback } from 'react';
import { Card, Table, Typography, Button, Tag, Drawer, Tabs } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { ReactFlow, Node, Edge, Controls, Background, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { PlusOutlined, MinusOutlined } from '@ant-design/icons';

interface ExternalClueRecord {
    key: string;
    lastExternalTime: string;
    clueName: string;
    tags: string[];
    sourceIp: string;
    targetIp: string;
    externalCount: number;
}

interface ExternalEventRecord {
    key: string;
    lastExternalTime: string;
    eventName: string;
    tags: string[];
    sourceIp: string;
    targetIp: string;
    externalCount: number;
}

interface DetailRecord {
    key: string;
    sourceIp: string;
    assetGroup: string;
    targetIp: string;
    targetIpCount: number;
    lastExternalTime: string;
}

interface ExternalTargetDetailRecord {
    key: string;
    targetIp: string;
    judgmentBasis: string;
}

const tabList = [
    { key: 'clues', tab: '外联线索' },
    { key: 'events', tab: '外联事件' },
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

const ExternalClues: React.FC = () => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [selectedClue, setSelectedClue] = useState<ExternalClueRecord | null>(null);
    const [activeTabKey, setActiveTabKey] = useState<string>('clues');
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['clues-parent', 'events-parent']));

    // 模拟数据 - 外联线索
    const mockClueData: ExternalClueRecord[] = Array.from({ length: 10 }, (_, index) => {
        const clueOptions = [
            { name: '钓鱼网站', tags: ['钓鱼', '社会工程', '高危'] },
            { name: '流氓推广', tags: ['流氓软件', '广告', '中危'] },
            { name: '扫描探测', tags: ['扫描', '侦查', '中危'] },
            { name: '暴力破解', tags: ['暴力破解', '认证攻击', '高危'] },
            { name: '翻墙代理地址', tags: ['代理', '违规外联', '低危'] },
        ];

        const targetOptions = [
            '192.168.10.200',
            'malicious.example.com',
            'http://phishing-site.net/login',
            '8.8.8.8',
            'https://suspicious-domain.org',
            '45.123.45.67',
            'proxy.vpn-service.com',
            'http://ad-tracker.info/track',
            'scan-target.example.net',
            '103.45.67.89',
        ];

        const clue = clueOptions[index % clueOptions.length];

        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(index * 2, 'hour').format('YYYY-MM-DD HH:mm:ss'),
            clueName: clue.name,
            tags: clue.tags,
            sourceIp: `10.0.1.${100 + index}`,
            targetIp: targetOptions[index % targetOptions.length],
            externalCount: Math.floor(Math.random() * 500) + 1,
        };
    });

    // 攻击事件模拟数据
    const mockEventData: ExternalEventRecord[] = Array.from({ length: 10 }, (_, index) => {
        const eventOptions = [
            { name: '挖矿外联事件', tags: ['挖矿', '资源滥用', '中危'] },
            { name: '木马回连事件', tags: ['木马', 'C2通信', '严重'] },
            { name: '数据外泄事件', tags: ['数据泄露', '异常流量', '严重'] },
            { name: '僵尸网络控制', tags: ['僵尸网络', 'Botnet', '高危'] },
            { name: '勒索软件回连', tags: ['勒索', '恶意通信', '严重'] },
            { name: '内网穿透事件', tags: ['内网穿透', '异常隧道', '中危'] },
            { name: '未授权代理访问', tags: ['代理', '违规外联', '中危'] },
            { name: 'APT后门通信', tags: ['APT', '后门', '严重'] },
            { name: '远控工具外联', tags: ['远控', '异常工具', '高危'] },
            { name: 'DNS隧道通信', tags: ['DNS隧道', '数据外泄', '高危'] },
        ];

        const targetOptions = [
            '192.168.10.200',
            'malicious.example.com',
            'http://phishing-site.net/login',
            '8.8.8.8',
            'https://suspicious-domain.org',
            '45.123.45.67',
            'proxy.vpn-service.com',
            'http://ad-tracker.info/track',
            'scan-target.example.net',
            '103.45.67.89',
        ];

        const event = eventOptions[index % eventOptions.length];

        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(index * 2, 'hour').format('YYYY-MM-DD HH:mm:ss'),
            eventName: event.name,
            tags: event.tags,
            sourceIp: `10.0.1.${100 + index}`,
            targetIp: targetOptions[index % targetOptions.length],
            externalCount: Math.floor(Math.random() * 500) + 1,
        };
    });

    // 抽屉详情数据
    const mockDetailData: DetailRecord[] = Array.from({ length: 5 }, (_, index) => {
        const targetOptions = [
            '192.168.10.200',
            'malicious.example.com',
            'http://phishing-site.net/login',
            'proxy.vpn-service.com',
            '45.123.45.67',
        ];

        const assetGroupOptions = [
            '生产服务器组',
            '办公终端组',
            '测试服务器组',
            '开发服务器组',
            'DMZ区域组',
        ];

        return {
            key: String(index + 1),
            sourceIp: `10.0.1.${100 + index}`,
            assetGroup: assetGroupOptions[index % assetGroupOptions.length],
            targetIp: targetOptions[index],
            targetIpCount: Math.floor(Math.random() * 5) + 1,
            lastExternalTime: dayjs().subtract(index * 3, 'hour').format('YYYY-MM-DD HH:mm:ss'),
        };
    });

    // 外联目标详情数据
    const mockExternalTargetData: ExternalTargetDetailRecord[] = Array.from({ length: 4 }, (_, index) => {
        const targetOptions = [
            '192.168.10.200',
            'malicious.example.com',
            'http://phishing-site.net/login',
            'proxy.vpn-service.com',
        ];

        const judgmentBasisOptions = [
            '情报命中：阻断',
            '情报命中：监控',
            '行为判断',
            '重点事件',
        ];

        return {
            key: String(index + 1),
            targetIp: targetOptions[index % targetOptions.length],
            judgmentBasis: judgmentBasisOptions[index % judgmentBasisOptions.length],
        };
    });

    const handleDetailClick = (record: ExternalClueRecord | ExternalEventRecord) => {
        setSelectedClue(record as ExternalClueRecord);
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

        // 第二层：外联线索和外联事件
        const cluesData = [
            { name: '钓鱼网站', count: 15 },
            { name: '流氓推广', count: 8 },
            { name: '扫描探测', count: 23 },
        ];

        const eventsData = [
            { name: '挖矿外联事件', count: 5 },
            { name: '木马回连事件', count: 3 },
        ];

        const nodeSpacing = 70;

        // 计算外联线索子节点的Y坐标和中点
        const cluesStartY = 20;
        const cluesChildrenYs = cluesData.map((_, index) => cluesStartY + index * nodeSpacing);
        const cluesParentY = (cluesChildrenYs[0] + cluesChildrenYs[cluesChildrenYs.length - 1]) / 2;

        // 计算外联事件子节点的Y坐标和中点
        const eventsStartY = 260;
        const eventsChildrenYs = eventsData.map((_, index) => eventsStartY + index * nodeSpacing);
        const eventsParentY = (eventsChildrenYs[0] + eventsChildrenYs[eventsChildrenYs.length - 1]) / 2;

        // 计算受控主机IP的Y坐标（外联线索和外联事件的中点）
        const sourceIpY = (cluesParentY + eventsParentY) / 2;

        // 第一层：受控主机IP节点
        const sourceIp = '10.0.1.100';
        nodes.push({
            id: 'source-ip',
            type: 'expandable',
            position: { x: 50, y: sourceIpY },
            data: {
                label: sourceIp,
                level: 0,
                isExpanded: false,
                children: [],
            },
        });

        // 外联线索节点（父节点居中于子节点）
        nodes.push({
            id: 'clues-parent',
            type: 'expandable',
            position: { x: 300, y: cluesParentY },
            data: {
                label: `外联线索 (${cluesData.length})`,
                level: 1,
                isExpanded: expandedNodes.has('clues-parent'),
                children: cluesData,
                onToggle: () => toggleNode('clues-parent'),
            },
        });

        edges.push({
            id: 'e-source-clues',
            source: 'source-ip',
            target: 'clues-parent',
            animated: true,
        });

        // 如果外联线索展开，显示子节点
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

        // 外联事件节点（父节点居中于子节点）
        nodes.push({
            id: 'events-parent',
            type: 'expandable',
            position: { x: 300, y: eventsParentY },
            data: {
                label: `外联事件 (${eventsData.length})`,
                level: 1,
                isExpanded: expandedNodes.has('events-parent'),
                children: eventsData,
                onToggle: () => toggleNode('events-parent'),
            },
        });

        edges.push({
            id: 'e-source-events',
            source: 'source-ip',
            target: 'events-parent',
            animated: true,
        });

        // 如果外联事件展开，显示子节点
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

    const clueColumns: ColumnsType<ExternalClueRecord> = [
        {
            title: '最近外联时间',
            dataIndex: 'lastExternalTime',
            key: 'lastExternalTime',
            width: 180,
        },
        {
            title: '外联线索',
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
            title: '受控主机',
            dataIndex: 'sourceIp',
            key: 'sourceIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 20) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '外联目标',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (target) => (
                <Typography.Text>
                    {target}(共{Math.floor(Math.random() * 5) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '外联次数',
            dataIndex: 'externalCount',
            key: 'externalCount',
            width: 120,
            sorter: (a, b) => a.externalCount - b.externalCount,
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

    const eventColumns: ColumnsType<ExternalEventRecord> = [
        {
            title: '最近外联时间',
            dataIndex: 'lastExternalTime',
            key: 'lastExternalTime',
            width: 180,
        },
        {
            title: '外联事件',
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
            title: '受控主机',
            dataIndex: 'sourceIp',
            key: 'sourceIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 20) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '外联目标',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (target) => (
                <Typography.Text>
                    {target}(共{Math.floor(Math.random() * 5) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '外联次数',
            dataIndex: 'externalCount',
            key: 'externalCount',
            width: 120,
            sorter: (a, b) => a.externalCount - b.externalCount,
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
            title: '受控主机',
            dataIndex: 'sourceIp',
            key: 'sourceIp',
        },
        {
            title: '防护资产组',
            dataIndex: 'assetGroup',
            key: 'assetGroup',
        },
        {
            title: '外联目标',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (target, record) => (
                <Typography.Text>
                    {target}(共{record.targetIpCount}个)
                </Typography.Text>
            ),
        },
        {
            title: '最近外联时间',
            dataIndex: 'lastExternalTime',
            key: 'lastExternalTime',
        },
    ];

    // 外联目标表格列定义
    const externalTargetColumns: ColumnsType<ExternalTargetDetailRecord> = [
        {
            title: '外联目标',
            dataIndex: 'targetIp',
            key: 'targetIp',
            ellipsis: true,
        },
        {
            title: '判断依据',
            dataIndex: 'judgmentBasis',
            key: 'judgmentBasis',
            ellipsis: true,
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
                        label: '外联目标',
                        children: (
                            <div style={{ background: '#fff', padding: '16px', borderRadius: '6px' }}>
                                <Table
                                    columns={externalTargetColumns}
                                    dataSource={mockExternalTargetData}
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
                columns={clueColumns}
                dataSource={mockClueData}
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

export default ExternalClues;
