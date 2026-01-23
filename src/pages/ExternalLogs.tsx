// 1. 引入
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, Table, Button, Space, Form, Row, Col, Modal, message, Typography, Tag, Drawer, Input, InputNumber, Radio, Empty, Tabs, Descriptions, Carousel } from 'antd';
import { StarOutlined, StarFilled, SearchOutlined, ReloadOutlined, SaveOutlined, ExportOutlined, DeleteOutlined, CopyOutlined, GlobalOutlined, ApiOutlined, LeftOutlined, RightOutlined, UpOutlined, DownOutlined, CalendarOutlined, LinkOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';
import LabelCascader from '@/components/LabelCascader';
import { US, CN, GB, FR, DE } from 'country-flag-icons/react/3x2';
import { RiAedFill } from '@remixicon/react';
import ExternalPathVisualization from '@/components/ExternalPathVisualization';
import ExternalTrendCard from '@/components/ExternalTrendCard';
import EvidenceFlowReactFlow from '@/components/EvidenceFlowReactFlow';
import { useNavigate } from 'react-router-dom';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';

// 2. 类型定义
// 定义筛选条件的类型
interface FilterValues {
    quickSearch?: string;    // 快捷搜索
    threatLevel?: string;    // 告警分级
    targetType?: string;     // 威胁类型
    controlledHost?: string; // 受控主机
    externalTarget?: string; // 外联目标
    location?: string[];     // 归属地
    externalCountMin?: number; // 外联次数最小值
    externalCountMax?: number; // 外联次数最大值
    action?: string;         // 处理动作
    alertLevel?: string;     // 告警分类
    hitType?: string;        // 命中类型
}

// 定义攻击日志数据的接口
interface AttackLog {
    key: string;
    lastExternalTime: string;  // 最近外联时间
    threatLevel: string;       // 告警分级
    targetType: string;        // 威胁类型
    controlledHost: string;    // 受控主机
    externalTarget: string;    // 外联目标（混合：域名/URL/IP）
    location: string;          // 归属地
    externalCount: number;     // 外联次数
    action: string;            // 处理动作
    alertLevel: '线索' | '事件'; // 告警分类
    hitType: string;           // 命中类型
    intelHitSource: string;    // 情报命中来源：本地命中 或 云端命中
    intelSource: string;
    lastAttackUnit: string;
    hitConfig?: string;        // 命中配置
    tag?: string;              // 取证标记（KV联动）
    tags?: string[];
    requestInfo: {
        protocol: string;
        url: string;
        dnsName: string;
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
    responseInfo: {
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
    localVerification: {
        ruleName: string;
        protocolNumber: string;
        protocolType: string;
        attackType: string;
        malformedPacketLength: number;
        attackFeatures: string;
        aiDetection: 'hit' | 'miss';
    };
    dnsResponse?: {
        header: {
            id: string;
            qr: boolean;
            opcode: string;
            aa: boolean;
            tc: boolean;
            rd: boolean;
            ra: boolean;
            rcode: string;
            qdcount: number;
            ancount: number;
            nscount: number;
            arcount: number;
        };
        answers: { name: string; type: string; ttl: number; data: string }[];
        authority: { name: string; type: string; ttl: number; data: string }[];
        additional: { name: string; type: string; ttl: number; data: string }[];
    };
}

// 定义时间单位类型
interface TimeUnit {
    label: string;
    value: string;
    multiplier: number;
}

// 定义云端命中日志数据的接口
interface CloudHitLog {
    key: string;
    lastExternalTime: string;  // 最近外联时间
    threatLevel: string;       // 告警分级
    targetType: string;        // 威胁类型
    controlledHost: string;    // 受控主机
    externalTarget: string;    // 外联目标
    location: string;          // 归属地
    externalCount: number;     // 外联次数
    action: string;            // 处理动作
    alertLevel: '线索' | '事件'; // 告警分类
    hitType: string;           // 命中类型
}

// 4. Mock数据和常量
const TARGET_TYPES = [
    '扫描探测',
    '漏洞利用-通用漏洞',
    '漏洞利用-产品漏洞',
    '暴力破解',
    '带外交互回显地址',
    '社工钓鱼-木马投递类',
    '社工钓鱼-凭据窃取类',
    '社工钓鱼-网络探针类',
    '远控木马',
    '勒索软件',
    '僵尸网络',
    '矿池',
    '网络蠕虫',
    '远程控制软件',
    '内网穿透/远程接入软件',
    '翻墙代理地址',
    '潜在有害应用程序',
    '潜在有害程序站点'
];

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
        '扫描探测',
        '漏洞利用-通用漏洞',
        '漏洞利用-产品漏洞',
        '暴力破解',
        '带外交互回显地址',
        '社工钓鱼-木马投递类',
        '社工钓鱼-凭据窃取类',
        '社工钓鱼-网络探针类',
        '远控木马',
        '勒索软件',
        '僵尸网络',
        '矿池',
        '网络蠕虫',
        '远程控制软件',
        '内网穿透/远程接入软件',
        '翻墙代理地址',
        '潜在有害应用程序',
        '潜在有害程序站点'
    ],
    threatLevels: ['高危', '中危', '低危'],
    actions: ['阻断', '监控'],
    intelSources: ['公有情报源', '私有情报源', '第三方情报源', '自建情报源'],
};

const generateMockData = (): AttackLog[] => {
    const getRandomItem = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    const getRandomNumber = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    const getRandomIp = () => Array.from({ length: 4 }, () => getRandomNumber(0, 255)).join('.');
    const getRandomDomain = () => `${Math.random().toString(36).substring(7)}.example.com`;

    const targetTypes = TARGET_TYPES;
    const hitTypes = ['IP情报', 'URL情报', '域名情报'];

    // 生成外联目标（混合：域名/URL/IP）
    const getExternalTarget = (hitType: string) => {
        if (hitType === 'IP情报') {
            return getRandomIp();
        } else if (hitType === 'URL情报') {
            return `https://${getRandomDomain()}/api/v1/${getRandomItem(['users', 'orders', 'products', 'login', 'callback'])}`;
        } else {
            return getRandomDomain();
        }
    };

    const getRandomUserAgent = () => {
        const userAgents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
            'Mozilla/5.0 (Linux; Android 13; SM-S908B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
        ];
        return userAgents[Math.floor(Math.random() * userAgents.length)];
    };

    const getRandomContentType = () => {
        const contentTypes = [
            'application/json',
            'application/x-www-form-urlencoded',
            'multipart/form-data',
            'text/plain',
            'application/xml'
        ];
        return contentTypes[Math.floor(Math.random() * contentTypes.length)];
    };

    return Array.from({ length: 100 }, (_, index) => {
        // 本地命中tab的数据固定为本地命中
        const intelHitSource = '本地命中';

        let hitType = getRandomItem(hitTypes);
        let protocol;

        // 本地命中的协议逻辑
        if (hitType === 'IP情报') {
            protocol = getRandomItem(['tcp', 'udp']);
        } else { // URL情报 or 域名情报
            protocol = getRandomItem(['http', 'tls', 'dns']);
        }

        if (protocol === 'tls') {
            hitType = '域名情报';
        }

        const externalTarget = getExternalTarget(hitType);

        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(getRandomNumber(0, 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
            threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
            targetType: getRandomItem(targetTypes),
            controlledHost: getRandomIp(),
            externalTarget: externalTarget,
            location: getRandomItem(MOCK_DATA_CONFIG.locations),
            externalCount: getRandomNumber(1, 500),
            action: getRandomItem(MOCK_DATA_CONFIG.actions),
            alertLevel: getRandomItem(['线索', '事件']) as '线索' | '事件',
            hitType: hitType,
            intelHitSource: intelHitSource,
            intelSource: getRandomItem(MOCK_DATA_CONFIG.intelSources),
            lastAttackUnit: getRandomNumber(0, 1) ? `${getRandomNumber(1, 24)}小时前` : `${getRandomNumber(1, 60)}分钟前`,
            hitConfig: getRandomItem(['默认配置（全规则取证）', '高风险威胁监控', '忽略可信业务流量']),
            tag: Math.random() > 0.7 ? 'KV联动' : undefined,
            tags: Array.from({ length: Math.floor(Math.random() * 10) + 5 }, () => getRandomItem(['摩诃草组织', '印度背景', '疑似APT37', '蔓灵花组织', '中转节点', '恶意域名', 'C2服务器', '高危漏洞利用', '数据窃取', '持续性监控', '鱼叉式钓鱼', '水坑攻击', '供应链投毒', '免杀木马', '横向移动', '权限维持'])),
            requestInfo: {
                protocol,
                url: hitType === 'URL情报' ? externalTarget : `https://${getRandomDomain()}/api/v1/${getRandomItem(['users', 'orders', 'products'])}`,
                dnsName: hitType === '域名情报' ? externalTarget : getRandomDomain(),
                method: ['GET', 'POST', 'PUT', 'DELETE'][Math.floor(Math.random() * 4)],
                headers: {
                    'User-Agent': getRandomUserAgent(),
                    'Accept': 'application/json, text/plain, */*',
                    'Content-Type': getRandomContentType(),
                    'X-Forwarded-For': getRandomIp(),
                    'Host': getRandomDomain(),
                    'Connection': 'keep-alive',
                    'Accept-Encoding': 'gzip, deflate, br',
                    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                    'X-Request-ID': `req-${Math.random().toString(36).substring(7)}`,
                    'Authorization': `Bearer ${Math.random().toString(36).substring(7)}`,
                    'Origin': `https://${getRandomDomain()}`,
                    'Referer': `https://${getRandomDomain()}/`,
                },
                body: {
                    payload: JSON.stringify({
                        action: getRandomItem(['login', 'getData', 'updateProfile', 'deleteRecord']),
                        params: {
                            userId: Math.floor(Math.random() * 10000),
                            timestamp: new Date().toISOString(),
                            data: {
                                key1: Math.random().toString(36).substring(7),
                                key2: Math.floor(Math.random() * 100),
                                key3: getRandomItem(['value1', 'value2', 'value3']),
                            }
                        },
                        signature: Math.random().toString(36).substring(7)
                    }),
                    size: `${Math.floor(Math.random() * 1000)}kb`,
                    type: getRandomContentType(),
                    timestamp: dayjs().subtract(getRandomNumber(0, 24), 'hour').format('YYYY-MM-DD HH:mm:ss')
                }
            },
            responseInfo: {
                headers: {
                    'Content-Type': getRandomContentType(),
                    'Server': getRandomItem(['nginx/1.20.1', 'Apache/2.4.41', 'cloudflare']),
                    'Date': dayjs().format('ddd, DD MMM YYYY HH:mm:ss GMT'),
                    'Content-Length': String(Math.floor(Math.random() * 5000)),
                    'X-Response-Time': `${Math.floor(Math.random() * 500)}ms`,
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'X-Frame-Options': 'SAMEORIGIN',
                    'X-Content-Type-Options': 'nosniff',
                    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
                },
                statusCode: getRandomItem([200, 201, 400, 401, 403, 404, 500]),
                body: {
                    status: getRandomItem([0, 1, -1]),
                    message: getRandomItem(['Success', 'Failed', 'Unauthorized', 'Server Error']),
                    data: JSON.stringify({
                        result: getRandomItem(['success', 'error']),
                        errorCode: Math.floor(Math.random() * 1000),
                        details: {
                            id: Math.floor(Math.random() * 10000),
                            timestamp: new Date().toISOString(),
                            processingTime: `${Math.floor(Math.random() * 500)}ms`
                        }
                    })
                }
            },
            localVerification: {
                ruleName: '',
                protocolNumber: '',
                protocolType: '',
                attackType: '',
                malformedPacketLength: 0,
                attackFeatures: '',
                aiDetection: 'miss'
            },
            dnsResponse: {
                header: {
                    id: getRandomItem(['12345678', '23456789', '34567890']),
                    qr: Math.random() > 0.5,
                    opcode: getRandomItem(['QUERY', 'IQUERY', 'STATUS']),
                    aa: Math.random() > 0.5,
                    tc: Math.random() > 0.5,
                    rd: Math.random() > 0.5,
                    ra: Math.random() > 0.5,
                    rcode: getRandomItem(['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN', 'NOTIMP']),
                    qdcount: getRandomNumber(1, 10),
                    ancount: getRandomNumber(0, 10),
                    nscount: getRandomNumber(0, 10),
                    arcount: getRandomNumber(0, 10)
                },
                answers: Array.from({ length: getRandomNumber(0, 5) }, () => ({
                    name: getRandomItem(['example.com', 'subdomain.example.com', 'thirdlevel.example.com']),
                    type: getRandomItem(['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT']),
                    ttl: getRandomNumber(100, 3600),
                    data: getRandomIp()
                })),
                authority: Array.from({ length: getRandomNumber(0, 5) }, () => ({
                    name: getRandomItem(['example.com', 'subdomain.example.com', 'thirdlevel.example.com']),
                    type: getRandomItem(['NS', 'CNAME']),
                    ttl: getRandomNumber(100, 3600),
                    data: getRandomIp()
                })),
                additional: Array.from({ length: getRandomNumber(0, 5) }, () => ({
                    name: getRandomItem(['example.com', 'subdomain.example.com', 'thirdlevel.example.com']),
                    type: getRandomItem(['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT']),
                    ttl: getRandomNumber(100, 3600),
                    data: getRandomIp()
                }))
            }
        };
    });
};

// 生成云端命中的mock数据
const generateCloudHitMockData = (): CloudHitLog[] => {
    const getRandomItem = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    const getRandomNumber = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
    const getRandomIp = () => Array.from({ length: 4 }, () => getRandomNumber(0, 255)).join('.');
    const getRandomDomain = () => `${Math.random().toString(36).substring(7)}.example.com`;

    const hitTypes = ['IP情报', 'URL情报', '域名情报'];

    // 生成外联目标（混合：域名/URL/IP）
    const getExternalTarget = (hitType: string) => {
        if (hitType === 'IP情报') {
            return getRandomIp();
        } else if (hitType === 'URL情报') {
            return `https://${getRandomDomain()}/api/v1/${getRandomItem(['users', 'orders', 'products', 'login', 'callback'])}`;
        } else {
            return getRandomDomain();
        }
    };

    return Array.from({ length: 50 }, (_, index) => {
        const hitType = getRandomItem(hitTypes);
        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(getRandomNumber(0, 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
            threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
            targetType: getRandomItem(TARGET_TYPES),
            controlledHost: getRandomIp(),
            externalTarget: getExternalTarget(hitType),
            location: getRandomItem(MOCK_DATA_CONFIG.locations),
            externalCount: getRandomNumber(1, 100),
            action: getRandomItem(MOCK_DATA_CONFIG.actions),
            alertLevel: getRandomItem(['线索', '事件']) as '线索' | '事件',
            hitType: hitType,
        };
    });
};

const FILTER_OPTIONS = {
    threatLevel: MOCK_DATA_CONFIG.threatLevels,
    targetType: TARGET_TYPES,
    action: MOCK_DATA_CONFIG.actions,
    alertLevel: ['全部', '线索', '事件'],
    hitType: ['IP情报', 'URL情报', '域名情报'],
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

const getProtocolColor = (protocol: string) => {
    const p = protocol?.toLowerCase();
    if (['http', 'https'].includes(p)) return 'blue';
    if (['dns', 'ftp', 'smtp'].includes(p)) return 'geekblue';
    return 'cyan';
};

// 5. 组件定义
const ExternalLogs: React.FC = () => {
    const navigate = useNavigate();
    const { selectedPermissions } = useAuthSimulation();
    // 状态定义
    const [selectedRows, setSelectedRows] = useState<any[]>([]);
    const [filterValues, setFilterValues] = useState<FilterValues>({});
    const [form] = Form.useForm();
    const [modalState, setModalState] = useState({
        isFilterModalVisible: false,
        isDetailVisible: false,
        isIpDrawerVisible: false,
        isChartsExpanded: false,
    });
    const [selectedLog, setSelectedLog] = useState<any>(null);
    const [favoriteIps, setFavoriteIps] = useState<string[]>([]);
    const [mockData, setMockData] = useState<AttackLog[]>([]);
    const [cloudHitData, setCloudHitData] = useState<CloudHitLog[]>([]);
    const [timeModalVisible, setTimeModalVisible] = useState(false);
    const [listType, setListType] = useState<'black' | 'white'>('black');
    const [duration, setDuration] = useState<number>(0);
    const [timeUnit, setTimeUnit] = useState<string>('hour');
    const prevDurationRef = useRef<number>(0);
    const [activeLogTab, setActiveLogTab] = useState<'local' | 'cloud'>('local');
    const [cloudFilterValues, setCloudFilterValues] = useState<Record<string, any>>({});
    const [cloudForm] = Form.useForm();
    const [cloudSelectedRows, setCloudSelectedRows] = useState<any[]>([]);

    // 添加IP溯源相关的状态
    const [activeTraceTab, setActiveTraceTab] = useState('fingerprint');
    const carouselRef = useRef<any>(null);

    // 外联次数范围状态
    const [externalCountRange, setExternalCountRange] = useState<{ min: number | null; max: number | null }>({ min: null, max: null });

    // 添加tabs切换处理函数
    const handleTraceTabChange = (key: string) => {
        setActiveTraceTab(key);
        // 重置Carousel到第一页
        if (carouselRef.current) {
            carouselRef.current.goTo(0);
        }
    };

    // 添加useEffect来确保在tabs切换时正确重置Carousel
    useEffect(() => {
        if (carouselRef.current) {
            carouselRef.current.goTo(0);
        }
    }, [activeTraceTab]);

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
                // 外联次数范围筛选
                if (filterValues.externalCountMin !== undefined && item.externalCount < filterValues.externalCountMin) {
                    return false;
                }
                if (filterValues.externalCountMax !== undefined && item.externalCount > filterValues.externalCountMax) {
                    return false;
                }

                const matchesFilter = (key: keyof FilterValues) => {
                    if (key === 'externalCountMin' || key === 'externalCountMax') return true; // 已单独处理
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
            return location.includes('中国') && (!specific || location.includes(specific));
        } else if (category === 'foreign') {
            return !location.includes('中国');
        }
        return false;
    };

    const locationOptions = [
        {
            value: 'world',
            label: '世界',
            children: [
                { value: 'usa', label: '美国' },
                { value: 'uk', label: '英国' },
                { value: 'france', label: '法国' },
                { value: 'germany', label: '德国' },
            ]
        },
        {
            value: 'china',
            label: '中国',
            children: [
                { value: '北京', label: '北京' },
                { value: '上海', label: '上海' },
                { value: '广州', label: '广州' },
                { value: '深圳', label: '深圳' },
                { value: '杭州', label: '杭州' },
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
            ]
        }
    ];

    const getTableColumns = (
        addToFavorites: (ip: string, type: 'attack' | 'target') => void,
        setSelectedLog: (log: any) => void
    ) => {
        const levelConfig = {
            '高危': { color: '#f5222d', label: '高' },
            '中危': { color: '#faad14', label: '中' },
            '低危': { color: '#52c41a', label: '低' },
        };

        return [
            {
                title: '最近外联时间',
                dataIndex: 'lastExternalTime',
                width: 180,
                sorter: (a: AttackLog, b: AttackLog) => dayjs(a.lastExternalTime).unix() - dayjs(b.lastExternalTime).unix(),
            },
            {
                title: '告警分级',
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
                dataIndex: 'targetType',
                width: 200,
            },
            {
                title: '受控主机',
                dataIndex: 'controlledHost',
                width: 280,
                render: (ip: string) => {
                    if (!ip) return '-';
                    return (
                        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                            <Button
                                type="link"
                                style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                                icon={favoriteIps.includes(ip) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    addToFavorites(ip, 'attack');
                                }}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                                <Typography.Link onClick={() => navigate('/controlled-host')} copyable>
                                    {ip}
                                </Typography.Link>
                                <Tag color="blue" style={{ whiteSpace: 'nowrap' }}>内部资产</Tag>
                            </div>
                        </div>
                    );
                },
            },
            {
                title: '外联目标',
                dataIndex: 'externalTarget',
                width: 250,
                ellipsis: true,
                render: (text: string) => (
                    <Typography.Link
                        copyable
                        style={{ width: 230 }}
                        ellipsis
                        onClick={() => navigate(`/external-target-analysis?target=${encodeURIComponent(text)}`)}
                    >
                        {text}
                    </Typography.Link>
                )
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
                title: '外联次数',
                dataIndex: 'externalCount',
                width: 100,
                sorter: (a: AttackLog, b: AttackLog) => a.externalCount - b.externalCount,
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
                title: '告警分类',
                dataIndex: 'alertLevel',
                width: 100,
                render: (text: string) => (
                    <Tag color="geekblue" bordered={false}>{text}</Tag>
                )
            },
            {
                title: '命中类型',
                dataIndex: 'hitType',
                width: 120,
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
        setExternalCountRange({ min: null, max: null });
    };

    useEffect(() => {
        const savedIps = JSON.parse(localStorage.getItem('favoriteIps') || '[]');
        setFavoriteIps(savedIps.map((item: any) => item.ip));
    }, []);

    // 在组件加载时生成一次数据并保存，默认按告警分级从高到低排序
    useEffect(() => {
        const levelOrder = { '高危': 3, '中危': 2, '低危': 1 };

        const localData = generateMockData();
        localData.sort((a, b) => (levelOrder[b.threatLevel as keyof typeof levelOrder] || 0) - (levelOrder[a.threatLevel as keyof typeof levelOrder] || 0));
        setMockData(localData);

        const cloudData = generateCloudHitMockData();
        cloudData.sort((a, b) => (levelOrder[b.threatLevel as keyof typeof levelOrder] || 0) - (levelOrder[a.threatLevel as keyof typeof levelOrder] || 0));
        setCloudHitData(cloudData);
    }, []);

    // 获取数据
    const columns = getTableColumns(addToFavorites, setSelectedLog);
    // 使用保存的mock数据而不是每次重新生成
    // const data = generateMockData(); // 删除这行
    // 筛选操作后的模拟数据
    const filteredData = filterData(mockData); // 使用保存的mockData

    // 云端命中筛选后的数据
    const filteredCloudData = useMemo(() => {
        return cloudHitData.filter(item => {
            const matchThreatLevel = !cloudFilterValues.threatLevel ||
                item.threatLevel === cloudFilterValues.threatLevel;
            const matchControlledHost = !cloudFilterValues.controlledHost ||
                item.controlledHost.includes(cloudFilterValues.controlledHost);
            const matchExternalTarget = !cloudFilterValues.externalTarget ||
                item.externalTarget.toLowerCase().includes(cloudFilterValues.externalTarget.toLowerCase());
            const matchTargetType = !cloudFilterValues.targetType ||
                item.targetType === cloudFilterValues.targetType;
            const matchAction = !cloudFilterValues.action ||
                item.action === cloudFilterValues.action;
            const matchAlertLevel = !cloudFilterValues.alertLevel || cloudFilterValues.alertLevel === '全部' ||
                item.alertLevel === cloudFilterValues.alertLevel;
            const matchHitType = !cloudFilterValues.hitType ||
                item.hitType === cloudFilterValues.hitType;

            return matchThreatLevel && matchControlledHost && matchExternalTarget && matchTargetType && matchAction && matchAlertLevel && matchHitType;
        });
    }, [cloudHitData, cloudFilterValues]);

    // 云端命中筛选处理函数
    const handleCloudFilter = (values: Record<string, any>) => setCloudFilterValues(values);
    const handleCloudReset = () => {
        cloudForm.resetFields();
        setCloudFilterValues({});
    };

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

    // const getAttackStage = (targetType: string): string[] => {
    //     if (!targetType) return ['Unknown'];
    //     const mapping: { [key: string]: string[] } = {
    //         '僵尸网络类': ['Command and Control'],
    //         '挖矿软件类': ['Impact'],
    //         '恶意代码下载': ['Execution'],
    //         '社工钓鱼类': ['Initial Access'],
    //         '后门软件': ['Command and Control', 'Persistence'],
    //         '黑客工具': ['Execution'],
    //         '漏洞利用类': ['Execution', 'Initial Access'],
    //         '流氓程序': ['Persistence'],
    //         '勒索软件类': ['Impact'],
    //         '蠕虫': ['Lateral Movement'],
    //         '远控木马类': ['Command and Control'],
    //         '窃密木马类': ['Exfiltration', 'Collection'],
    //         '普通木马': ['Execution'],
    //         'APT攻击类': ['Initial Access', 'Execution', 'Persistence'],
    //         '其他类型': ['Unknown'],
    //     };
    //     return mapping[targetType] || ['Unknown'];
    // };

    const getSuggestedAction = (log: AttackLog): React.ReactNode[] => {
        if (!log) return [];
        const { action, threatLevel, controlledHost } = log;
        const highlightStyle = { color: '#0E7CFD', fontWeight: 500 };
        const suggestions: React.ReactNode[] = [];

        if (action === '监控') {
            suggestions.push(
                <div key="action-monitor">
                    {'当前处理动作为“'}
                    <Typography.Text style={highlightStyle}>监控</Typography.Text>
                    {'”。建议分析主机 '}
                    <Typography.Text style={highlightStyle}>{controlledHost}</Typography.Text>
                    {' 的其他行为，并考虑升级为“'}
                    <Typography.Text style={highlightStyle}>阻断</Typography.Text>
                    {'”策略以阻止未来的访问。'}
                </div>
            );
        } else if (action === '阻断') {
            suggestions.push(
                <div key="action-block">
                    {'当前处理动作为“'}
                    <Typography.Text style={highlightStyle}>阻断</Typography.Text>
                    {'”，已成功阻止本次访问。建议检查是否有其他主机存在类似的外联行为。'}
                </div>
            );
        }

        if (threatLevel === '高危') {
            suggestions.push(
                <div key="level-high" style={{ marginTop: suggestions.length > 0 ? 8 : 0 }}>
                    {'由于威胁等级为“'}
                    <Typography.Text style={highlightStyle}>高危</Typography.Text>
                    {'”，强烈建议立即对受控主机 '}
                    <Typography.Text style={highlightStyle}>{controlledHost}</Typography.Text>
                    {' 进行网络隔离，并进行深入的终端取证分析。'}
                </div>
            );
        } else if (threatLevel === '中危') {
            suggestions.push(
                <div key="level-mid" style={{ marginTop: suggestions.length > 0 ? 8 : 0 }}>
                    {'建议持续关注该主机的网络活动。'}
                </div>
            );
        }

        return suggestions;
    };

    const getCoreConclusion = (log: AttackLog): React.ReactNode => {
        if (!log) return '';
        const { targetType, controlledHost, externalTarget, requestInfo } = log;
        const protocol = requestInfo?.protocol?.toUpperCase();

        const highlightStyle = { color: '#0E7CFD', fontWeight: 500 };

        return (
            <>
                {'发现类型为"'}
                <Typography.Text style={highlightStyle}>{targetType}</Typography.Text>
                {'"的威胁。受控主机 '}
                <Typography.Text style={highlightStyle}>{controlledHost}</Typography.Text>
                {' 通过 '}
                <Typography.Text style={highlightStyle}>{protocol}</Typography.Text>
                {' 协议访问了目标 '}
                <Typography.Text style={highlightStyle}>{externalTarget}</Typography.Text>
                {'。'}
            </>
        );
    };



    // 添加TagList组件
    const TagList: React.FC<{
        title: string;
        tags: string[];
        maxDisplayCount?: number;
    }> = ({ title, tags, maxDisplayCount = 10 }) => {
        const [expanded, setExpanded] = useState(false);
        const shouldShowExpand = tags.length > maxDisplayCount;
        const displayTags = expanded ? tags : tags.slice(0, maxDisplayCount);

        return (
            <div style={{ marginBottom: 16 }}>
                <Row wrap={false} align="middle">
                    <Col flex="120px">
                        <span style={{ color: '#666' }}>{title}</span>
                    </Col>
                    <Col flex="auto">
                        <Space size={[8, 8]} wrap style={{ display: 'flex', flexWrap: 'wrap' }}>
                            {displayTags.map((tag, index) => (
                                <Tag key={index} color="blue">{tag}</Tag>
                            ))}
                            {shouldShowExpand && (
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => setExpanded(!expanded)}
                                    style={{ padding: '0 4px' }}
                                >
                                    {expanded ? '收起' : '展开全部'}
                                </Button>
                            )}
                        </Space>
                    </Col>
                </Row>
            </div>
        );
    };

    // 添加PortCard组件
    const PortCard: React.FC<{
        port: number;
        time: string;
        protocol: string;
        serviceName: string;
        version: string;
    }> = ({ port, time, protocol, serviceName, version }) => {
        return (
            <div style={{
                padding: '16px 0',
                border: '1px solid #f3f3f3',
                borderRadius: 6,
                minWidth: 320,
            }}>
                <Row>
                    <Col style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        padding: '0 16px'
                    }}>
                        <div style={{ fontSize: 16, fontWeight: 500, color: '#333' }}>端口</div>
                        <div style={{ fontSize: 30, color: '#0E7CFD', marginTop: 16, fontWeight: 700 }}>{port}</div>
                        <div style={{
                            position: 'absolute',
                            right: 0,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            width: 1,
                            height: '100%',
                            backgroundColor: '#f3f3f3'
                        }} />
                    </Col>
                    <Col style={{ padding: '0 32px 0 16px' }}>
                        <Space direction="vertical" size={8} style={{ width: '100%' }}>
                            <div>
                                <CalendarOutlined style={{ marginRight: 8 }} />
                                {time}
                            </div>
                            <div>服务协议：{protocol}</div>
                            <div>服务名称：{serviceName || '-'}</div>
                            <div>版本信息：{version || '-'}</div>
                        </Space>
                    </Col>
                </Row>
            </div >
        );
    };

    // 添加tabs内容渲染函数
    const renderFingerprint = () => {
        const fingerprintData = {
            assetTags: [
                'Windows Server', 'IIS 8.5', 'Microsoft-HTTPAPI/2.0',
                'ASP.NET', '.NET Framework 4.0', 'Windows Server 2012',
                'Microsoft SQL Server 2014', 'Windows防火墙', 'Windows更新服务',
                'Remote Desktop Services', 'Windows Management Instrumentation',
                'Windows任务计划程序', 'Windows事件日志'
            ],
            components: [
                'jQuery 1.12.4', 'Bootstrap 3.3.7', 'Vue.js 2.6.11',
                'Axios 0.19.2', 'Moment.js 2.24.0', 'Lodash 4.17.15',
                'ECharts 4.7.0', 'React 16.13.1', 'Webpack 4.42.0',
                'Node.js 12.16.1'
            ],
            titles: [
                '登录页面', '系统管理', '用户管理', '权限管理',
                '日志查询', '数据统计', '监控中心', '配置中心',
                '任务管理', '资源管理'
            ],
            certificates: [
                'DigiCert SHA2 Secure Server CA', 'Let\'s Encrypt Authority X3',
                'Symantec Class 3 EV SSL CA', 'GlobalSign Organization Validation CA',
                'Comodo RSA Domain Validation Secure Server CA'
            ]
        };

        return (
            <div>
                <TagList title="资产标签" tags={fingerprintData.assetTags} />
                <TagList title="组件信息" tags={fingerprintData.components} />
                <TagList title="网站标题" tags={fingerprintData.titles} />
                <TagList title="HTTPS证书" tags={fingerprintData.certificates} />
            </div>
        );
    };

    const renderPorts = () => {
        const [expanded, setExpanded] = useState(false);

        const portsData = [
            { port: 21, time: '2023-12-01 15:30:00', protocol: 'FTP', serviceName: 'vsftpd', version: '3.0.3' },
            { port: 22, time: '2023-12-01 15:30:00', protocol: 'SSH', serviceName: 'OpenSSH', version: '8.2p1' },
            { port: 80, time: '2023-12-01 15:30:00', protocol: 'HTTP', serviceName: 'nginx', version: '1.18.0' },
            { port: 443, time: '2023-12-01 15:30:00', protocol: 'HTTPS', serviceName: 'nginx', version: '1.18.0' },
            { port: 3306, time: '2023-12-01 15:30:00', protocol: 'MySQL', serviceName: 'MySQL', version: '8.0.23' },
            { port: 6379, time: '2023-12-01 15:30:00', protocol: 'Redis', serviceName: 'Redis', version: '6.0.9' },
            { port: 8080, time: '2023-12-01 15:30:00', protocol: 'HTTP', serviceName: 'Tomcat', version: '9.0.41' },
            { port: 9000, time: '2023-12-01 15:30:00', protocol: 'HTTP', serviceName: '', version: '' },
            { port: 9090, time: '2023-12-01 15:30:00', protocol: 'HTTP', serviceName: '', version: '' },
            { port: 27017, time: '2023-12-01 15:30:00', protocol: 'MongoDB', serviceName: 'MongoDB', version: '4.4.3' }
        ];

        // 根据展开状态决定显示全部端口数据还是仅显示前5个
        const displayPorts = expanded ? portsData : portsData.slice(0, 4);

        return (
            // 外层容器，使用相对定位以便放置展开/收起按钮
            <div style={{ position: 'relative' }}>
                <Row gutter={[24, 24]} style={{
                    marginBottom: portsData.length > 5 ? 16 : 0,
                }}>
                    {displayPorts.map((port, index) => (
                        <Col key={index} span={12} style={{ paddingLeft: 12, paddingRight: 12 }}>
                            <PortCard {...port} />
                        </Col>
                    ))}
                </Row>

                {/* 当端口数据超过5条时显示展开/收起按钮 */}
                {portsData.length > 4 && (
                    <div style={{
                        // 使用绝对定位将按钮固定在底部中间
                        position: 'absolute',
                        bottom: -32,
                        left: '50%',
                        transform: 'translateX(-50%)',  // 水平居中对齐
                        cursor: 'pointer',
                        color: '#0E7CFD'
                    }}
                        onClick={() => setExpanded(!expanded)}
                    >
                        {/* 根据展开状态显示向上或向下箭头图标 */}
                        {expanded ? <UpOutlined /> : <DownOutlined />}
                    </div>
                )}
            </div>
        );
    };

    // 添加同C段信息渲染函数
    const renderCSegment = () => {
        return (
            <Table
                columns={[
                    {
                        title: 'IP地址',
                        dataIndex: 'ip',
                        key: 'ip',
                    },
                    {
                        title: '威胁等级',
                        dataIndex: 'threatLevel',
                        key: 'threatLevel',
                        render: (level) => {
                            const colors: Record<string, string> = {
                                '高危': 'red',
                                '中危': 'orange',
                                '低危': 'green'
                            };
                            return <Tag color={colors[level]}>{level}</Tag>;
                        }
                    },
                    {
                        title: '威胁类型',
                        dataIndex: 'intelType',
                        key: 'intelType',
                    },
                    {
                        title: '归属地',
                        dataIndex: 'location',
                        key: 'location',
                        render: ({ country, city }) => {
                            return (
                                <Space>
                                    <span>{country} | {city}</span>
                                </Space>
                            );
                        },
                    },
                    {
                        title: '创建时间',
                        dataIndex: 'firstAttackTime',
                        key: 'firstAttackTime',
                    },
                    {
                        title: '更新时间',
                        dataIndex: 'updateTime',
                        key: 'updateTime',
                    }
                ]}
                dataSource={[
                    {
                        key: '1',
                        ip: '156.254.127.100',
                        threatLevel: '高危',
                        intelType: '恶意扫描',
                        location: {
                            country: '美国',
                            city: '纽约'
                        },
                        firstAttackTime: '2023-12-01 15:30:00',
                        updateTime: '2023-12-05 10:20:00'
                    },
                    {
                        key: '2',
                        ip: '156.254.127.101',
                        threatLevel: '中危',
                        intelType: 'DDoS攻击',
                        location: {
                            country: '中国',
                            city: '北京'
                        },
                        firstAttackTime: '2023-11-28 09:15:00',
                        updateTime: '2023-12-04 16:45:00'
                    },
                    {
                        key: '3',
                        ip: '156.254.127.102',
                        threatLevel: '高危',
                        intelType: '漏洞利用',
                        location: {
                            country: '俄罗斯',
                            city: '莫斯科'
                        },
                        firstAttackTime: '2023-11-25 14:20:00',
                        updateTime: '2023-12-03 11:30:00'
                    },
                    {
                        key: '4',
                        ip: '156.254.127.103',
                        threatLevel: '低危',
                        intelType: '可疑流量',
                        location: {
                            country: '英国',
                            city: '伦敦'
                        },
                        firstAttackTime: '2023-11-20 08:40:00',
                        updateTime: '2023-12-02 09:15:00'
                    }
                ]}
                pagination={{
                    total: 4,
                    pageSize: 10,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条记录`,
                }}
            />
        );
    };

    // 更新tabs内容 - 去掉attackPath
    const tabContents = {
        fingerprint: renderFingerprint(),
        ports: renderPorts(),
        cSegment: renderCSegment()
    };

    // 外联次数范围输入组件
    const ExternalCountRangeInput: React.FC<{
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
            if (inputRef && e.target instanceof Node && !inputRef.contains(e.target)) {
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
            form.setFieldsValue({
                externalCountMin: localRange.min || undefined,
                externalCountMax: localRange.max || undefined
            });
            setIsVisible(false);
        };

        const handleRangeReset = () => {
            setLocalRange({ min: 0, max: 0 });
            onChange?.({ min: null, max: null });
            form.setFieldsValue({
                externalCountMin: undefined,
                externalCountMax: undefined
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
                            外联次数
                        </span>
                    }
                    allowClear
                    onClear={() => {
                        onChange?.({ min: null, max: null });
                        form.setFieldsValue({
                            externalCountMin: undefined,
                            externalCountMax: undefined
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
                            <div style={{ marginBottom: '12px', fontSize: '14px', fontWeight: 500 }}>设置外联次数范围</div>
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
                                        handleRangeReset();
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

    // 渲染函数
    const renderFilterForm = () => (
        <Form form={form} onFinish={handleFilter} style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
                <Col span={4}>
                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="快捷搜索"
                            placeholder="请选择"
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="threatLevel" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="告警分级"
                            allowClear
                            placeholder="请选择告警分级"
                            options={FILTER_OPTIONS.threatLevel.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="targetType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁类型"
                            allowClear
                            placeholder="请选择威胁类型"
                            options={FILTER_OPTIONS.targetType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="受控主机"
                            placeholder="请输入受控主机"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="externalTarget" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="外联目标"
                            placeholder="请输入外联目标"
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
                    <Form.Item style={{ marginBottom: 0 }}>
                        <ExternalCountRangeInput
                            value={externalCountRange}
                            onChange={(val) => {
                                setExternalCountRange(val);
                                setFilterValues(prev => ({
                                    ...prev,
                                    externalCountMin: val.min ?? undefined,
                                    externalCountMax: val.max ?? undefined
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
                    <Form.Item name="alertLevel" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="告警分类"
                            allowClear
                            placeholder="请选择告警分类"
                            options={FILTER_OPTIONS.alertLevel.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={4}>
                    <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中类型"
                            allowClear
                            placeholder="请选择命中类型"
                            options={FILTER_OPTIONS.hitType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={8}>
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
            <ExternalTrendCard
                trendData={[
                    { date: '1月9日', count: 298 },
                    { date: '1月10日', count: 432 },
                    { date: '1月11日', count: 432 },
                    { date: '1月12日', count: 634 },
                    { date: '1月13日', count: 1234 }
                ]}
                intelTypeData={[
                    { type: '扫描探测', count: 3567 },
                    { type: '远程控制软件', count: 2845 },
                    { type: '漏洞利用-产品漏洞', count: 1789 },
                    { type: '暴力破解', count: 1234 },
                    { type: '社工钓鱼-木马投递类', count: 856 },
                    { type: '远控木马', count: 565 },
                    { type: '勒索软件', count: 432 },
                    { type: '僵尸网络', count: 298 },
                    { type: '矿池', count: 256 },
                    { type: '网络蠕虫', count: 189 }
                ]}
            />

            {/* 筛选和表格区域 */}
            <Card
                style={{
                    backgroundColor: 'white',
                    position: 'relative',
                    zIndex: 2
                }}
                tabList={[
                    { key: 'local', tab: '本地命中' },
                    { key: 'cloud', tab: '云端命中' },
                ]}
                activeTabKey={activeLogTab}
                onTabChange={(key) => setActiveLogTab(key as 'local' | 'cloud')}
                tabProps={{ size: 'large' }}
            >
                {activeLogTab === 'local' ? (
                    <>
                        {renderFilterForm()}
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

                        <div
                            style={{
                                position: 'relative',
                                zIndex: 1
                            }}
                        >
                            <Table
                                columns={columns}
                                dataSource={filteredData}
                                rowSelection={{
                                    selectedRowKeys: selectedRows.map(row => row.key),
                                    onChange: (_, rows) => setSelectedRows(rows),
                                    columnWidth: 50,
                                    renderCell: (_checked, record, _index, originNode) => (
                                        <div style={{
                                            position: 'relative',
                                            height: '100%',
                                            minHeight: '32px',
                                            padding: 0,
                                            margin: 0,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}>
                                            {/* 云端命中时不显示取证标签，需要KV联动权限 */}
                                            {record.tag === 'KV联动' && record.intelHitSource !== '云端命中' && selectedPermissions.includes('kv_linkage') && (
                                                <div style={{
                                                    position: 'absolute',
                                                    top: -16,
                                                    left: -18,
                                                    width: 0,
                                                    height: 0,
                                                    borderTop: '42px solid rgba(114, 46, 209, 0.8)',
                                                    borderRight: '42px solid transparent',
                                                    zIndex: 1
                                                }}>
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: -40,
                                                        left: 0,
                                                        width: '40px',
                                                        height: '20px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        transform: 'rotate(-45deg)',
                                                        transformOrigin: 'center'
                                                    }}>
                                                        <span style={{
                                                            fontSize: '9px',
                                                            color: 'white',
                                                            fontWeight: 'bold',
                                                            lineHeight: '8px',
                                                            textAlign: 'center',
                                                            whiteSpace: 'nowrap'
                                                        }}>
                                                            取证
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                            {originNode}
                                        </div>
                                    )
                                }}
                                scroll={{ x: 1800 }}
                                pagination={{
                                    total: filteredData.length,
                                    pageSize: 10,
                                    showSizeChanger: true,
                                    showQuickJumper: true,
                                    showTotal: (total) => `共 ${total} 条记录`,
                                }}
                                className="external-logs-table"
                            />
                        </div>
                    </>
                ) : (
                    <>
                        <Form form={cloudForm} onFinish={handleCloudFilter} style={{ marginBottom: 24 }}>
                            <Row gutter={[16, 16]}>
                                <Col span={4}>
                                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="快捷搜索"
                                            placeholder="请选择"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={4}>
                                    <Form.Item name="threatLevel" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="告警分级"
                                            allowClear
                                            placeholder="请选择告警分级"
                                            options={FILTER_OPTIONS.threatLevel.map(item => ({ label: item, value: item }))}
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={4}>
                                    <Form.Item name="targetType" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="威胁类型"
                                            allowClear
                                            placeholder="请选择威胁类型"
                                            options={FILTER_OPTIONS.targetType.map(item => ({ label: item, value: item }))}
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={4}>
                                    <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="受控主机"
                                            placeholder="请输入受控主机"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={4}>
                                    <Form.Item name="externalTarget" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="外联目标"
                                            placeholder="请输入外联目标"
                                            allowClear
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
                                    <Form.Item name="alertLevel" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="告警分类"
                                            allowClear
                                            placeholder="请选择告警分类"
                                            options={FILTER_OPTIONS.alertLevel.map(item => ({ label: item, value: item }))}
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={4}>
                                    <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="命中类型"
                                            allowClear
                                            placeholder="请选择命中类型"
                                            options={FILTER_OPTIONS.hitType.map(item => ({ label: item, value: item }))}
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item style={{ marginBottom: 0 }}>
                                        <Space>
                                            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                                搜索
                                            </Button>
                                            <Button onClick={handleCloudReset} icon={<ReloadOutlined />}>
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
                        {cloudSelectedRows.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                                <Space>
                                    <Button icon={<ExportOutlined />}>
                                        导出{cloudSelectedRows.length > 0 ? `(${cloudSelectedRows.length})` : ''}
                                    </Button>
                                    <Button icon={<DeleteOutlined />} onClick={() => setCloudSelectedRows([])}>
                                        清空{cloudSelectedRows.length > 0 ? `(${cloudSelectedRows.length})` : ''}
                                    </Button>
                                </Space>
                            </div>
                        )}
                        <Table
                            columns={[
                                {
                                    title: '最近外联时间',
                                    dataIndex: 'lastExternalTime',
                                    width: 180,
                                    sorter: (a: CloudHitLog, b: CloudHitLog) => dayjs(a.lastExternalTime).unix() - dayjs(b.lastExternalTime).unix(),
                                },
                                {
                                    title: '告警分级',
                                    dataIndex: 'threatLevel',
                                    width: 120,
                                    sorter: (a: CloudHitLog, b: CloudHitLog) => {
                                        const levelOrder: { [key: string]: number } = { '高危': 3, '中危': 2, '低危': 1 };
                                        return (levelOrder[a.threatLevel] || 0) - (levelOrder[b.threatLevel] || 0);
                                    },
                                    render: (text: string) => {
                                        const levelConfig = {
                                            '高危': { color: '#f5222d', label: '高' },
                                            '中危': { color: '#faad14', label: '中' },
                                            '低危': { color: '#52c41a', label: '低' },
                                        };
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
                                    dataIndex: 'targetType',
                                    width: 200,
                                },
                                {
                                    title: '受控主机',
                                    dataIndex: 'controlledHost',
                                    width: 280,
                                    render: (ip: string) => (
                                        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                            <Button
                                                type="link"
                                                style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                                                icon={favoriteIps.includes(ip) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    addToFavorites(ip, 'attack');
                                                }}
                                            />
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                                                <Typography.Link onClick={() => navigate('/controlled-host')} copyable>
                                                    {ip}
                                                </Typography.Link>
                                                <Tag color="blue" style={{ whiteSpace: 'nowrap' }}>内部资产</Tag>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    title: '外联目标',
                                    dataIndex: 'externalTarget',
                                    width: 250,
                                    ellipsis: true,
                                    render: (text: string) => (
                                        <Typography.Link
                                            copyable
                                            style={{ width: 230 }}
                                            ellipsis
                                            onClick={() => navigate(`/external-target-analysis?target=${encodeURIComponent(text)}`)}
                                        >
                                            {text}
                                        </Typography.Link>
                                    )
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
                                    title: '外联次数',
                                    dataIndex: 'externalCount',
                                    width: 100,
                                    sorter: (a: CloudHitLog, b: CloudHitLog) => a.externalCount - b.externalCount,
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
                                    title: '告警分类',
                                    dataIndex: 'alertLevel',
                                    width: 100,
                                    render: (text: string) => (
                                        <Tag color="geekblue" bordered={false}>{text}</Tag>
                                    )
                                },
                                {
                                    title: '命中类型',
                                    dataIndex: 'hitType',
                                    width: 120,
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
                                                setSelectedLog({
                                                    ...record,
                                                    intelHitSource: '云端命中',
                                                });
                                            }}
                                            style={{ padding: '4px 8px' }}
                                        >
                                            详情
                                        </Button>
                                    ),
                                }
                            ]}
                            dataSource={filteredCloudData}
                            rowSelection={{
                                selectedRowKeys: cloudSelectedRows.map(row => row.key),
                                onChange: (_, rows) => setCloudSelectedRows(rows),
                                columnWidth: 50,
                            }}
                            scroll={{ x: 1800 }}
                            pagination={{
                                total: filteredCloudData.length,
                                pageSize: 10,
                                showSizeChanger: true,
                                showQuickJumper: true,
                                showTotal: (total) => `共 ${total} 条记录`,
                            }}
                        />
                    </>
                )}
            </Card>

            {/* 添加 IP收藏夹抽屉组件 */}
            <Drawer
                title="IP收藏夹"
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
                                <Tag color="blue">{text}</Tag>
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

            {/* 详情页抽屉组件 */}
            <Drawer
                title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>外联日志详情</Typography.Title>
                    </div>
                }
                placement="right"
                width="clamp(900px, 50%, 100%)"
                onClose={() => setSelectedLog(null)}
                open={!!selectedLog}
            >
                <Tabs
                    items={[
                        {
                            key: 'logInfo',
                            label: '日志信息',
                            children: (
                                <Space direction="vertical" style={{ width: '100%' }} size="large">
                                    <Card title="告警信息详情">
                                        <ExternalPathVisualization
                                            attackerInfo={{
                                                ip: selectedLog?.controlledHost || '',
                                                ...(selectedLog?.intelHitSource !== '云端命中' && { dataExfiltration: '32MB' }),
                                                tags: selectedLog?.tags,
                                                intelTime: selectedLog?.time,
                                                threatLevel: selectedLog?.threatLevel
                                            }}
                                            victimInfo={{
                                                ip: selectedLog?.destinationIp || selectedLog?.nextHopDns || '',
                                                isForeign: true,
                                                ...(selectedLog?.intelHitSource !== '云端命中' && {
                                                    aptGroup: '摩诃草',
                                                    survivalStatus: '活跃',
                                                }),
                                            }}
                                            action={selectedLog?.action}
                                        />
                                    </Card>

                                    {selectedLog?.intelHitSource !== '云端命中' && (
                                    <Card title="外联地址">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Tag 
                                                    color={getProtocolColor(selectedLog?.requestInfo?.protocol || '')}
                                                    bordered={false}
                                                >
                                                    {selectedLog?.requestInfo?.protocol?.toUpperCase() || 'UNKNOWN'}
                                                </Tag>
                                                {!['dns', 'tcp', 'udp'].includes(selectedLog?.requestInfo?.protocol || '') && selectedLog?.requestInfo?.method && (
                                                    <Tag color="green" bordered={false}>
                                                        {selectedLog?.requestInfo?.method}
                                                    </Tag>
                                                )}
                                                <Typography.Text copyable>
                                                    {selectedLog?.requestInfo?.url || selectedLog?.externalDomain || ''}
                                                </Typography.Text>
                                                {!['dns', 'tcp', 'udp'].includes(selectedLog?.requestInfo?.protocol || '') && selectedLog?.responseInfo?.statusCode && (
                                                    <Tag color="gold" bordered={false}>
                                                        {selectedLog.responseInfo.statusCode}
                                                    </Tag>
                                                )}
                                            </div>
                                            {selectedLog?.intelHitSource !== '云端命中' && !['tcp', 'udp'].includes(selectedLog?.requestInfo?.protocol || '') && selectedPermissions.includes('pacp_retention') && (
                                                <Button type="link">下载PCAP包</Button>
                                            )}
                                        </div>
                                    </Card>
                                    )}

                                    {/* 云端命中时显示汇总数据表格 */}
                                    {selectedLog?.intelHitSource === '云端命中' && (
                                        <Card title="汇总数据">
                                            <Table
                                                dataSource={[
                                                    {
                                                        key: '1',
                                                        alertTime: selectedLog?.time || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                                                        controlledHost: selectedLog?.controlledHost || '',
                                                        destinationIp: selectedLog?.destinationIp || selectedLog?.nextHopDns || '',
                                                        externalDomain: selectedLog?.externalDomain || '-',
                                                        targetType: selectedLog?.targetType || '-'
                                                    }
                                                ]}
                                                columns={[
                                                    {
                                                        title: '告警时间',
                                                        dataIndex: 'alertTime',
                                                        key: 'alertTime',
                                                        width: 180,
                                                    },
                                                    {
                                                        title: '受控主机',
                                                        dataIndex: 'controlledHost',
                                                        key: 'controlledHost',
                                                        width: 150,
                                                    },
                                                    {
                                                        title: '目的IP',
                                                        dataIndex: 'destinationIp',
                                                        key: 'destinationIp',
                                                        width: 150,
                                                    },
                                                    {
                                                        title: '外联域名/URL',
                                                        dataIndex: 'externalDomain',
                                                        key: 'externalDomain',
                                                        ellipsis: true,
                                                    },
                                                    {
                                                        title: '威胁类型',
                                                        dataIndex: 'targetType',
                                                        key: 'targetType',
                                                        width: 120,
                                                    }
                                                ]}
                                                pagination={false}
                                                size="small"
                                            />
                                        </Card>
                                    )}

                                    {/* 云端命中时只显示告警信息详情，不显示其他卡片 */}
                                    {selectedLog?.intelHitSource !== '云端命中' && (
                                        <>
                                            {selectedLog?.requestInfo?.protocol === 'dns' && (
                                                <Card title="DNS响应">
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
                                                </Card>
                                            )}

                                            {selectedLog?.requestInfo?.protocol === 'tls' && (
                                                <Card title="SNI扩展信息">
                                                    <Descriptions bordered column={1} size="small">
                                                        <Descriptions.Item label="服务器名称列表长度">32</Descriptions.Item>
                                                        <Descriptions.Item label="服务器名称类型">host_name (0)</Descriptions.Item>
                                                        <Descriptions.Item label="服务器名称长度">29</Descriptions.Item>
                                                        <Descriptions.Item label="服务器名称">v10.events.data.microsoft.com</Descriptions.Item>
                                                    </Descriptions>
                                                </Card>
                                            )}

                                            {selectedLog?.requestInfo?.protocol === 'http' && selectedLog?.requestInfo && (
                                                <Card title="请求信息">
                                                    <Tabs
                                                        items={[
                                                            {
                                                                key: 'headers',
                                                                label: '请求头',
                                                                children: (
                                                                    <Table
                                                                        columns={[
                                                                            { title: '名称', dataIndex: 'name', key: 'name', width: 200 },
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

                                            {selectedLog?.requestInfo?.protocol === 'http' && selectedLog?.responseInfo && (
                                                <Card title="响应信息">
                                                    <Tabs
                                                        items={[
                                                            {
                                                                key: 'headers',
                                                                label: '响应头',
                                                                children: (
                                                                    <Table
                                                                        columns={[
                                                                            { title: '名称', dataIndex: 'name', key: 'name', width: 200 },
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
                                        </>
                                    )}
                                </Space>
                            ),
                        },
                        {
                            key: 'ipTrace',
                            label: '外联溯源',
                            children: (
                                <Space direction="vertical" style={{ width: '100%' }} size="large">
                                    {/* 威胁情报详情卡片 */}
                                    <Card styles={{ body: { padding: '24px' } }}>
                                        <Row gutter={[24, 24]} align="middle">
                                            <Col span={4}>
                                                <img
                                                    src="/images/ThreatOut.png"
                                                    alt="威胁分数"
                                                    style={{ width: '100%' }}
                                                />
                                            </Col>
                                            <Col span={20}>
                                                <Row gutter={[0, 16]}>
                                                    <Col span={24}>
                                                        <div style={{ marginBottom: 8 }}>
                                                            <Row justify="space-between" align="middle">
                                                                <Col>
                                                                    <Space size={36} align="center">
                                                                        <Space align="center">
                                                                            <span style={{ fontSize: 24, fontWeight: 500, display: 'flex', alignItems: 'center' }}>
                                                                                {selectedLog?.destinationIp || '192.168.1.100'}
                                                                                <CopyOutlined
                                                                                    style={{ cursor: 'pointer', color: '#1890ff', fontSize: 14, marginLeft: 8 }}
                                                                                    onClick={() => {
                                                                                        navigator.clipboard.writeText(selectedLog?.destinationIp || '192.168.1.100');
                                                                                        message.success('IP已复制到剪贴板');
                                                                                    }}
                                                                                />
                                                                            </span>
                                                                        </Space>
                                                                    </Space>
                                                                </Col>
                                                                <Col>
                                                                    <Button>
                                                                        误报反馈
                                                                    </Button>
                                                                </Col>
                                                            </Row>
                                                        </div>
                                                        <Space size={8} wrap>
                                                            <Tag color="blue">SQL注入</Tag>
                                                            <Tag color="blue">XSS攻击</Tag>
                                                            <Tag color="blue">DDoS攻击</Tag>
                                                            <Tag color="blue">暴力破解</Tag>
                                                        </Space>
                                                    </Col>
                                                    <Col span={24}>
                                                        <Row gutter={0}>
                                                            <Col span={8}>
                                                                <div style={{
                                                                    width: '100%',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'flex-start'
                                                                }}>
                                                                    <div style={{
                                                                        width: 32,
                                                                        height: 32,
                                                                        borderRadius: '50%',
                                                                        backgroundColor: '#1890ff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        marginRight: 8
                                                                    }}>
                                                                        <GlobalOutlined style={{ color: '#fff', fontSize: 16 }} />
                                                                    </div>
                                                                    <span style={{ color: '#999', marginRight: 8 }}>端口信息</span>
                                                                    <span style={{ color: '#1890ff', fontSize: 20, fontWeight: 500 }}>10</span>
                                                                </div>
                                                            </Col>
                                                            <Col span={8}>
                                                                <div style={{
                                                                    width: '100%',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'flex-start'
                                                                }}>
                                                                    <div style={{
                                                                        width: 32,
                                                                        height: 32,
                                                                        borderRadius: '50%',
                                                                        backgroundColor: '#1890ff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        marginRight: 8
                                                                    }}>
                                                                        <LinkOutlined style={{ color: '#fff', fontSize: 16 }} />
                                                                    </div>
                                                                    <span style={{ color: '#999', marginRight: 8 }}>同C段信息</span>
                                                                    <span style={{ color: '#1890ff', fontSize: 20, fontWeight: 500 }}>4</span>
                                                                </div>
                                                            </Col>
                                                            <Col span={8}>
                                                                <div style={{
                                                                    width: '100%',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'flex-start'
                                                                }}>
                                                                    <div style={{
                                                                        width: 32,
                                                                        height: 32,
                                                                        borderRadius: '50%',
                                                                        backgroundColor: '#1890ff',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        marginRight: 8
                                                                    }}>
                                                                        <ApiOutlined style={{ color: '#fff', fontSize: 16 }} />
                                                                    </div>
                                                                    <span style={{ color: '#999', marginRight: 8 }}>情报厂商</span>
                                                                    <span style={{ color: '#1890ff', fontSize: 20, fontWeight: 500 }}>8</span>
                                                                </div>
                                                            </Col>
                                                        </Row>
                                                    </Col>
                                                </Row>
                                            </Col>
                                        </Row>
                                        <div style={{
                                            height: '1px',
                                            background: '#f0f0f0',
                                            margin: '16px 0 8px 0'
                                        }} />
                                        <Row>
                                            <Col flex="1">
                                                <Row gutter={[0, 16]}>
                                                    <Col span={24}>
                                                        <div style={{ position: 'relative' }}>
                                                            {/* 左侧切换按钮 */}
                                                            <div
                                                                style={{
                                                                    position: 'absolute',
                                                                    left: -40,
                                                                    top: '50%',
                                                                    transform: 'translateY(-50%)',
                                                                    width: 32,
                                                                    height: 32,
                                                                    borderRadius: '50%',
                                                                    backgroundColor: '#fff',
                                                                    border: '1px solid #d9d9d9',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    cursor: 'pointer',
                                                                    zIndex: 10,
                                                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                                                    transition: 'all 0.3s'
                                                                }}
                                                                onMouseEnter={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '#f0f9ff';
                                                                    e.currentTarget.style.borderColor = '#1890ff';
                                                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(24, 144, 255, 0.15)';
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '#fff';
                                                                    e.currentTarget.style.borderColor = '#d9d9d9';
                                                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                                                                }}
                                                                onClick={() => {
                                                                    if (carouselRef.current) {
                                                                        carouselRef.current.prev();
                                                                    }
                                                                }}
                                                            >
                                                                <LeftOutlined style={{ fontSize: 14, color: '#666' }} />
                                                            </div>

                                                            {/* 右侧切换按钮 */}
                                                            <div
                                                                style={{
                                                                    position: 'absolute',
                                                                    right: -40,
                                                                    top: '50%',
                                                                    transform: 'translateY(-50%)',
                                                                    width: 32,
                                                                    height: 32,
                                                                    borderRadius: '50%',
                                                                    backgroundColor: '#fff',
                                                                    border: '1px solid #d9d9d9',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    cursor: 'pointer',
                                                                    zIndex: 10,
                                                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                                                                    transition: 'all 0.3s'
                                                                }}
                                                                onMouseEnter={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '#f0f9ff';
                                                                    e.currentTarget.style.borderColor = '#1890ff';
                                                                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(24, 144, 255, 0.15)';
                                                                }}
                                                                onMouseLeave={(e) => {
                                                                    e.currentTarget.style.backgroundColor = '#fff';
                                                                    e.currentTarget.style.borderColor = '#d9d9d9';
                                                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                                                                }}
                                                                onClick={() => {
                                                                    if (carouselRef.current) {
                                                                        carouselRef.current.next();
                                                                    }
                                                                }}
                                                            >
                                                                <RightOutlined style={{ fontSize: 14, color: '#666' }} />
                                                            </div>

                                                            {/* 厂商数据展示 */}
                                                            <div style={{ padding: '0 0px' }}>
                                                                <Carousel
                                                                    key={`vendor-carousel-${activeTraceTab}`}
                                                                    ref={carouselRef}
                                                                    dots={false}
                                                                    arrows={false}
                                                                    autoplay={false}
                                                                    style={{
                                                                        padding: '0 40px',
                                                                        willChange: 'transform',
                                                                        transform: 'translate3d(0, 0, 0)'
                                                                    }}
                                                                    slidesToShow={3}
                                                                    slidesToScroll={1}
                                                                    infinite={true}
                                                                    responsive={[
                                                                        {
                                                                            breakpoint: 1200,
                                                                            settings: {
                                                                                slidesToShow: 3,
                                                                                slidesToScroll: 1
                                                                            }
                                                                        },
                                                                        {
                                                                            breakpoint: 768,
                                                                            settings: {
                                                                                slidesToShow: 2,
                                                                                slidesToScroll: 1
                                                                            }
                                                                        }
                                                                    ]}
                                                                >
                                                                    {[
                                                                        { logo: '/images/华为.png', name: '华为威胁情报' },
                                                                        { logo: '/images/奇安信.png', name: '奇安信威胁情报' },
                                                                        { logo: '/images/腾讯.png', name: '腾讯威胁情报' },
                                                                        { logo: '/images/360.png', name: '360威胁情报' },
                                                                        { logo: '/images/阿里.png', name: '阿里云威胁情报' },
                                                                        { logo: '/images/绿盟.png', name: '绿盟威胁情报' },
                                                                        { logo: '/images/长亭.png', name: '长亭威胁情报' },
                                                                        { logo: '/images/知道创宇.png', name: '知道创宇威胁情报' }
                                                                    ].map((vendor, index) => (
                                                                        <div key={index} style={{ padding: '0 8px' }}>
                                                                            <div style={{
                                                                                padding: '8px 0',
                                                                                marginBottom: '8px',
                                                                                height: '40px',
                                                                                position: 'relative',
                                                                                overflow: 'hidden'
                                                                            }}>
                                                                                <div style={{
                                                                                    position: 'relative',
                                                                                    width: 'fit-content',
                                                                                    margin: '0 auto',
                                                                                    height: '40px',
                                                                                    lineHeight: '40px',
                                                                                    whiteSpace: 'nowrap'
                                                                                }}>
                                                                                    <div style={{
                                                                                        position: 'absolute',
                                                                                        right: '100%',
                                                                                        top: '47%',
                                                                                        transform: 'translateY(-50%)',
                                                                                        marginRight: '12px'
                                                                                    }}>
                                                                                        <img
                                                                                            src={vendor.logo}
                                                                                            alt={vendor.name}
                                                                                            style={{
                                                                                                width: 32,
                                                                                                height: 32
                                                                                            }}
                                                                                        />
                                                                                    </div>
                                                                                    <span style={{
                                                                                        fontSize: 16,
                                                                                        fontWeight: 500,
                                                                                        whiteSpace: 'nowrap',
                                                                                        display: 'inline-block'
                                                                                    }}>
                                                                                        {vendor.name}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                            <div>
                                                                                {[
                                                                                    {
                                                                                        label: '威胁等级', value: index === 0 ? <Tag color="red">高危</Tag> :
                                                                                            index === 1 ? <Tag color="green">低危</Tag> : <Tag color="orange">中危</Tag>
                                                                                    },
                                                                                    { label: '置信度', value: '高' },
                                                                                    { label: '威胁类型', value: '恶意代码下载' },
                                                                                    { label: '情报归属', value: '公有情报源' },
                                                                                    { label: '经纬度信息', value: '30.34324,343.3434' },
                                                                                    { label: '情报相关组织', value: index === 1 ? 'APT32' : 'Lazarus' },
                                                                                    { label: '关联病毒家族', value: 'Lockbit勒索病毒' },
                                                                                    { label: '入库时间', value: '2024-12-11 12:03:44' },
                                                                                    { label: '过期时间', value: '2024-12-31 11:22:31' }
                                                                                ].map((item, idx) => (
                                                                                    <div
                                                                                        key={idx}
                                                                                        style={{
                                                                                            padding: '12px 0',
                                                                                            borderBottom: idx !== 8 ? '1px solid #f0f0f0' : 'none',
                                                                                            textAlign: 'center'
                                                                                        }}
                                                                                    >
                                                                                        <div style={{
                                                                                            color: '#666',
                                                                                            marginBottom: '8px',
                                                                                            textAlign: 'center'
                                                                                        }}>{item.label}</div>
                                                                                        <div style={{
                                                                                            textAlign: 'center'
                                                                                        }}>{item.value}</div>
                                                                                    </div>
                                                                                ))}
                                                                            </div>
                                                                        </div>
                                                                    ))}
                                                                </Carousel>
                                                            </div>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            </Col>
                                        </Row>
                                    </Card>

                                    {/* 带tabs的卡片 */}
                                    <Card
                                        tabList={[
                                            { key: 'fingerprint', tab: '指纹信息' },
                                            { key: 'ports', tab: '端口信息' },
                                            { key: 'cSegment', tab: '同C段信息' }
                                        ]}
                                        activeTabKey={activeTraceTab}
                                        onTabChange={handleTraceTabChange}
                                    >
                                        <div>
                                            {tabContents[activeTraceTab as keyof typeof tabContents]}
                                        </div>
                                    </Card>
                                </Space>
                            ),
                        },
                        // 云端命中时不显示取证详情tab，需要KV联动权限
                        ...(selectedLog?.intelHitSource !== '云端命中' && selectedPermissions.includes('kv_linkage') ? [{
                            key: 'evidenceDetail',
                            label: '取证详情',
                            children: (
                                <Space direction="vertical" style={{ width: '100%' }} size="large">
                                    {selectedLog?.tag === 'KV联动' ? (
                                        <>
                                            <Card title={
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>取证分析</span>
                                                    <Button icon={<DownloadOutlined />}>下载报告</Button>
                                                </div>
                                            }>
                                                <Row gutter={24} align="middle">
                                                    <Col span={4} style={{ paddingLeft: 0 }}>
                                                        <img src="/images/取证.png" alt="取证" style={{ width: '103%', objectFit: 'contain' }} />
                                                    </Col>
                                                    <Col span={20}>
                                                        <Descriptions column={1} size="small" layout="horizontal" bordered labelStyle={{ width: '120px', whiteSpace: 'nowrap' }}>
                                                            <Descriptions.Item label="受控主机">
                                                                {selectedLog?.controlledHost}
                                                            </Descriptions.Item>
                                                            <Descriptions.Item label="目标地址">
                                                                <Space>
                                                                    <span>{selectedLog?.destinationIp || selectedLog?.externalDomain}</span>
                                                                    <Tag color={selectedLog?.threatLevel === '高危' ? 'red' : selectedLog?.threatLevel === '中危' ? 'orange' : 'green'}>
                                                                        {selectedLog?.threatLevel}
                                                                    </Tag>
                                                                </Space>
                                                            </Descriptions.Item>
                                                            <Descriptions.Item label="威胁类型">
                                                                {selectedLog?.targetType}
                                                            </Descriptions.Item>
                                                            <Descriptions.Item label="取证配置">
                                                                {selectedLog?.hitConfig}
                                                            </Descriptions.Item>
                                                        </Descriptions>
                                                    </Col>
                                                </Row>
                                                <div style={{ marginTop: 16, padding: '8px 12px', background: '#f5f5f5', borderRadius: 4 }}>
                                                    <div>{getCoreConclusion(selectedLog)}</div>
                                                    <div style={{ marginTop: 8 }}>{getSuggestedAction(selectedLog)}</div>
                                                    <div style={{ marginTop: 8 }}>
                                                        <Typography.Text>
                                                            本次取证主机数量<span style={{ color: '#1890ff', fontWeight: 500 }}>2</span>个。
                                                        </Typography.Text>
                                                    </div>
                                                </div>
                                            </Card>
                                            <EvidenceFlowReactFlow />
                                        </>
                                    ) : <Empty description="暂无数据" />}
                                </Space>
                            ),
                        }] : []),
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
                    <Radio.Group
                        value={listType}
                        onChange={(e) => setListType(e.target.value)}
                        style={{ marginBottom: 16 }}
                    >
                        <Radio.Button value="black">黑名单</Radio.Button>
                        <Radio.Button value="white">白名单</Radio.Button>
                    </Radio.Group>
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

export default ExternalLogs;
