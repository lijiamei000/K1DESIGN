// 1. 引入
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Card, Table, Button, Space, Form, Row, Col, Modal, message, Typography, Tag, Drawer, Input, InputNumber, Radio, Empty, Tabs, Descriptions, Tooltip, Alert } from 'antd';
import { StarOutlined, StarFilled, SearchOutlined, ReloadOutlined, SaveOutlined, ExportOutlined, DeleteOutlined, DownloadOutlined, PlusOutlined, MinusOutlined, FullscreenOutlined, FullscreenExitOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';
import { RiAedFill, RiFocus2Line, RiProhibited2Line, RiQuestionLine } from '@remixicon/react';
import ExternalPathVisualization from '@/components/ExternalPathVisualization';
import ExternalTrendCard from '@/components/ExternalTrendCard';
import EvidenceFlowReactFlow from '@/components/EvidenceFlowReactFlow';
import { useNavigate } from 'react-router-dom';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';
import { ReactFlow, Background, Controls, ControlButton, Handle, Position, Node as FlowNode, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// 2. 类型定义
// 定义筛选条件的类型
interface FilterValues {
    quickSearch?: string;    // 快捷搜索
    threatLevel?: string;    // 风险级别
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
    threatLevel: string;       // 风险级别
    targetType: string;        // 威胁类型（显示用，取第一个）
    targetTypes: string[];     // 威胁类型数组（支持多个）
    controlledHost: string;    // 受控主机
    externalTarget: string;    // 外联目标（混合：域名/URL/IP）
    location: string;          // 归属地
    externalCount: number;     // 外联次数
    successCount: number;      // 成功次数
    attemptCount: number;      // 尝试次数
    action: string;            // 处理动作
    alertLevel: '线索' | '事件'; // 告警分类
    hitType: string;           // 命中类型
    hitVendors: string[];      // 命中厂商
    intelHitSource: string;    // 情报命中来源：智能聚合 或 云端命中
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
};

// 定义云端命中日志数据的接口
interface CloudHitLog {
    key: string;
    lastExternalTime: string;  // 最近外联时间
    threatLevel: string;       // 风险级别
    targetType: string;        // 威胁类型
    controlledHost: string;    // 受控主机
    assetGroup: string;        // 防护资产组
    externalTarget: string;    // 外联目标
    externalDomainOrUrl: string; // 外联域名/URL
    destinationIp: string;     // 目的IP
    externalPort: string;      // 外联端口
    protocol: string;          // 协议
    location: string;          // 归属地
    externalCount: number;     // 外联次数
    alertCount: number;        // 告警次数
    successCount: number;      // 成功次数
    attemptCount: number;      // 尝试次数
    action: string;            // 处理动作
    alertLevel: '线索' | '事件'; // 告警分类
    hitType: string;           // 命中类型
}

interface LocalAlertLog {
    key: string;
    alertTime: string;
    controlledHost: string;
    sourcePort: string;
    externalTarget: string;
    domainOrUrl: string;
    nextHopDns: string;
    destinationIp: string;
    destinationPort: string;
    threatType: string;
    threatLevel: string;
    hitType: string;
    action: string;
    raw: AttackLog;
}

interface LocalAlertFilterValues {
    quickSearch?: string;
    controlledHost?: string;
    sourcePort?: string;
    externalTarget?: string;
    domainOrUrl?: string;
    destinationIp?: string;
    destinationPort?: string;
    threatType?: string;
    threatLevel?: string;
    action?: string;
    hitType?: string;
}

// 4. Mock数据和常量
// 威胁类型配置：包含攻击阶段和定义描述
interface ThreatTypeConfig {
    name: string;
    attackStage: string;  // 攻击阶段
    definition: string;   // 定义描述
}

const THREAT_TYPE_CONFIG: Record<string, ThreatTypeConfig> = {
    '带外交互回显地址': {
        name: '带外交互回显地址',
        attackStage: '攻击投递', // TODO: 待补充
        definition: '带外交互是指通过隐秘信道将敏感数据偷偷发送到外部服务器的行为，此类行为包含DnsLog、interactsh、IPFS等等，可用于匿名托管规避审查、盲注回显利用、隐蔽信道、存活检测等场景', // TODO: 待补充
    },
    '社工钓鱼-木马投递类': {
        name: '社工钓鱼-木马投递类',
        attackStage: '攻击投递', // TODO: 待补充
        definition: '通过伪造软件下载站、广告推广页、二维码引导页或假客服沟通渠道等方式，使用户误以为是正常软件下载或技术支持，从而引导其下载带有远控木马、广告投递器或勒索软件的恶意程序。', // TODO: 待补充
    },
    '社工钓鱼-凭据窃取类': {
        name: '社工钓鱼-凭据窃取类',
        attackStage: '攻击投递', // TODO: 待补充
        definition: '伪造或篡改知名品牌、机构、银行、邮箱或云服务登录页，以获取用户敏感凭据（账号、口令、Token、银行卡号等）', // TODO: 待补充
    },
    '社工钓鱼-网络探针类': {
        name: '社工钓鱼-网络探针类',
        attackStage: '攻击投递', // TODO: 待补充
        definition: '内嵌于钓鱼页面或被入侵正常网站中的探针URL，用于记录访客浏览器指纹、IP地址、User-Agent 等信息，从而筛选目标访客进行精准攻击或社工跟进。', // TODO: 待补充
    },
    '远控木马': {
        name: '远控木马',
        attackStage: '远控与植入后利用类', // TODO: 待补充
        definition: '远控木马部署及运行过程中所访问的服务器地址，第三方公共服务需具体到URL级。', // TODO: 待补充
    },
    '勒索软件': {
        name: '勒索软件',
        attackStage: '远控与植入后利用类', // TODO: 待补充
        definition: '勒索病毒的数据上报或密钥分发服务端地址', // TODO: 待补充
    },
    '僵尸网络': {
        name: '僵尸网络',
        attackStage: '远控与植入后利用类', // TODO: 待补充
        definition: '僵尸主机与控制域名交互的C&C或命令节点', // TODO: 待补充
    },
    '矿池': {
        name: '矿池',
        attackStage: '远控与植入后利用类', // TODO: 待补充
        definition: '挖矿木马远控C2控制端地址或连接挖矿节点地址', // TODO: 待补充
    },
    '网络蠕虫': {
        name: '网络蠕虫',
        attackStage: '远控与植入后利用类', // TODO: 待补充
        definition: '具有扩散与自感染能力的木马远控C2控制端地址', // TODO: 待补充
    },
    '远程控制软件': {
        name: '远程控制软件',
        attackStage: '可疑服务/灰色用途类', // TODO: 待补充
        definition: '包括面向正常远程桌面/运维/协助用途的、可能被攻击者滥用的远程控制软件（商用/开源）的关键通信节点地址。', // TODO: 待补充
    },
    '内网穿透/远程接入软件': {
        name: '内网穿透/远程接入软件',
        attackStage: '可疑服务/灰色用途类', // TODO: 待补充
        definition: '用于穿透防火墙、建立外部访问通道的地址。如：ZeroTier等软件', // TODO: 待补充
    },
    '翻墙代理地址': {
        name: '翻墙代理地址',
        attackStage: '可疑服务/灰色用途类', // TODO: 待补充
        definition: '被滥用的公共代理出口地址', // TODO: 待补充
    },
    '潜在有害应用程序': {
        name: '潜在有害应用程序',
        attackStage: '可疑服务/灰色用途类', // TODO: 待补充
        definition: '有广告推广、劫持流量、静默安装、锁定主页、数据收集等流氓行为的程序所回连的地址', // TODO: 待补充
    },
    '潜在有害程序站点': {
        name: '潜在有害程序站点',
        attackStage: '可疑服务/灰色用途类', // TODO: 待补充
        definition: '托管含下载引流、恶意脚本的域名', // TODO: 待补充
    },
};

// 威胁类型列表（14种）
const TARGET_TYPES = Object.keys(THREAT_TYPE_CONFIG);

// 渲染带有 Tooltip 的威胁类型 Tag
const renderThreatTypeTag = (type: string, key?: number | string) => {
    const config = THREAT_TYPE_CONFIG[type];
    const tooltipContent = config ? (
        <div style={{ width: '100%' }}>
            {/* 标题 */}
            <div style={{
                fontWeight: 600,
                fontSize: 14,
                marginBottom: 12,
                paddingBottom: 8,
                borderBottom: '1px solid rgba(255, 255, 255, 0.15)'
            }}>
                {type}
            </div>
            {/* 攻击阶段 */}
            <div style={{ marginBottom: 10 }}>
                <div style={{
                    color: 'rgba(255, 255, 255, 0.65)',
                    fontSize: 12,
                    marginBottom: 4
                }}>
                    攻击阶段
                </div>
                <div style={{
                    fontSize: 13,
                    color: '#fff',
                    wordBreak: 'break-word'
                }}>
                    {config.attackStage || '暂无'}
                </div>
            </div>
            {/* 定义 */}
            <div>
                <div style={{
                    color: 'rgba(255, 255, 255, 0.65)',
                    fontSize: 12,
                    marginBottom: 4
                }}>
                    定义
                </div>
                <div style={{
                    fontSize: 13,
                    color: '#fff',
                    lineHeight: 1.5,
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-wrap'
                }}>
                    {config.definition || '暂无'}
                </div>
            </div>
        </div>
    ) : null;

    return (
        <Tooltip
            key={key}
            title={tooltipContent}
            placement="top"
            overlayStyle={{ maxWidth: 400 }}
            overlayInnerStyle={{ padding: '12px 16px', maxWidth: 400 }}
        >
            <Tag color="geekblue" bordered={false} style={{ cursor: 'pointer' }}>
                {type}
            </Tag>
        </Tooltip>
    );
};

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
    intelTypes: TARGET_TYPES,
    threatLevels: ['高', '中', '低'],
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
        // 智能聚合tab的数据固定为智能聚合
        const intelHitSource = '智能聚合';

        let hitType = getRandomItem(hitTypes);
        let protocol;

        // 智能聚合的协议逻辑
        if (hitType === 'IP情报') {
            protocol = getRandomItem(['tcp', 'udp']);
        } else { // URL情报 or 域名情报
            protocol = getRandomItem(['http', 'tls', 'dns']);
        }

        if (protocol === 'tls') {
            hitType = '域名情报';
        }

        const externalTarget = getExternalTarget(hitType);

        // 随机生成1-3个威胁类型
        const targetTypeCount = getRandomNumber(1, 3);
        const shuffledTypes = [...targetTypes].sort(() => Math.random() - 0.5);
        const selectedTargetTypes = shuffledTypes.slice(0, targetTypeCount);

        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(getRandomNumber(0, 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
            threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
            targetType: selectedTargetTypes[0],
            targetTypes: selectedTargetTypes,
            controlledHost: getRandomIp(),
            externalTarget: externalTarget,
            location: getRandomItem(MOCK_DATA_CONFIG.locations),
            externalCount: getRandomNumber(1, 500),
            // 外联结果：40% 成功，40% 尝试，20% 未知
            ...(() => {
                const rand = Math.random();
                if (rand < 0.4) {
                    return { successCount: getRandomNumber(1, 50), attemptCount: 0 };
                } else if (rand < 0.8) {
                    return { successCount: 0, attemptCount: getRandomNumber(1, 50) };
                } else {
                    return { successCount: 0, attemptCount: 0 };
                }
            })(),
            action: getRandomItem(MOCK_DATA_CONFIG.actions),
            alertLevel: getRandomItem(['线索', '事件']) as '线索' | '事件',
            hitType: hitType,
            // 随机生成1-4个命中厂商
            hitVendors: (() => {
                const vendors = ['奇安信', '腾讯', '360', '华为', '阿里云', '绿盟', '知道创宇'];
                const count = getRandomNumber(1, 4);
                const shuffled = [...vendors].sort(() => Math.random() - 0.5);
                return shuffled.slice(0, count);
            })(),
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
        const protocol = getRandomItem(['HTTP', 'HTTPS', 'DNS', 'TLS', 'TCP', 'UDP']);
        const externalTarget = getExternalTarget(hitType);
        const destinationIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(externalTarget) ? externalTarget : getRandomIp();
        const externalPort = protocol === 'HTTPS' || protocol === 'TLS'
            ? '443'
            : protocol === 'HTTP'
                ? '80'
                : protocol === 'DNS'
                    ? '53'
                    : String(getRandomNumber(1024, 65535));
        const alertCount = getRandomNumber(1, 100);
        return {
            key: String(index + 1),
            lastExternalTime: dayjs().subtract(getRandomNumber(0, 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
            threatLevel: getRandomItem(MOCK_DATA_CONFIG.threatLevels),
            targetType: getRandomItem(TARGET_TYPES),
            controlledHost: getRandomIp(),
            assetGroup: getRandomItem(['核心业务组', '办公终端组', '生产业务组', '服务器组']),
            externalTarget,
            externalDomainOrUrl: externalTarget,
            destinationIp,
            externalPort,
            protocol,
            location: getRandomItem(MOCK_DATA_CONFIG.locations),
            externalCount: alertCount,
            alertCount,
            // 外联结果：40% 成功，40% 尝试，20% 未知
            ...(() => {
                const rand = Math.random();
                if (rand < 0.4) {
                    return { successCount: getRandomNumber(1, 30), attemptCount: 0 };
                } else if (rand < 0.8) {
                    return { successCount: 0, attemptCount: getRandomNumber(1, 30) };
                } else {
                    return { successCount: 0, attemptCount: 0 };
                }
            })(),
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
    const [activeLogTab, setActiveLogTab] = useState<'intelligence' | 'local' | 'cloud'>('intelligence');
    const [localForm] = Form.useForm();
    const [localFilterValues, setLocalFilterValues] = useState<LocalAlertFilterValues>({});
    const [localSelectedRows, setLocalSelectedRows] = useState<any[]>([]);
    const [cloudFilterValues, setCloudFilterValues] = useState<Record<string, any>>({});
    const [cloudForm] = Form.useForm();
    const [cloudSelectedRows, setCloudSelectedRows] = useState<any[]>([]);

    // 威胁类型展开状态
    const [expandedTargetTypes, setExpandedTargetTypes] = useState<Set<string>>(new Set());

    // 命中厂商展开状态
    const [expandedHitVendors, setExpandedHitVendors] = useState<Set<string>>(new Set());

    // 日志详情中命中厂商展开状态
    const [expandedDetailHitVendors, setExpandedDetailHitVendors] = useState<Set<string>>(new Set());

    // 外联次数范围状态
    const [, setExternalCountRange] = useState<{ min: number | null; max: number | null }>({ min: null, max: null });

    // 外联证据链展开状态
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['current-external', 'other-externals']));

    // 全屏状态
    const [fullscreenModal, setFullscreenModal] = useState<{ open: boolean }>({
        open: false
    });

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

    // 生成外联证据链 ReactFlow 节点和边
    const getFlowData = useCallback(() => {
        const nodes: FlowNode[] = [];
        const edges: Edge[] = [];

        const nodeSpacing = 100;
        const infoNodeSpacing = 150;
        const vendorNodeSpacing = 120; // 厂商节点间距更大

        // 第一层：受控主机IP
        const controlledHost = selectedLog?.controlledHost || '未知主机';

        // 外联情报厂商数据
        const intelVendors = [
            { name: '奇安信', hit: true, reviewed: true },
            { name: '腾讯', hit: true, reviewed: false },
            { name: '360', hit: false, reviewed: false },
            { name: '华为', hit: true, reviewed: true },
            { name: '阿里云', hit: false, reviewed: false },
            { name: '绿盟', hit: true, reviewed: false },
            { name: '知道创宇', hit: true, reviewed: true },
        ];

        // 其他外联的目标数据
        const otherTargets = [
            { target: 'suspicious.io', count: 3 },
            { target: '103.21.45.67', count: 2 },
            { target: 'tracker.xyz/api', count: 4 },
        ];

        // 计算本次外联分支的高度
        let currentExternalHeight = 0;
        if (expandedNodes.has('current-external')) {
            if (expandedNodes.has('current-target')) {
                if (expandedNodes.has('current-threat-type')) {
                    // 第五层有2个节点
                    let layer5Height = infoNodeSpacing;

                    // 如果情报命中情况展开，需要额外的空间容纳7个厂商
                    if (expandedNodes.has('current-intel-hit')) {
                        layer5Height = Math.max(layer5Height, 6 * vendorNodeSpacing);
                    }

                    // 如果外联行为展开，需要额外的空间容纳3个节点
                    if (expandedNodes.has('current-external-behavior')) {
                        layer5Height = Math.max(layer5Height, 2 * nodeSpacing);
                    }

                    currentExternalHeight = layer5Height;
                } else {
                    currentExternalHeight = 0;
                }
            } else {
                currentExternalHeight = 0;
            }
        }

        // 第二层位置计算
        const currentExternalY = 100;
        const otherExternalsY = currentExternalY + Math.max(currentExternalHeight, 100) + 150;
        const controlledHostY = (currentExternalY + otherExternalsY) / 2;

        // 第一层：受控主机
        nodes.push({
            id: 'controlled-host',
            type: 'expandable',
            position: { x: 50, y: controlledHostY },
            data: {
                label: controlledHost,
                level: 0,
                isExpanded: false,
                children: [],
            },
        });

        // ===== 本次外联分支 =====
        nodes.push({
            id: 'current-external',
            type: 'expandable',
            position: { x: 300, y: currentExternalY },
            data: {
                label: '本次外联',
                level: 1,
                isExpanded: expandedNodes.has('current-external'),
                children: [{ id: 'current' }],
                onToggle: () => toggleNode('current-external'),
            },
        });

        edges.push({
            id: 'e-host-current',
            source: 'controlled-host',
            target: 'current-external',
            type: 'smoothstep',
            animated: true,
        });

        // 本次外联展开：外联目标
        if (expandedNodes.has('current-external')) {
            const externalTarget = selectedLog?.externalTarget || '未知目标';
            const threatType = selectedLog?.targetType || '未知威胁类型';

            nodes.push({
                id: 'current-target',
                type: 'expandable',
                position: { x: 600, y: currentExternalY },
                data: {
                    label: externalTarget,
                    level: 2,
                    isExpanded: expandedNodes.has('current-target'),
                    children: [{ id: 'threat-type' }],
                    onToggle: () => toggleNode('current-target'),
                },
            });

            edges.push({
                id: 'e-current-target',
                source: 'current-external',
                target: 'current-target',
                type: 'smoothstep',
                animated: true,
            });

            // 外联目标展开：威胁类型
            if (expandedNodes.has('current-target')) {
                nodes.push({
                    id: 'current-threat-type',
                    type: 'expandable',
                    position: { x: 900, y: currentExternalY },
                    data: {
                        label: threatType,
                        level: 3,
                        isExpanded: expandedNodes.has('current-threat-type'),
                        children: [{ id: 'intel' }, { id: 'behavior' }],
                        onToggle: () => toggleNode('current-threat-type'),
                    },
                });

                edges.push({
                    id: 'e-target-threat',
                    source: 'current-target',
                    target: 'current-threat-type',
                    type: 'smoothstep',
                    animated: true,
                });

                // 威胁类型展开：情报命中情况 和 外联行为
                if (expandedNodes.has('current-threat-type')) {
                    const intelHitY = currentExternalY - infoNodeSpacing / 2;
                    const behaviorY = currentExternalY + infoNodeSpacing / 2;

                    // 情报命中情况节点
                    nodes.push({
                        id: 'current-intel-hit',
                        type: 'expandable',
                        position: { x: 1200, y: intelHitY },
                        data: {
                            label: '情报命中情况',
                            level: 4,
                            isExpanded: expandedNodes.has('current-intel-hit'),
                            children: intelVendors.map((_, i) => ({ id: `vendor-${i}` })),
                            onToggle: () => toggleNode('current-intel-hit'),
                        },
                    });

                    edges.push({
                        id: 'e-threat-intel',
                        source: 'current-threat-type',
                        target: 'current-intel-hit',
                        type: 'smoothstep',
                        animated: true,
                    });

                    // 情报命中情况展开：7个厂商
                    if (expandedNodes.has('current-intel-hit')) {
                        const vendorsStartY = intelHitY - (intelVendors.length - 1) * vendorNodeSpacing / 2;

                        intelVendors.forEach((vendor, index) => {
                            const vendorY = vendorsStartY + index * vendorNodeSpacing;
                            const vendorLabel = (
                                <div style={{ textAlign: 'left', minWidth: '180px' }}>
                                    <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                        {vendor.name}
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#666' }}>
                                        <div style={{ marginBottom: '4px' }}>命中：{vendor.hit ? '是' : '否'}</div>
                                        <div>二次研判：{vendor.reviewed ? '是' : '否'}</div>
                                    </div>
                                </div>
                            );

                            nodes.push({
                                id: `current-vendor-${index}`,
                                type: 'expandable',
                                position: { x: 1500, y: vendorY },
                                data: {
                                    label: vendorLabel,
                                    level: 5,
                                    isExpanded: false,
                                    children: [],
                                },
                            });

                            edges.push({
                                id: `e-intel-vendor-${index}`,
                                source: 'current-intel-hit',
                                target: `current-vendor-${index}`,
                                type: 'smoothstep',
                                animated: true,
                            });
                        });
                    }

                    // 外联行为节点
                    nodes.push({
                        id: 'current-external-behavior',
                        type: 'expandable',
                        position: { x: 1200, y: behaviorY },
                        data: {
                            label: '外联行为',
                            level: 4,
                            isExpanded: expandedNodes.has('current-external-behavior'),
                            children: [{ id: 'count' }, { id: 'traffic' }, { id: 'duration' }],
                            onToggle: () => toggleNode('current-external-behavior'),
                        },
                    });

                    edges.push({
                        id: 'e-threat-behavior',
                        source: 'current-threat-type',
                        target: 'current-external-behavior',
                        type: 'smoothstep',
                        animated: true,
                    });

                    // 外联行为展开：3个固定节点
                    if (expandedNodes.has('current-external-behavior')) {
                        const behaviorStartY = behaviorY - nodeSpacing;

                        const behaviorData = [
                            { label: '外联次数', value: selectedLog?.externalCount || 0 },
                            { label: '外联流量', value: '32MB' },
                            { label: '持续时间', value: '2小时30分' },
                        ];

                        behaviorData.forEach((item, index) => {
                            const itemY = behaviorStartY + index * nodeSpacing;
                            const itemLabel = `${item.label}：${item.value}`;

                            nodes.push({
                                id: `current-behavior-${index}`,
                                type: 'expandable',
                                position: { x: 1500, y: itemY },
                                data: {
                                    label: itemLabel,
                                    level: 5,
                                    isExpanded: false,
                                    children: [],
                                },
                            });

                            edges.push({
                                id: `e-behavior-${index}`,
                                source: 'current-external-behavior',
                                target: `current-behavior-${index}`,
                                type: 'smoothstep',
                                animated: true,
                            });
                        });
                    }
                }
            }
        }

        // ===== 其他外联分支 =====
        nodes.push({
            id: 'other-externals',
            type: 'expandable',
            position: { x: 300, y: otherExternalsY },
            data: {
                label: '其他外联',
                level: 1,
                isExpanded: expandedNodes.has('other-externals'),
                children: [{ id: 'other1' }, { id: 'other2' }, { id: 'other3' }],
                onToggle: () => toggleNode('other-externals'),
            },
        });

        edges.push({
            id: 'e-host-other',
            source: 'controlled-host',
            target: 'other-externals',
            type: 'smoothstep',
            animated: true,
        });

        // 其他外联展开：多个目标
        if (expandedNodes.has('other-externals')) {
            let currentY = otherExternalsY;
            const targetStartYPositions: number[] = [];

            // 第一遍：计算每个目标分支需要的空间
            otherTargets.forEach((targetData, targetIndex) => {
                const targetNodeId = `other-target-${targetIndex}`;
                const isTargetExpanded = expandedNodes.has(targetNodeId);

                if (isTargetExpanded) {
                    const threatCount = targetData.count;
                    let maxThreatHeight = (threatCount - 1) * nodeSpacing;

                    // 检查每个威胁类型的展开状态
                    for (let i = 0; i < threatCount; i++) {
                        const threatNodeId = `${targetNodeId}-threat-${i}`;
                        if (expandedNodes.has(threatNodeId)) {
                            let threatHeight = infoNodeSpacing;

                            // 如果情报命中情况展开
                            if (expandedNodes.has(`${threatNodeId}-intel-hit`)) {
                                threatHeight = Math.max(threatHeight, 6 * vendorNodeSpacing);
                            }

                            // 如果外联行为展开
                            if (expandedNodes.has(`${threatNodeId}-external-behavior`)) {
                                threatHeight = Math.max(threatHeight, 2 * nodeSpacing);
                            }

                            maxThreatHeight = Math.max(maxThreatHeight, threatHeight);
                        }
                    }

                    targetStartYPositions.push(currentY - maxThreatHeight / 2);
                    currentY += maxThreatHeight + nodeSpacing;
                } else {
                    targetStartYPositions.push(currentY);
                    currentY += nodeSpacing;
                }
            });

            // 计算其他外联节点应该居中的位置
            const firstTargetY = targetStartYPositions[0];
            const lastTargetY = targetStartYPositions[targetStartYPositions.length - 1];
            const otherExternalsCenterY = (firstTargetY + lastTargetY) / 2;

            // 更新其他外联节点的位置
            const otherExternalsNode = nodes.find(n => n.id === 'other-externals');
            if (otherExternalsNode) {
                otherExternalsNode.position.y = otherExternalsCenterY;
            }

            // 第二遍：创建目标节点和子节点
            otherTargets.forEach((targetData, targetIndex) => {
                const targetNodeId = `other-target-${targetIndex}`;
                const targetY = targetStartYPositions[targetIndex];

                nodes.push({
                    id: targetNodeId,
                    type: 'expandable',
                    position: { x: 600, y: targetY },
                    data: {
                        label: `${targetData.target}（${targetData.count}）`,
                        level: 2,
                        isExpanded: expandedNodes.has(targetNodeId),
                        children: Array(targetData.count).fill({ id: 'threat' }),
                        onToggle: () => toggleNode(targetNodeId),
                    },
                });

                edges.push({
                    id: `e-other-${targetNodeId}`,
                    source: 'other-externals',
                    target: targetNodeId,
                    type: 'smoothstep',
                    animated: true,
                });

                // 目标展开：威胁类型
                if (expandedNodes.has(targetNodeId)) {
                    const threatCount = targetData.count;
                    const threatsStartY = targetY - (threatCount - 1) * nodeSpacing / 2;

                    const threatTypes = ['远控木马', '勒索软件', '僵尸网络', '矿池'];

                    for (let i = 0; i < threatCount; i++) {
                        const threatType = threatTypes[i % threatTypes.length];
                        const threatY = threatsStartY + i * nodeSpacing;
                        const threatNodeId = `${targetNodeId}-threat-${i}`;

                        nodes.push({
                            id: threatNodeId,
                            type: 'expandable',
                            position: { x: 900, y: threatY },
                            data: {
                                label: threatType,
                                level: 3,
                                isExpanded: expandedNodes.has(threatNodeId),
                                children: [{ id: 'intel' }, { id: 'behavior' }],
                                onToggle: () => toggleNode(threatNodeId),
                            },
                        });

                        edges.push({
                            id: `e-${targetNodeId}-${threatNodeId}`,
                            source: targetNodeId,
                            target: threatNodeId,
                            type: 'smoothstep',
                            animated: true,
                        });

                        // 威胁类型展开：情报命中情况 和 外联行为
                        if (expandedNodes.has(threatNodeId)) {
                            const intelHitY = threatY - infoNodeSpacing / 2;
                            const behaviorY = threatY + infoNodeSpacing / 2;

                            // 情报命中情况节点
                            nodes.push({
                                id: `${threatNodeId}-intel-hit`,
                                type: 'expandable',
                                position: { x: 1200, y: intelHitY },
                                data: {
                                    label: '情报命中情况',
                                    level: 4,
                                    isExpanded: expandedNodes.has(`${threatNodeId}-intel-hit`),
                                    children: intelVendors.map((_, idx) => ({ id: `vendor-${idx}` })),
                                    onToggle: () => toggleNode(`${threatNodeId}-intel-hit`),
                                },
                            });

                            edges.push({
                                id: `e-${threatNodeId}-intel`,
                                source: threatNodeId,
                                target: `${threatNodeId}-intel-hit`,
                                type: 'smoothstep',
                                animated: true,
                            });

                            // 情报命中情况展开：7个厂商
                            if (expandedNodes.has(`${threatNodeId}-intel-hit`)) {
                                const vendorsStartY = intelHitY - (intelVendors.length - 1) * vendorNodeSpacing / 2;

                                intelVendors.forEach((vendor, vendorIndex) => {
                                    const vendorY = vendorsStartY + vendorIndex * vendorNodeSpacing;
                                    const vendorLabel = (
                                        <div style={{ textAlign: 'left', minWidth: '180px' }}>
                                            <div style={{ fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #eee', paddingBottom: '4px' }}>
                                                {vendor.name}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#666' }}>
                                                <div style={{ marginBottom: '4px' }}>命中：{vendor.hit ? '是' : '否'}</div>
                                                <div>二次研判：{vendor.reviewed ? '是' : '否'}</div>
                                            </div>
                                        </div>
                                    );

                                    nodes.push({
                                        id: `${threatNodeId}-vendor-${vendorIndex}`,
                                        type: 'expandable',
                                        position: { x: 1500, y: vendorY },
                                        data: {
                                            label: vendorLabel,
                                            level: 5,
                                            isExpanded: false,
                                            children: [],
                                        },
                                    });

                                    edges.push({
                                        id: `e-${threatNodeId}-intel-vendor-${vendorIndex}`,
                                        source: `${threatNodeId}-intel-hit`,
                                        target: `${threatNodeId}-vendor-${vendorIndex}`,
                                        type: 'smoothstep',
                                        animated: true,
                                    });
                                });
                            }

                            // 外联行为节点
                            nodes.push({
                                id: `${threatNodeId}-external-behavior`,
                                type: 'expandable',
                                position: { x: 1200, y: behaviorY },
                                data: {
                                    label: '外联行为',
                                    level: 4,
                                    isExpanded: expandedNodes.has(`${threatNodeId}-external-behavior`),
                                    children: [{ id: 'count' }, { id: 'traffic' }, { id: 'duration' }],
                                    onToggle: () => toggleNode(`${threatNodeId}-external-behavior`),
                                },
                            });

                            edges.push({
                                id: `e-${threatNodeId}-behavior`,
                                source: threatNodeId,
                                target: `${threatNodeId}-external-behavior`,
                                type: 'smoothstep',
                                animated: true,
                            });

                            // 外联行为展开：3个固定节点
                            if (expandedNodes.has(`${threatNodeId}-external-behavior`)) {
                                const behaviorStartY = behaviorY - nodeSpacing;

                                const behaviorData = [
                                    { label: '外联次数', value: Math.floor(Math.random() * 100) + 1 },
                                    { label: '外联流量', value: `${Math.floor(Math.random() * 100)}MB` },
                                    { label: '持续时间', value: `${Math.floor(Math.random() * 5)}小时${Math.floor(Math.random() * 60)}分` },
                                ];

                                behaviorData.forEach((item, behaviorIndex) => {
                                    const itemY = behaviorStartY + behaviorIndex * nodeSpacing;
                                    const itemLabel = `${item.label}：${item.value}`;

                                    nodes.push({
                                        id: `${threatNodeId}-behavior-${behaviorIndex}`,
                                        type: 'expandable',
                                        position: { x: 1500, y: itemY },
                                        data: {
                                            label: itemLabel,
                                            level: 5,
                                            isExpanded: false,
                                            children: [],
                                        },
                                    });

                                    edges.push({
                                        id: `e-${threatNodeId}-behavior-${behaviorIndex}`,
                                        source: `${threatNodeId}-external-behavior`,
                                        target: `${threatNodeId}-behavior-${behaviorIndex}`,
                                        type: 'smoothstep',
                                        animated: true,
                                    });
                                });
                            }
                        }
                    }
                }
            });
        }

        return { nodes, edges };
    }, [expandedNodes, toggleNode, selectedLog]);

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

    const getTableColumns = (
        addToFavorites: (ip: string, type: 'attack' | 'target') => void,
        setSelectedLog: (log: any) => void
    ) => {
        const levelConfig = {
            '高': { color: '#f5222d', label: '高' },
            '中': { color: '#faad14', label: '中' },
            '低': { color: '#52c41a', label: '低' },
        };

        return [
            {
                title: '最近外联时间',
                dataIndex: 'lastExternalTime',
                width: 180,
                sorter: (a: AttackLog, b: AttackLog) => dayjs(a.lastExternalTime).unix() - dayjs(b.lastExternalTime).unix(),
            },
            {
                title: '风险级别',
                dataIndex: 'threatLevel',
                width: 120,
                sorter: (a: AttackLog, b: AttackLog) => {
                    const levelOrder: { [key: string]: number } = { '高': 3, '中': 2, '低': 1 };
                    return (levelOrder[a.threatLevel] || 0) - (levelOrder[b.threatLevel] || 0);
                },
                render: (text: string) => {
                    const config = levelConfig[text as keyof typeof levelConfig] || levelConfig['低'];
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
                dataIndex: 'targetTypes',
                width: 200,
                render: (targetTypes: string[], record: AttackLog) => {
                    if (!targetTypes || targetTypes.length === 0) {
                        return '-';
                    }

                    const isExpanded = expandedTargetTypes.has(record.key);

                    if (targetTypes.length === 1) {
                        return renderThreatTypeTag(targetTypes[0]);
                    }

                    if (!isExpanded) {
                        // 收起状态：显示第一个 + "+N"
                        return (
                            <Space size={4}>
                                {renderThreatTypeTag(targetTypes[0])}
                                <Tag
                                    color="geekblue"
                                    bordered={false}
                                    style={{
                                        borderRadius: '50%',
                                        width: '24px',
                                        height: '24px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: 0,
                                        cursor: 'pointer',
                                    }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setExpandedTargetTypes(prev => {
                                            const newSet = new Set(prev);
                                            newSet.add(record.key);
                                            return newSet;
                                        });
                                    }}
                                >
                                    +{targetTypes.length - 1}
                                </Tag>
                            </Space>
                        );
                    }

                    // 展开状态：显示全部 + "-"
                    return (
                        <Space size={4} wrap>
                            {targetTypes.map((type, index) => renderThreatTypeTag(type, index))}
                            <Tag
                                color="geekblue"
                                bordered={false}
                                style={{
                                    borderRadius: '50%',
                                    width: '24px',
                                    height: '24px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 0,
                                    cursor: 'pointer',
                                }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedTargetTypes(prev => {
                                        const newSet = new Set(prev);
                                        newSet.delete(record.key);
                                        return newSet;
                                    });
                                }}
                            >
                                -
                            </Tag>
                        </Space>
                    );
                },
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
                                <Tag color="blue" bordered={false} style={{ whiteSpace: 'nowrap' }}>内部资产</Tag>
                            </div>
                        </div>
                    );
                },
            },
            {
                title: (
                    <Space size={4}>
                        <span>外联目标</span>
                        <Tooltip title="命中的威胁情报">
                            <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                        </Tooltip>
                    </Space>
                ),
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
                title: '外联次数',
                dataIndex: 'externalCount',
                width: 100,
                sorter: (a: AttackLog, b: AttackLog) => a.externalCount - b.externalCount,
            },
            {
                title: (
                    <Space size={4}>
                        <span>外联结果</span>
                        <Tooltip title={
                            <div>
                                <div>失陷：检测到与目标地址已建立有效通信连接，存在数据交互行为。</div>
                                <div style={{ marginTop: 4 }}>尝试：检测到外联请求但未确认连接建立，可能被防护设备拦截。</div>
                                <div style={{ marginTop: 4 }}>未知：检测到外联意图，但因环境受限，无法确认请求是否送达或是否存在后续交互。</div>
                            </div>
                        }>
                            <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                        </Tooltip>
                    </Space>
                ),
                dataIndex: 'externalResult',
                width: 100,
                render: (_: any, record: AttackLog) => {
                    if (record.threatLevel === '高' || record.threatLevel === '高危') {
                        return (
                            <Tag color="magenta" bordered={false} icon={<RiFocus2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                失陷
                            </Tag>
                        );
                    } else if (record.threatLevel === '中' || record.threatLevel === '中危') {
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
                title: '命中厂商',
                dataIndex: 'hitVendors',
                width: 180,
                render: (vendors: string[], record: AttackLog) => {
                    if (!vendors || vendors.length === 0) {
                        return '-';
                    }

                    const isExpanded = expandedHitVendors.has(record.key);
                    const firstVendor = vendors[0];
                    const remainingCount = vendors.length - 1;

                    // 渲染单个厂商 Tag
                    const renderVendorTag = (vendor: string, isFirst: boolean, key?: number) => (
                        <Tag bordered={false} style={{ margin: 0, backgroundColor: '#f5f5f5' }} key={key}>
                            {isFirst && (
                                <>
                                    <svg width="0" height="0" style={{ position: 'absolute' }}>
                                        <defs>
                                            <linearGradient id="fireGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                                                <stop offset="0%" stopColor="#FF4500" />
                                                <stop offset="50%" stopColor="#FF6347" />
                                                <stop offset="100%" stopColor="#FFD700" />
                                            </linearGradient>
                                        </defs>
                                    </svg>
                                </>
                            )}
                            <span style={{ verticalAlign: 'middle' }}>{vendor}</span>
                        </Tag>
                    );

                    if (vendors.length === 1) {
                        return renderVendorTag(firstVendor, true);
                    }

                    if (!isExpanded) {
                        // 收起状态：显示第一个 + "+N"
                        return (
                            <Space size={4}>
                                {renderVendorTag(firstVendor, true)}
                                <Tag
                                    bordered={false}
                                    style={{
                                        margin: 0,
                                        cursor: 'pointer',
                                        borderRadius: '50%',
                                        width: '24px',
                                        height: '24px',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: 0,
                                        backgroundColor: '#f5f5f5',
                                    }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setExpandedHitVendors(prev => {
                                            const newSet = new Set(prev);
                                            newSet.add(record.key);
                                            return newSet;
                                        });
                                    }}
                                >
                                    +{remainingCount}
                                </Tag>
                            </Space>
                        );
                    }

                    // 展开状态：显示全部 + "-"
                    return (
                        <Space size={4} wrap>
                            {vendors.map((vendor, index) => renderVendorTag(vendor, index === 0, index))}
                            <Tag
                                bordered={false}
                                style={{
                                    margin: 0,
                                    cursor: 'pointer',
                                    borderRadius: '50%',
                                    width: '24px',
                                    height: '24px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 0,
                                    backgroundColor: '#f5f5f5',
                                }}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedHitVendors(prev => {
                                        const newSet = new Set(prev);
                                        newSet.delete(record.key);
                                        return newSet;
                                    });
                                }}
                            >
                                -
                            </Tag>
                        </Space>
                    );
                }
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

    // 在组件加载时生成一次数据并保存，默认按风险级别从高到低排序
    useEffect(() => {
        const levelOrder = { '高': 3, '中': 2, '低': 1 };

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
            const quick = cloudFilterValues.quickSearch?.toLowerCase();
            const matchQuickSearch = !quick ||
                item.controlledHost.toLowerCase().includes(quick) ||
                item.assetGroup.toLowerCase().includes(quick) ||
                item.externalDomainOrUrl.toLowerCase().includes(quick) ||
                item.destinationIp.toLowerCase().includes(quick) ||
                item.targetType.toLowerCase().includes(quick);
            const matchControlledHost = !cloudFilterValues.controlledHost ||
                item.controlledHost.toLowerCase().includes(cloudFilterValues.controlledHost.toLowerCase());
            const matchExternalDomainOrUrl = !cloudFilterValues.externalDomainOrUrl ||
                item.externalDomainOrUrl.toLowerCase().includes(cloudFilterValues.externalDomainOrUrl.toLowerCase());
            const matchDestinationIp = !cloudFilterValues.destinationIp ||
                item.destinationIp.toLowerCase().includes(cloudFilterValues.destinationIp.toLowerCase());
            const matchTargetType = !cloudFilterValues.targetType ||
                item.targetType.toLowerCase().includes(cloudFilterValues.targetType.toLowerCase());

            return matchQuickSearch && matchControlledHost && matchExternalDomainOrUrl && matchDestinationIp && matchTargetType;
        });
    }, [cloudHitData, cloudFilterValues]);

    const localAlertData = useMemo<LocalAlertLog[]>(() => {
        return mockData.map((item) => {
            const keyNum = Number(item.key) || 0;
            const sourcePort = String(10000 + (keyNum * 137) % 50000);
            const destinationPort = item.requestInfo?.protocol === 'https' || item.requestInfo?.protocol === 'tls'
                ? '443'
                : item.requestInfo?.protocol === 'http'
                    ? '80'
                    : item.requestInfo?.protocol === 'dns'
                        ? '53'
                        : String(1024 + (keyNum * 97) % 40000);

            const destinationIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(item.externalTarget)
                ? item.externalTarget
                : `203.0.113.${(keyNum % 200) + 10}`;

            return {
                key: item.key,
                alertTime: item.lastExternalTime,
                controlledHost: item.controlledHost,
                sourcePort,
                externalTarget: item.externalTarget,
                domainOrUrl: item.requestInfo?.url || item.externalTarget,
                nextHopDns: item.requestInfo?.dnsName || '-',
                destinationIp,
                destinationPort,
                threatType: item.targetType,
                threatLevel: item.threatLevel,
                hitType: item.hitType,
                action: item.action,
                raw: item,
            };
        });
    }, [mockData]);

    const filteredLocalAlertData = useMemo(() => {
        return localAlertData.filter((item) => {
            const controlledHostMatch = !localFilterValues.controlledHost ||
                item.controlledHost.toLowerCase().includes(localFilterValues.controlledHost.toLowerCase());

            const quick = localFilterValues.quickSearch?.toLowerCase();
            const quickSearchMatch = !quick ||
                item.controlledHost.toLowerCase().includes(quick) ||
                item.externalTarget.toLowerCase().includes(quick) ||
                item.domainOrUrl.toLowerCase().includes(quick) ||
                item.destinationIp.toLowerCase().includes(quick);

            const sourcePortMatch = !localFilterValues.sourcePort || item.sourcePort.includes(localFilterValues.sourcePort);
            const externalTargetMatch = !localFilterValues.externalTarget || item.externalTarget.toLowerCase().includes(localFilterValues.externalTarget.toLowerCase());
            const domainOrUrlMatch = !localFilterValues.domainOrUrl || item.domainOrUrl.toLowerCase().includes(localFilterValues.domainOrUrl.toLowerCase());
            const destinationIpMatch = !localFilterValues.destinationIp || item.destinationIp.toLowerCase().includes(localFilterValues.destinationIp.toLowerCase());
            const destinationPortMatch = !localFilterValues.destinationPort || item.destinationPort.includes(localFilterValues.destinationPort);
            const threatTypeMatch = !localFilterValues.threatType || item.threatType.toLowerCase().includes(localFilterValues.threatType.toLowerCase());
            const threatLevelMatch = !localFilterValues.threatLevel || item.threatLevel === localFilterValues.threatLevel;
            const actionMatch = !localFilterValues.action || item.action === localFilterValues.action;
            const hitTypeMatch = !localFilterValues.hitType || item.hitType === localFilterValues.hitType;

            return controlledHostMatch &&
                quickSearchMatch &&
                sourcePortMatch &&
                externalTargetMatch &&
                domainOrUrlMatch &&
                destinationIpMatch &&
                destinationPortMatch &&
                threatTypeMatch &&
                threatLevelMatch &&
                actionMatch &&
                hitTypeMatch;
        });
    }, [localAlertData, localFilterValues]);

    // 日志详情数据（缓存避免重新渲染时数据变化）
    const logDetailData = useMemo(() => {
        return Array.from({ length: 20 }, (_, index) => {
            // 外联结果：40% 失陷，40% 尝试，20% 未知
            const rand = Math.random();
            let successCount = 0;
            let attemptCount = 0;
            if (rand < 0.4) {
                successCount = Math.floor(Math.random() * 50) + 1;
            } else if (rand < 0.8) {
                attemptCount = Math.floor(Math.random() * 50) + 1;
            }
            // 随机生成1-4个命中厂商
            const allVendors = ['奇安信', '腾讯', '360', '华为', '阿里云', '绿盟', '知道创宇'];
            const vendorCount = Math.floor(Math.random() * 4) + 1;
            const shuffledVendors = [...allVendors].sort(() => Math.random() - 0.5);
            const hitVendors = shuffledVendors.slice(0, vendorCount);
            return {
                key: String(index + 1),
                alertTime: dayjs().subtract(Math.floor(Math.random() * 72), 'hour').format('YYYY-MM-DD HH:mm:ss'),
                threatLevel: ['高', '中', '低'][Math.floor(Math.random() * 3)],
                threatType: TARGET_TYPES[Math.floor(Math.random() * TARGET_TYPES.length)],
                sourcePort: String(Math.floor(Math.random() * 65535)),
                destPort: String(Math.floor(Math.random() * 65535)),
                domainOrUrl: selectedLog?.requestInfo?.url || selectedLog?.externalTarget || '-',
                nextHopDns: `dns${Math.floor(Math.random() * 10)}.example.com`,
                destIp: `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
                action: ['监控', '阻断'][Math.floor(Math.random() * 2)],
                successCount,
                attemptCount,
                protocol: ['http', 'https', 'dns', 'tls', 'tcp', 'udp'][Math.floor(Math.random() * 6)],
                hitVendors,
            };
        }).sort((a, b) => {
            const levelOrder: Record<string, number> = { '高': 3, '中': 2, '低': 1 };
            return (levelOrder[b.threatLevel] || 0) - (levelOrder[a.threatLevel] || 0);
        });
    }, [selectedLog]);

    // 云端命中筛选处理函数
    const handleCloudFilter = (values: Record<string, any>) => setCloudFilterValues(values);
    const handleCloudReset = () => {
        cloudForm.resetFields();
        setCloudFilterValues({});
    };
    const handleLocalFilter = (values: LocalAlertFilterValues) => setLocalFilterValues(values);
    const handleLocalReset = () => {
        localForm.resetFields();
        setLocalFilterValues({});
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

        if (threatLevel === '高') {
            suggestions.push(
                <div key="level-high" style={{ marginTop: suggestions.length > 0 ? 8 : 0 }}>
                    {'由于威胁等级为"'}
                    <Typography.Text style={highlightStyle}>高</Typography.Text>
                    {'"，强烈建议立即对受控主机 '}
                    <Typography.Text style={highlightStyle}>{controlledHost}</Typography.Text>
                    {' 进行网络隔离，并进行深入的终端取证分析。'}
                </div>
            );
        } else if (threatLevel === '中') {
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

    // 渲染函数
    const renderFilterForm = () => (
        <Form form={form} onFinish={handleFilter} style={{ marginBottom: 24 }}>
            <Row gutter={[16, 16]}>
                <Col span={6}>
                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="快捷搜索"
                            placeholder="请选择"
                        />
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
                    <Form.Item name="targetType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="威胁类型"
                            allowClear
                            placeholder="请选择威胁类型"
                            options={FILTER_OPTIONS.targetType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="受控主机"
                            placeholder="请输入受控主机"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="externalTarget" style={{ marginBottom: 0 }}>
                        <LabelInput
                            label="外联目标"
                            placeholder="请输入外联目标"
                            allowClear
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="hitVendor" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中厂商"
                            allowClear
                            placeholder="请选择命中厂商"
                            options={['奇安信', '腾讯', '360', '华为', '阿里云', '绿盟', '知道创宇'].map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6}>
                    <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                        <LabelSelect
                            label="命中类型"
                            allowClear
                            placeholder="请选择命中类型"
                            options={FILTER_OPTIONS.hitType.map(item => ({ label: item, value: item }))}
                        />
                    </Form.Item>
                </Col>
                <Col span={6} style={{ display: 'flex', alignItems: 'flex-end' }}>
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
                    { key: 'intelligence', tab: '智能聚合' },
                    { key: 'local', tab: '本地告警' },
                    { key: 'cloud', tab: '云端告警' },
                ]}
                activeTabKey={activeLogTab}
                onTabChange={(key) => setActiveLogTab(key as 'intelligence' | 'local' | 'cloud')}
                tabProps={{ size: 'large' }}
            >
                {activeLogTab === 'intelligence' ? (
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
                                <Alert
                                    message="所选数据将以原始日志格式导出"
                                    type="info"
                                    showIcon
                                    closable
                                    style={{ marginTop: 12 }}
                                />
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
                ) : activeLogTab === 'local' ? (
                    <>
                        <Form form={localForm} onFinish={handleLocalFilter} style={{ marginBottom: 24 }}>
                            <Row gutter={[16, 16]}>
                                <Col span={6}>
                                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="快捷搜索"
                                            placeholder="请选择"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="受控主机"
                                            placeholder="请输入受控主机"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="sourcePort" style={{ marginBottom: 0 }}>
                                        <LabelInput label="源端口" placeholder="请输入源端口" allowClear />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="externalTarget" style={{ marginBottom: 0 }}>
                                        <LabelInput label="外联目标" placeholder="请输入外联目标" allowClear />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="domainOrUrl" style={{ marginBottom: 0 }}>
                                        <LabelInput label="域名/URL" placeholder="请输入域名/URL" allowClear />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="destinationIp" style={{ marginBottom: 0 }}>
                                        <LabelInput label="目的IP" placeholder="请输入目的IP" allowClear />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="destinationPort" style={{ marginBottom: 0 }}>
                                        <LabelInput label="目的端口" placeholder="请输入目的端口" allowClear />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="threatType" style={{ marginBottom: 0 }}>
                                        <LabelInput label="威胁类型" placeholder="请输入威胁类型" allowClear />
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
                                    <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                                        <LabelSelect
                                            label="命中类型"
                                            allowClear
                                            placeholder="请选择命中类型"
                                            options={FILTER_OPTIONS.hitType.map(item => ({ label: item, value: item }))}
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6} style={{ display: 'flex', alignItems: 'flex-end' }}>
                                    <Form.Item style={{ marginBottom: 0 }}>
                                        <Space>
                                            <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                                搜索
                                            </Button>
                                            <Button onClick={handleLocalReset} icon={<ReloadOutlined />}>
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
                        {localSelectedRows.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                                <Space>
                                    <Button icon={<ExportOutlined />}>
                                        导出{localSelectedRows.length > 0 ? `(${localSelectedRows.length})` : ''}
                                    </Button>
                                    <Button icon={<DeleteOutlined />} onClick={() => setLocalSelectedRows([])}>
                                        清空{localSelectedRows.length > 0 ? `(${localSelectedRows.length})` : ''}
                                    </Button>
                                </Space>
                                <Alert
                                    message="所选数据将以原始日志格式导出"
                                    type="info"
                                    showIcon
                                    closable
                                    style={{ marginTop: 12 }}
                                />
                            </div>
                        )}
                        <Table
                            rowSelection={{
                                selectedRowKeys: localSelectedRows.map(row => row.key),
                                onChange: (_, rows) => setLocalSelectedRows(rows),
                                columnWidth: 50
                            }}
                            columns={[
                                {
                                    title: '告警时间',
                                    dataIndex: 'alertTime',
                                    key: 'alertTime',
                                    width: 180,
                                    sorter: (a: LocalAlertLog, b: LocalAlertLog) => dayjs(a.alertTime).unix() - dayjs(b.alertTime).unix(),
                                },
                                {
                                    title: '受控主机',
                                    dataIndex: 'controlledHost',
                                    key: 'controlledHost',
                                    width: 260,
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
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                                <Typography.Link onClick={() => navigate('/controlled-host')} copyable>
                                                    {ip}
                                                </Typography.Link>
                                                <Tag color="blue" bordered={false} style={{ whiteSpace: 'nowrap' }}>内部资产</Tag>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    title: '源端口',
                                    dataIndex: 'sourcePort',
                                    key: 'sourcePort',
                                    width: 100,
                                },
                                {
                                    title: (
                                        <Space size={4}>
                                            <span>外联目标</span>
                                            <Tooltip title="命中的威胁情报">
                                                <ExclamationCircleOutlined style={{ color: 'rgba(0, 0, 0, 0.45)', cursor: 'pointer' }} />
                                            </Tooltip>
                                        </Space>
                                    ),
                                    dataIndex: 'externalTarget',
                                    key: 'externalTarget',
                                    width: 240,
                                    ellipsis: true,
                                    render: (text: string) => (
                                        <Typography.Link
                                            copyable
                                            style={{ width: 220 }}
                                            ellipsis
                                            onClick={() => navigate(`/external-target-analysis?target=${encodeURIComponent(text)}`)}
                                        >
                                            {text}
                                        </Typography.Link>
                                    )
                                },
                                {
                                    title: '域名/URL',
                                    dataIndex: 'domainOrUrl',
                                    key: 'domainOrUrl',
                                    width: 260,
                                    ellipsis: true,
                                },
                                {
                                    title: '下一跳DNS',
                                    dataIndex: 'nextHopDns',
                                    key: 'nextHopDns',
                                    width: 180,
                                    ellipsis: true,
                                },
                                {
                                    title: '目的IP',
                                    dataIndex: 'destinationIp',
                                    key: 'destinationIp',
                                    width: 140,
                                },
                                {
                                    title: '目的端口',
                                    dataIndex: 'destinationPort',
                                    key: 'destinationPort',
                                    width: 100,
                                },
                                {
                                    title: '威胁类型',
                                    dataIndex: 'threatType',
                                    key: 'threatType',
                                    width: 180,
                                    render: (text: string) => <Tag color="geekblue" bordered={false}>{text}</Tag>,
                                },
                                {
                                    title: '威胁等级',
                                    dataIndex: 'threatLevel',
                                    key: 'threatLevel',
                                    width: 120,
                                    render: (text: string) => (
                                        <Tag color={text === '高' ? 'red' : text === '中' ? 'orange' : 'green'} bordered={false}>
                                            {text === '高' ? '高危' : text === '中' ? '中危' : '低危'}
                                        </Tag>
                                    ),
                                },
                                {
                                    title: '处理动作',
                                    dataIndex: 'action',
                                    key: 'action',
                                    width: 100,
                                },
                                {
                                    title: '命中类型',
                                    dataIndex: 'hitType',
                                    key: 'hitType',
                                    width: 120,
                                },
                                {
                                    title: '操作',
                                    key: 'operation',
                                    fixed: 'right' as const,
                                    width: 80,
                                    render: (_: any, record: LocalAlertLog) => (
                                        <Button
                                            type="link"
                                            onClick={() => {
                                                setSelectedLog({
                                                    ...record.raw,
                                                    intelHitSource: '本地告警',
                                                });
                                            }}
                                            style={{ padding: '4px 8px' }}
                                        >
                                            详情
                                        </Button>
                                    ),
                                },
                            ]}
                            dataSource={filteredLocalAlertData}
                            scroll={{ x: 2200 }}
                            pagination={{
                                total: filteredLocalAlertData.length,
                                pageSize: 10,
                                showSizeChanger: true,
                                showQuickJumper: true,
                                showTotal: (total) => `共 ${total} 条记录`,
                            }}
                            className="external-logs-table"
                        />
                    </>
                ) : (
                    <>
                        <Form form={cloudForm} onFinish={handleCloudFilter} style={{ marginBottom: 24 }}>
                            <Row gutter={[16, 16]}>
                                <Col span={6}>
                                    <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="快捷搜索"
                                            placeholder="请输入快捷搜索"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="受控主机"
                                            placeholder="请输入受控主机"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="externalDomainOrUrl" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="外联域名/URL"
                                            placeholder="请输入外联域名/URL"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="destinationIp" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="目的IP"
                                            placeholder="请输入目的IP"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
                                    <Form.Item name="targetType" style={{ marginBottom: 0 }}>
                                        <LabelInput
                                            label="威胁类型"
                                            placeholder="请输入威胁类型"
                                            allowClear
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={6}>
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
                                    title: '告警时间',
                                    dataIndex: 'lastExternalTime',
                                    width: 180,
                                    sorter: (a: CloudHitLog, b: CloudHitLog) => dayjs(a.lastExternalTime).unix() - dayjs(b.lastExternalTime).unix(),
                                },
                                {
                                    title: '受控主机',
                                    dataIndex: 'controlledHost',
                                    width: 320,
                                    render: (ip: string, record: CloudHitLog) => (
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
                                                <Tag color="blue" bordered={false} style={{ whiteSpace: 'nowrap' }}>{record.assetGroup || '内部资产'}</Tag>
                                            </div>
                                        </div>
                                    ),
                                },
                                {
                                    title: '外联域名/URL',
                                    dataIndex: 'externalDomainOrUrl',
                                    width: 280,
                                    ellipsis: true,
                                    render: (text: string) => (
                                        <Typography.Text copyable ellipsis style={{ width: 260 }}>
                                            {text}
                                        </Typography.Text>
                                    )
                                },
                                {
                                    title: '目的IP',
                                    dataIndex: 'destinationIp',
                                    width: 160,
                                },
                                {
                                    title: '外联端口',
                                    dataIndex: 'externalPort',
                                    width: 100,
                                },
                                {
                                    title: '威胁类型',
                                    dataIndex: 'targetType',
                                    width: 220,
                                    render: (text: string) => renderThreatTypeTag(text),
                                },
                                {
                                    title: '协议',
                                    dataIndex: 'protocol',
                                    width: 100,
                                    render: (text: string) => text,
                                },
                                {
                                    title: '告警次数',
                                    dataIndex: 'alertCount',
                                    width: 100,
                                    sorter: (a: CloudHitLog, b: CloudHitLog) => a.alertCount - b.alertCount,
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
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>外联告警</Typography.Title>
                    </div>
                }
                placement="right"
                width="clamp(1000px, 50%, 100%)"
                onClose={() => setSelectedLog(null)}
                open={!!selectedLog}
            >
                {selectedLog?.intelHitSource === '云端命中' && (
                    <Space direction="vertical" style={{ width: '100%' }} size="large">
                        <Card title="告警信息详情" styles={{ body: { padding: '24px 24px 18px' } }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16, position: 'relative' }}>
                                    <div
                                        style={{
                                            position: 'absolute',
                                            left: 92,
                                            right: 92,
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            borderTop: '2px dashed #d9e1ef',
                                            pointerEvents: 'none',
                                            zIndex: 0,
                                        }}
                                    />
                                    <div style={{ width: 320, display: 'flex', justifyContent: 'center', marginLeft: -50 }}>
                                        <div
                                            style={{
                                                width: 64,
                                                height: 64,
                                                borderRadius: '50%',
                                                background: '#f0f2f5',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                position: 'relative',
                                                zIndex: 1,
                                            }}
                                        >
                                            <img src="/images/victim.png" alt="受控主机" style={{ width: 32, height: 32 }} />
                                        </div>
                                    </div>
                                    <div style={{ flex: 1 }} />
                                    <div style={{ width: 320, display: 'flex', justifyContent: 'center', marginRight: -50 }}>
                                        <div
                                            style={{
                                                width: 64,
                                                height: 64,
                                                borderRadius: '50%',
                                                background: '#f0f2f5',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                position: 'relative',
                                                zIndex: 1,
                                            }}
                                        >
                                            <img src="/images/attack.png" alt="目的IP" style={{ width: 32, height: 32 }} />
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ width: 320, marginLeft: 10 }}>
                                        <Space direction="vertical" size={10}>
                                            <div>
                                                <Typography.Text type="secondary">受控主机：</Typography.Text>
                                                <Typography.Text style={{ marginLeft: 8 }} copyable>
                                                    {selectedLog?.controlledHost}
                                                </Typography.Text>
                                            </div>
                                            <div>
                                                <Typography.Text type="secondary">威胁等级：</Typography.Text>
                                                {(() => {
                                                    const cfg: Record<string, { color: string; label: string }> = {
                                                        '高': { color: 'red', label: '高危' },
                                                        '中': { color: 'orange', label: '中危' },
                                                        '低': { color: 'green', label: '低危' },
                                                    };
                                                    const level = cfg[selectedLog?.threatLevel] || cfg['低'];
                                                    return (
                                                        <Tag color={level.color} bordered={false} style={{ marginLeft: 8 }}>
                                                            {level.label}
                                                        </Tag>
                                                    );
                                                })()}
                                            </div>
                                        </Space>
                                    </div>
                                    <div style={{ width: 320, marginLeft: 'auto', marginRight: '-120px', textAlign: 'left' }}>
                                        <Space direction="vertical" size={10} style={{ width: '100%' }}>
                                            <div>
                                                <Typography.Text type="secondary">目的IP：</Typography.Text>
                                                <Typography.Text style={{ marginLeft: 8 }} copyable>
                                                    {selectedLog?.destinationIp || selectedLog?.externalTarget}
                                                </Typography.Text>
                                            </div>
                                            <div>
                                                <Typography.Text type="secondary">处理动作：</Typography.Text>
                                                <Typography.Text style={{ marginLeft: 8 }}>
                                                    {selectedLog?.action || '-'}
                                                </Typography.Text>
                                            </div>
                                        </Space>
                                    </div>
                                </div>
                            </div>
                        </Card>

                        <Card title="汇总数据">
                            <Table
                                pagination={false}
                                columns={[
                                    { title: '告警时间', dataIndex: 'alertTime', key: 'alertTime' },
                                    { title: '受控主机', dataIndex: 'controlledHost', key: 'controlledHost' },
                                    { title: '外联域名/URL', dataIndex: 'externalDomainOrUrl', key: 'externalDomainOrUrl' },
                                    { title: '目的IP', dataIndex: 'destinationIp', key: 'destinationIp' },
                                    { title: '威胁类型', dataIndex: 'threatType', key: 'threatType' },
                                ]}
                                dataSource={[
                                    {
                                        key: selectedLog?.key || '1',
                                        alertTime: selectedLog?.lastExternalTime || '-',
                                        controlledHost: selectedLog?.controlledHost || '-',
                                        destinationIp: selectedLog?.destinationIp || selectedLog?.externalTarget || '-',
                                        externalDomainOrUrl: selectedLog?.externalDomainOrUrl || selectedLog?.externalTarget || '-',
                                        threatType: selectedLog?.targetType || '-',
                                    },
                                ]}
                            />
                        </Card>
                    </Space>
                )}
                {selectedLog?.intelHitSource !== '云端命中' && (
                    <>
                        {selectedLog?.intelHitSource !== '本地告警' && (
                            <Card title="告警概览" style={{ marginBottom: 16 }} styles={{ body: { padding: '24px 6px' } }}>
                                <ExternalPathVisualization
                                    controlledHostInfo={{
                                        ip: selectedLog?.controlledHost || '',
                                        assetGroup: '核心业务组',
                                        ...(selectedLog?.intelHitSource !== '云端命中' && { dataExfiltration: '32MB' }),
                                        lastExternalTime: selectedLog?.lastExternalTime,
                                        firstExternalTime: selectedLog?.lastExternalTime,
                                    }}
                                    threatInfo={{
                                        threatType: selectedLog?.targetType || '',
                                        alertLevel: selectedLog?.alertLevel,
                                        alertGrade: selectedLog?.threatLevel,
                                        hitType: selectedLog?.hitType,
                                    }}
                                    externalTargetInfo={{
                                        target: selectedLog?.externalTarget || '',
                                        ...(selectedLog?.intelHitSource !== '云端命中' && {
                                            survivalStatus: '存活',
                                            aptGroup: '摩诃草',
                                        }),
                                        location: selectedLog?.location,
                                        action: selectedLog?.action,
                                    }}
                                    tags={selectedLog?.tags}
                                />
                            </Card>
                        )}
                        <Tabs
                            tabBarStyle={selectedLog?.intelHitSource === '本地告警' ? { display: 'none' } : undefined}
                            items={[
                                ...(selectedLog?.intelHitSource === '智能聚合' ? [{
                                    key: 'evidenceChain',
                                    label: '关联分析',
                                    children: (
                                        <div style={{ height: '600px', width: '100%' }}>
                                            <style>
                                                {`
                                            .react-flow__attribution {
                                                display: none !important;
                                            }
                                        `}
                                            </style>
                                            <ReactFlow
                                                nodes={getFlowData().nodes}
                                                edges={getFlowData().edges}
                                                nodeTypes={nodeTypes}
                                                fitView
                                                minZoom={0.5}
                                                maxZoom={1.5}
                                                nodesDraggable={false}
                                                nodesConnectable={false}
                                            >
                                                <Background />
                                                <Controls showZoom={true} showFitView={true} showInteractive={false}>
                                                    <ControlButton onClick={() => setFullscreenModal({ open: true })}>
                                                        <FullscreenOutlined />
                                                    </ControlButton>
                                                </Controls>
                                            </ReactFlow>
                                        </div>
                                    ),
                                }] : []),
                                {
                                    key: 'logDetail',
                                    label: '日志详情',
                                    children: (
                                        <Space direction="vertical" style={{ width: '100%' }} size="middle">
                                            {selectedLog?.intelHitSource === '本地告警' && (
                                                <Card title="告警详情" styles={{ body: { padding: '24px 6px' } }}>
                                                    <ExternalPathVisualization
                                                        controlledHostInfo={{
                                                            ip: selectedLog?.controlledHost || '',
                                                            assetGroup: '核心业务组',
                                                            ...(selectedLog?.intelHitSource !== '云端命中' && { dataExfiltration: '32MB' }),
                                                            lastExternalTime: selectedLog?.lastExternalTime,
                                                            firstExternalTime: selectedLog?.lastExternalTime,
                                                        }}
                                                        threatInfo={{
                                                            threatType: selectedLog?.targetType || '',
                                                            alertLevel: selectedLog?.alertLevel,
                                                            alertGrade: selectedLog?.threatLevel,
                                                            hitType: selectedLog?.hitType,
                                                        }}
                                                        externalTargetInfo={{
                                                            target: selectedLog?.externalTarget || '',
                                                            ...(selectedLog?.intelHitSource !== '云端命中' && {
                                                                survivalStatus: '存活',
                                                                aptGroup: '摩诃草',
                                                            }),
                                                            location: selectedLog?.location,
                                                            action: selectedLog?.action,
                                                        }}
                                                        tags={selectedLog?.tags}
                                                        variant="localAlert"
                                                    />
                                                </Card>
                                            )}
                                            {selectedLog?.intelHitSource !== '本地告警' && (
                                                <Table
                                                    columns={[
                                                        {
                                                            title: '告警时间',
                                                            dataIndex: 'alertTime',
                                                            key: 'alertTime',
                                                            width: 180,
                                                            sorter: (a: any, b: any) => dayjs(a.alertTime).unix() - dayjs(b.alertTime).unix(),
                                                        },
                                                        {
                                                            title: '威胁等级',
                                                            dataIndex: 'threatLevel',
                                                            key: 'threatLevel',
                                                            width: 120,
                                                            sorter: (a: any, b: any) => {
                                                                const levelOrder: Record<string, number> = { '高': 3, '中': 2, '低': 1 };
                                                                return (levelOrder[a.threatLevel] || 0) - (levelOrder[b.threatLevel] || 0);
                                                            },
                                                            render: (text: string) => {
                                                                const levelConfig: Record<string, { color: string; label: string }> = {
                                                                    '高': { color: 'red', label: '高危' },
                                                                    '中': { color: 'orange', label: '中危' },
                                                                    '低': { color: 'green', label: '低危' },
                                                                };
                                                                const config = levelConfig[text] || levelConfig['低'];
                                                                return (
                                                                    <Tag color={config.color} bordered={false}>{config.label}</Tag>
                                                                );
                                                            },
                                                        },
                                                        {
                                                            title: '威胁类型',
                                                            dataIndex: 'threatType',
                                                            key: 'threatType',
                                                            width: 200,
                                                            render: (text: string) => renderThreatTypeTag(text),
                                                        },
                                                        {
                                                            title: '源端口',
                                                            dataIndex: 'sourcePort',
                                                            key: 'sourcePort',
                                                            width: 100,
                                                        },
                                                        {
                                                            title: '目的端口',
                                                            dataIndex: 'destPort',
                                                            key: 'destPort',
                                                            width: 100,
                                                        },
                                                        {
                                                            title: '域名/URL',
                                                            dataIndex: 'domainOrUrl',
                                                            key: 'domainOrUrl',
                                                            width: 260,
                                                            ellipsis: true,
                                                        },
                                                        {
                                                            title: '下一跳DNS',
                                                            dataIndex: 'nextHopDns',
                                                            key: 'nextHopDns',
                                                            width: 160,
                                                            ellipsis: true,
                                                        },
                                                        {
                                                            title: '目的IP',
                                                            dataIndex: 'destIp',
                                                            key: 'destIp',
                                                            width: 140,
                                                        },
                                                        {
                                                            title: '处理动作',
                                                            dataIndex: 'action',
                                                            key: 'action',
                                                            width: 100,
                                                        },
                                                        {
                                                            title: '外联结果',
                                                            dataIndex: 'externalResult',
                                                            key: 'externalResult',
                                                            width: 110,
                                                            filters: [
                                                                { text: '失陷', value: 'success' },
                                                                { text: '尝试', value: 'attempt' },
                                                                { text: '未知', value: 'unknown' },
                                                            ],
                                                            onFilter: (value: any, record: any) => {
                                                                if (value === 'success') return record.successCount > 0;
                                                                if (value === 'attempt') return record.successCount === 0 && record.attemptCount > 0;
                                                                if (value === 'unknown') return record.successCount === 0 && record.attemptCount === 0;
                                                                return true;
                                                            },
                                                            render: (_: any, record: any) => {
                                                                if (record.successCount > 0) {
                                                                    return (
                                                                        <Tag color="magenta" bordered={false} icon={<RiFocus2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                                            失陷
                                                                        </Tag>
                                                                    );
                                                                } else if (record.attemptCount > 0) {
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
                                                            },
                                                        },
                                                        {
                                                            title: '命中厂商',
                                                            dataIndex: 'hitVendors',
                                                            key: 'hitVendors',
                                                            width: 180,
                                                            render: (vendors: string[], record: any) => {
                                                                if (!vendors || vendors.length === 0) {
                                                                    return '-';
                                                                }

                                                                const isExpanded = expandedDetailHitVendors.has(record.key);
                                                                const firstVendor = vendors[0];
                                                                const remainingCount = vendors.length - 1;

                                                                // 渲染单个厂商 Tag
                                                                const renderVendorTag = (vendor: string, isFirst: boolean, key?: number) => (
                                                                    <Tag bordered={false} style={{ margin: 0, backgroundColor: '#f5f5f5' }} key={key}>
                                                                        {isFirst && (
                                                                            <>
                                                                                <svg width="0" height="0" style={{ position: 'absolute' }}>
                                                                                    <defs>
                                                                                        <linearGradient id="fireGradientDetail" x1="0%" y1="100%" x2="0%" y2="0%">
                                                                                            <stop offset="0%" stopColor="#FF4500" />
                                                                                            <stop offset="50%" stopColor="#FF6347" />
                                                                                            <stop offset="100%" stopColor="#FFD700" />
                                                                                        </linearGradient>
                                                                                    </defs>
                                                                                </svg>
                                                                            </>
                                                                        )}
                                                                        <span style={{ verticalAlign: 'middle' }}>{vendor}</span>
                                                                    </Tag>
                                                                );

                                                                if (vendors.length === 1) {
                                                                    return renderVendorTag(firstVendor, true);
                                                                }

                                                                if (!isExpanded) {
                                                                    // 收起状态：显示第一个 + "+N"
                                                                    return (
                                                                        <Space size={4}>
                                                                            {renderVendorTag(firstVendor, true)}
                                                                            <Tag
                                                                                bordered={false}
                                                                                style={{
                                                                                    margin: 0,
                                                                                    cursor: 'pointer',
                                                                                    borderRadius: '50%',
                                                                                    width: '24px',
                                                                                    height: '24px',
                                                                                    display: 'inline-flex',
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    padding: 0,
                                                                                    backgroundColor: '#f5f5f5',
                                                                                }}
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    setExpandedDetailHitVendors(prev => {
                                                                                        const newSet = new Set(prev);
                                                                                        newSet.add(record.key);
                                                                                        return newSet;
                                                                                    });
                                                                                }}
                                                                            >
                                                                                +{remainingCount}
                                                                            </Tag>
                                                                        </Space>
                                                                    );
                                                                }

                                                                // 展开状态：显示全部 + "-"
                                                                return (
                                                                    <Space size={4} wrap>
                                                                        {vendors.map((vendor, index) => renderVendorTag(vendor, index === 0, index))}
                                                                        <Tag
                                                                            bordered={false}
                                                                            style={{
                                                                                margin: 0,
                                                                                cursor: 'pointer',
                                                                                borderRadius: '50%',
                                                                                width: '24px',
                                                                                height: '24px',
                                                                                display: 'inline-flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                padding: 0,
                                                                                backgroundColor: '#f5f5f5',
                                                                            }}
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                setExpandedDetailHitVendors(prev => {
                                                                                    const newSet = new Set(prev);
                                                                                    newSet.delete(record.key);
                                                                                    return newSet;
                                                                                });
                                                                            }}
                                                                        >
                                                                            -
                                                                        </Tag>
                                                                    </Space>
                                                                );
                                                            },
                                                        },
                                                        ...(selectedPermissions.includes('pacp_retention') ? [{
                                                            title: '操作',
                                                            key: 'operation',
                                                            width: 120,
                                                            fixed: 'right' as const,
                                                            render: () => (
                                                                <Button type="link">
                                                                    下载PCAP
                                                                </Button>
                                                            ),
                                                        }] : []),
                                                    ]}
                                                    dataSource={logDetailData}
                                                    scroll={{ x: 1400 }}
                                                    expandable={{
                                                        expandedRowRender: (record) => (
                                                            <Space direction="vertical" style={{ width: '100%' }} size="large">
                                                                {selectedLog?.intelHitSource !== '云端命中' && (
                                                                    <Card title="外联地址">
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <Tag
                                                                                color={getProtocolColor(record.protocol || '')}
                                                                                bordered={false}
                                                                            >
                                                                                {record.protocol?.toUpperCase() || 'UNKNOWN'}
                                                                            </Tag>
                                                                            {!['dns', 'tcp', 'udp'].includes(record.protocol || '') && (
                                                                                <Tag color="green" bordered={false}>
                                                                                    GET
                                                                                </Tag>
                                                                            )}
                                                                            <Typography.Text copyable>
                                                                                {selectedLog?.requestInfo?.url || selectedLog?.externalTarget || ''}
                                                                            </Typography.Text>
                                                                            {!['dns', 'tcp', 'udp'].includes(record.protocol || '') && (
                                                                                <Tag color="gold" bordered={false}>
                                                                                    200
                                                                                </Tag>
                                                                            )}
                                                                        </div>
                                                                    </Card>
                                                                )}

                                                                {selectedLog?.intelHitSource !== '云端命中' && record.protocol === 'dns' && (
                                                                    <Card title="DNS响应">
                                                                        <Tabs
                                                                            items={[
                                                                                {
                                                                                    key: 'header',
                                                                                    label: '报文头',
                                                                                    children: (
                                                                                        <Descriptions bordered column={2} size="small">
                                                                                            <Descriptions.Item label="报文标识">12345678</Descriptions.Item>
                                                                                            <Descriptions.Item label="响应标志">响应</Descriptions.Item>
                                                                                            <Descriptions.Item label="操作码">QUERY</Descriptions.Item>
                                                                                            <Descriptions.Item label="权威应答">是</Descriptions.Item>
                                                                                            <Descriptions.Item label="截断标志">否</Descriptions.Item>
                                                                                            <Descriptions.Item label="期望递归">是</Descriptions.Item>
                                                                                        </Descriptions>
                                                                                    ),
                                                                                },
                                                                                {
                                                                                    key: 'answers',
                                                                                    label: '应答记录',
                                                                                    children: (
                                                                                        <Table
                                                                                            dataSource={[
                                                                                                { key: 1, name: 'example.com', type: 'A', ttl: 300, data: '192.168.1.1' },
                                                                                                { key: 2, name: 'example.com', type: 'AAAA', ttl: 300, data: '2001:db8::1' }
                                                                                            ]}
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

                                                                {selectedLog?.intelHitSource !== '云端命中' && record.protocol === 'tls' && (
                                                                    <Card title="SNI扩展信息">
                                                                        <Descriptions bordered column={1} size="small">
                                                                            <Descriptions.Item label="服务器名称列表长度">32</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称类型">host_name (0)</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称长度">29</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称">v10.events.data.microsoft.com</Descriptions.Item>
                                                                        </Descriptions>
                                                                    </Card>
                                                                )}

                                                                {selectedLog?.intelHitSource !== '云端命中' && ['http', 'https'].includes(record.protocol || '') && (
                                                                    <>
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
                                                                                                dataSource={[
                                                                                                    { key: 1, name: 'User-Agent', value: 'Mozilla/5.0' },
                                                                                                    { key: 2, name: 'Accept', value: 'application/json' },
                                                                                                    { key: 3, name: 'Content-Type', value: 'application/json' },
                                                                                                ]}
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
                                                                                                {JSON.stringify({ action: 'getData', params: { id: 123 } }, null, 2)}
                                                                                            </pre>
                                                                                        ),
                                                                                    },
                                                                                ]}
                                                                            />
                                                                        </Card>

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
                                                                                                dataSource={[
                                                                                                    { key: 1, name: 'Content-Type', value: 'application/json' },
                                                                                                    { key: 2, name: 'Server', value: 'nginx/1.20.1' },
                                                                                                ]}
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
                                                                                                {JSON.stringify({ status: 200, message: 'Success', data: {} }, null, 2)}
                                                                                            </pre>
                                                                                        ),
                                                                                    },
                                                                                ]}
                                                                            />
                                                                        </Card>
                                                                    </>
                                                                )}
                                                            </Space>
                                                        ),
                                                    }}
                                                    pagination={{
                                                        total: 20,
                                                        pageSize: 10,
                                                        showSizeChanger: true,
                                                        showQuickJumper: true,
                                                        showTotal: (total) => `共 ${total} 条记录`,
                                                    }}
                                                />
                                            )}
                                            {selectedLog?.intelHitSource === '本地告警' && logDetailData[0] && (
                                                <Card title="日志详情">
                                                    {(() => {
                                                        const record = logDetailData[0];
                                                        if (!record) return <Empty description="暂无数据" />;
                                                        return (
                                                            <Space direction="vertical" style={{ width: '100%' }} size="large">
                                                                <Card title="外联地址">
                                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                                                            <Tag
                                                                                color={getProtocolColor(record.protocol || '')}
                                                                                bordered={false}
                                                                            >
                                                                                {record.protocol?.toUpperCase() || 'UNKNOWN'}
                                                                            </Tag>
                                                                            {!['dns', 'tcp', 'udp'].includes(record.protocol || '') && (
                                                                                <Tag color="green" bordered={false}>
                                                                                    GET
                                                                                </Tag>
                                                                            )}
                                                                            <Typography.Text copyable>
                                                                                {selectedLog?.requestInfo?.url || selectedLog?.externalTarget || ''}
                                                                            </Typography.Text>
                                                                            {!['dns', 'tcp', 'udp'].includes(record.protocol || '') && (
                                                                                <Tag color="gold" bordered={false}>
                                                                                    200
                                                                                </Tag>
                                                                            )}
                                                                        </div>
                                                                        {selectedPermissions.includes('pacp_retention') && (
                                                                            <Button type="link" style={{ paddingInline: 0, flexShrink: 0 }}>
                                                                                下载PACP
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </Card>

                                                                {record.protocol === 'dns' && (
                                                                    <Card title="DNS响应">
                                                                        <Tabs
                                                                            items={[
                                                                                {
                                                                                    key: 'header',
                                                                                    label: '报文头',
                                                                                    children: (
                                                                                        <Descriptions bordered column={2} size="small">
                                                                                            <Descriptions.Item label="报文标识">12345678</Descriptions.Item>
                                                                                            <Descriptions.Item label="响应标志">响应</Descriptions.Item>
                                                                                            <Descriptions.Item label="操作码">QUERY</Descriptions.Item>
                                                                                            <Descriptions.Item label="权威应答">是</Descriptions.Item>
                                                                                            <Descriptions.Item label="截断标志">否</Descriptions.Item>
                                                                                            <Descriptions.Item label="期望递归">是</Descriptions.Item>
                                                                                        </Descriptions>
                                                                                    ),
                                                                                },
                                                                                {
                                                                                    key: 'answers',
                                                                                    label: '应答记录',
                                                                                    children: (
                                                                                        <Table
                                                                                            dataSource={[
                                                                                                { key: 1, name: 'example.com', type: 'A', ttl: 300, data: '192.168.1.1' },
                                                                                                { key: 2, name: 'example.com', type: 'AAAA', ttl: 300, data: '2001:db8::1' }
                                                                                            ]}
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

                                                                {record.protocol === 'tls' && (
                                                                    <Card title="SNI扩展信息">
                                                                        <Descriptions bordered column={1} size="small">
                                                                            <Descriptions.Item label="服务器名称列表长度">32</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称类型">host_name (0)</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称长度">29</Descriptions.Item>
                                                                            <Descriptions.Item label="服务器名称">v10.events.data.microsoft.com</Descriptions.Item>
                                                                        </Descriptions>
                                                                    </Card>
                                                                )}

                                                                {['http', 'https'].includes(record.protocol || '') && (
                                                                    <>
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
                                                                                                dataSource={[
                                                                                                    { key: 1, name: 'User-Agent', value: 'Mozilla/5.0' },
                                                                                                    { key: 2, name: 'Accept', value: 'application/json' },
                                                                                                    { key: 3, name: 'Content-Type', value: 'application/json' },
                                                                                                ]}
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
                                                                                                {JSON.stringify({ action: 'getData', params: { id: 123 } }, null, 2)}
                                                                                            </pre>
                                                                                        ),
                                                                                    },
                                                                                ]}
                                                                            />
                                                                        </Card>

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
                                                                                                dataSource={[
                                                                                                    { key: 1, name: 'Content-Type', value: 'application/json' },
                                                                                                    { key: 2, name: 'Server', value: 'nginx/1.20.1' },
                                                                                                ]}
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
                                                                                                {JSON.stringify({ status: 200, message: 'Success', data: {} }, null, 2)}
                                                                                            </pre>
                                                                                        ),
                                                                                    },
                                                                                ]}
                                                                            />
                                                                        </Card>
                                                                    </>
                                                                )}
                                                            </Space>
                                                        );
                                                    })()}
                                                </Card>
                                            )}
                                        </Space>
                                    ),
                                },
                                ...(selectedLog?.intelHitSource !== '云端命中' && selectedLog?.intelHitSource !== '本地告警' && selectedPermissions.includes('kv_linkage') ? [{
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
                                                                            <Tag color={selectedLog?.threatLevel === '高' ? 'red' : selectedLog?.threatLevel === '中' ? 'orange' : 'green'}>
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
                    </>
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

            {/* 全屏Modal */}
            <Modal
                title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '18px' }}>
                            关联分析
                        </Typography.Title>
                        <Button
                            type="text"
                            icon={<FullscreenExitOutlined />}
                            onClick={() => setFullscreenModal({ open: false })}
                        >
                            退出全屏
                        </Button>
                    </div>
                }
                open={fullscreenModal.open}
                onCancel={() => setFullscreenModal({ open: false })}
                closable={false}
                footer={null}
                width="95vw"
                centered
                styles={{
                    body: {
                        height: '85vh',
                        padding: 0
                    }
                }}
            >
                <style>
                    {`
                        .react-flow__attribution {
                            display: none !important;
                        }
                    `}
                </style>
                <ReactFlow
                    nodes={getFlowData().nodes}
                    edges={getFlowData().edges}
                    nodeTypes={nodeTypes}
                    fitView
                    minZoom={0.5}
                    maxZoom={1.5}
                    nodesDraggable={false}
                    nodesConnectable={false}
                >
                    <Background />
                    <Controls showZoom={true} showFitView={true} showInteractive={false} />
                </ReactFlow>
            </Modal>
        </div>
    );
};

export default ExternalLogs;
