import React, { useEffect, useState, useMemo } from 'react';
import { Card, Row, Col, Table, Tag, Space, Button, Input, message, Modal, Form, Upload, Empty, Dropdown, Segmented, Radio, Tabs, Tooltip, Drawer, Timeline } from 'antd';
import { useNavigate, useSearchParams, } from 'react-router-dom';
import { SearchOutlined, ReloadOutlined, UpOutlined, DownOutlined, InboxOutlined, DeleteOutlined, ArrowUpOutlined, AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons';
import LabelSelect from '@/components/LabelSelect';
import { US, CN, GB, FR, DE, RU } from 'country-flag-icons/react/3x2';
import LabelInput from '@/components/LabelInput';
import LabelTextArea from '@/components/LabelTextArea';
import type { UploadFile, UploadProps } from 'antd';
import { RiFileCopyLine, RiFullscreenLine, RiMicroscopeLine, RiFileTextLine, RiAlbumLine } from "@remixicon/react";

// 渐变火苗图标组件
const FireIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <defs>
            <linearGradient id="fireGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#ff0000" />
                <stop offset="50%" stopColor="#ff4500" />
                <stop offset="100%" stopColor="#ffa500" />
            </linearGradient>
        </defs>
        <path
            d="M12 2C10.5 5 8 8 8 11C8 13.5 9.5 15.5 12 16C11 14.5 11 13 12 12C13 13 14.5 14 14.5 16C14.5 19 12 22 12 22C12 22 19 18 19 11C19 7 15 3 12 2ZM7 11C7 9 8 7 9 6C6 7 3 9 3 13C3 17 7 20 7 20C7 20 6 17 6 15C6 13.5 6.5 12 7 11Z"
            fill="url(#fireGradient)"
        />
    </svg>
);
import { ReactFlow, Controls, Background, MarkerType, Handle, Position, NodeProps, BackgroundVariant } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

// 隐藏React Flow水印的样式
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

// 自定义攻击画像节点组件
const AttackPortraitNode: React.FC<NodeProps> = ({ data }) => {
    const isLargeNode = data.isLarge;
    const isChild = data.isChild;
    const isSubChild = data.isSubChild;
    const isActivityNode = data.isActivityNode;

    // 确定节点宽度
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

// 节点类型映射
const nodeTypes = {
    attackPortraitNode: AttackPortraitNode,
};

// 自定义波浪移动loading组件
const WaveLoading: React.FC<{ size?: number; color?: string }> = ({ size = 12, color = '#1890ff' }) => {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            {[0, 1, 2].map((index) => (
                <div
                    key={index}
                    style={{
                        width: size,
                        height: size,
                        borderRadius: '50%',
                        backgroundColor: color,
                        animation: `waveMove 1.4s ease-in-out infinite`,
                        animationDelay: `${index * 0.2}s`
                    }}
                />
            ))}
            <style>
                {`
                    @keyframes waveMove {
                        0%, 60%, 100% {
                            transform: translateY(0);
                            opacity: 0.4;
                        }
                        30% {
                            transform: translateY(-8px);
                            opacity: 1;
                        }
                    }
                `}
            </style>
        </div>
    );
};

const VendorCardWithLoading: React.FC<{
    vendor: string;
    isLoading: boolean;
    children: React.ReactNode;
}> = ({ isLoading, children }) => {
    return (
        <div style={{ position: 'relative' }}>
            {children}
            {isLoading && (
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(255, 255, 255, 0.8)',
                        backdropFilter: 'blur(4px)',
                        WebkitBackdropFilter: 'blur(4px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10,
                        borderRadius: '6px'
                    }}
                >
                    <WaveLoading size={8} color="#1890ff" />
                </div>
            )}
        </div>
    );
};

const ThreatIntelligenceDetail: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const queryType = searchParams.get('type');
    const inputType = searchParams.get('inputType');
    const query = searchParams.get('query');

    const [activeTabKey, setActiveTabKey] = useState<string>('fingerprint');
    const [feedbackVisible, setFeedbackVisible] = useState(false);
    const [feedbackForm] = Form.useForm();
    const [fileList, setFileList] = useState<UploadFile[]>([]);


    const [attackTraceLoading, setAttackTraceLoading] = useState(false);
    const [externalTraceLoading, setExternalTraceLoading] = useState(false);
    const [fingerprintLoading, setFingerprintLoading] = useState(false);
    const [portsLoading, setPortsLoading] = useState(false);
    const [sameSegmentLoading, setSameSegmentLoading] = useState(false);
    const [reverseDomainLoading, setReverseDomainLoading] = useState(false);
    const [dnsRecordsLoading, setDnsRecordsLoading] = useState(false);
    const [whoisLoading, setWhoisLoading] = useState(false);
    const [subdomainsLoading, setSubdomainsLoading] = useState(false);

    // 模拟超时状态 - 当搜索 2.2.2.2 时启用
    const [isSimulatingTimeout, setIsSimulatingTimeout] = useState(false);
    // 超时后显示空数据
    const [showEmptyData, setShowEmptyData] = useState(false);
    // 基础信息卡片加载状态
    const [basicInfoLoading, setBasicInfoLoading] = useState(false);
    // 攻击者画像加载状态
    const [attackPortraitLoading, setAttackPortraitLoading] = useState(false);

    const [communicationModalVisible, setCommunicationModalVisible] = useState(false);
    const [currentVendor] = useState<string>('');
    const [virusFamilyModalVisible, setVirusFamilyModalVisible] = useState(false);
    const [currentVirusFamily, setCurrentVirusFamily] = useState<string>('');
    const [threatTypeModalVisible, setThreatTypeModalVisible] = useState(false);
    const [iocInfoLoading, setIocInfoLoading] = useState(true);
    const [iocCurrentPage, setIocCurrentPage] = useState(1);
    const [iocPageSize, setIocPageSize] = useState(10);
    const [selectedIocKey, setSelectedIocKey] = useState<string>('1');
    const [evidenceChainModalVisible, setEvidenceChainModalVisible] = useState(false);
    const [historyDrawerVisible, setHistoryDrawerVisible] = useState(false);
    const [searchHistory, setSearchHistory] = useState<string[]>([
        '192.168.1.100',
        'malware.example.com',
        'https://evil.com/payload.exe',
        '10.0.0.50',
        'phishing.test.org'
    ]);

    // 多源威胁情报过滤和视图模式
    const [intelligenceFilter, setIntelligenceFilter] = useState<string>('全部情报');
    const [viewMode, setViewMode] = useState<string>('grid');

    // 关联信息tabs
    const [relatedInfoTabKey, setRelatedInfoTabKey] = useState<string>('ioc');

    // 攻击轨迹子tabs
    const [attackTraceSubTabKey, setAttackTraceSubTabKey] = useState<string>('frontalAttack');

    // 随机选择显示的图片
    const randomStatusImage = useMemo(() =>
        Math.random() > 0.5 ? '/images/eyi.png' : '/images/anquan.png',
        [query] // 当查询变化时重新随机选择
    );


    // 攻击画像展开状态管理
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
    const [expandedSubNodes, setExpandedSubNodes] = useState<Set<string>>(new Set());

    // 攻击画像mock数据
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
    const [vendorLoadingStates, setVendorLoadingStates] = useState<Record<string, boolean>>({
        '公安一所': true,
        '奇安信': true,
        '华为情报': true,
        '腾讯': true,
        '360': true,
        '绿盟': true,
        '阿里云': true,
        '知道创宇': true
    });

    const attackTabs = [
        { key: 'fingerprint', tab: '指纹信息' },
        { key: 'ports', tab: '端口信息' },
        { key: 'reverseDomain', tab: '反查域名' }
    ];

    const externalTabsDomain = [
        { key: 'dnsRecords', tab: 'DNS解析记录' },
        { key: 'whois', tab: 'WHOIS' },
        { key: 'fingerprint', tab: '指纹信息' },
        { key: 'subdomains', tab: '子域名' }
    ];

    const externalTabsIp = [
        { key: 'externalTrace', tab: '外联轨迹' },
        { key: 'fingerprint', tab: '指纹信息' },
        { key: 'ports', tab: '端口信息' },
        { key: 'reverseDomain', tab: '反查域名' }
    ];

    // 证据链数据
    const evidenceChainData = {
        '1': {
            ParentProcess: 'C:\\Windows\\Sysnative\\cmd.exe',
            CurrentProcess: 'CertUtil.exe',
            Related: 'http://121.37.189.177:7777/3389.bat',
            IP: '121.37.189.177',
            TechniqueRefer: 'https://attack.mitre.org/software/S0160/'
        },
        '2': {
            ParentProcess: 'C:\\Windows\\System32\\svchost.exe',
            CurrentProcess: 'powershell.exe',
            Related: 'http://malware.example.com/payload.ps1',
            IP: '192.168.1.100',
            TechniqueRefer: 'https://attack.mitre.org/techniques/T1059/001/'
        },
        '3': null, // 空状态
        '4': {
            ParentProcess: 'C:\\Windows\\System32\\services.exe',
            CurrentProcess: 'regsvr32.exe',
            Related: 'http://malware.org/loader.sct',
            IP: '172.16.0.25',
            TechniqueRefer: 'https://attack.mitre.org/techniques/T1117/'
        }
    };

    const handleIocRowClick = (record: any) => {
        setSelectedIocKey(record.key);
    };

    const handleCopyEvidenceChain = () => {
        const currentEvidence = evidenceChainData[selectedIocKey as keyof typeof evidenceChainData];
        if (currentEvidence) {
            const evidenceText = `ParentProcess: ${currentEvidence.ParentProcess}
CurrentProcess: ${currentEvidence.CurrentProcess}
Related: ${currentEvidence.Related}
IP: ${currentEvidence.IP}
TechniqueRefer: ${currentEvidence.TechniqueRefer}`;

            navigator.clipboard.writeText(evidenceText).then(() => {
                message.success('已复制到剪贴板');
            }).catch(() => {
                message.error('复制失败');
            });
        } else {
            message.warning('当前没有可复制的信息');
        }
    };

    const handleShowEvidenceChainModal = () => {
        setEvidenceChainModalVisible(true);
    };

    const handleDeleteSearchHistory = (index: number, e: React.MouseEvent) => {
        e.stopPropagation();
        setSearchHistory(prev => prev.filter((_, i) => i !== index));
    };

    const getTabs = () => {
        if (queryType === 'attack') {
            return attackTabs;
        }
        if (queryType === 'external') {
            if (inputType === 'ip') {
                return externalTabsIp;
            }
            return externalTabsDomain;
        }
        return [];
    };

    useEffect(() => {
        if (!queryType || !query) {
            navigate('/threat-intelligence-trace');
        }
    }, [queryType, query, navigate]);

    useEffect(() => {
        const tabs = getTabs();
        if (tabs.length > 0) {
            setActiveTabKey(tabs[0].key);
        }
    }, [queryType, inputType]);

    // 模拟 2.2.2.2 查询超时效果
    useEffect(() => {
        if (query === '2.2.2.2') {
            // 设置为模拟超时模式
            setIsSimulatingTimeout(true);
            setShowEmptyData(false);

            // 设置所有 loading 状态为 true
            setAttackTraceLoading(true);
            setExternalTraceLoading(true);
            setFingerprintLoading(true);
            setPortsLoading(true);
            setSameSegmentLoading(true);
            setReverseDomainLoading(true);
            setDnsRecordsLoading(true);
            setWhoisLoading(true);
            setSubdomainsLoading(true);
            setIocInfoLoading(true);
            setBasicInfoLoading(true);
            setAttackPortraitLoading(true);

            // 设置所有厂商 loading 状态为 true
            setVendorLoadingStates({
                '公安一所': true,
                '奇安信': true,
                '华为情报': true,
                '腾讯': true,
                '360': true,
                '绿盟': true,
                '阿里云': true,
                '知道创宇': true
            });

            // 10秒后显示超时提示，清空 loading 状态，显示空内容
            const timeoutTimer = setTimeout(() => {
                message.error('查询超时');
                setShowEmptyData(true);
                // 清除所有 loading 状态
                setAttackTraceLoading(false);
                setExternalTraceLoading(false);
                setFingerprintLoading(false);
                setPortsLoading(false);
                setSameSegmentLoading(false);
                setReverseDomainLoading(false);
                setDnsRecordsLoading(false);
                setWhoisLoading(false);
                setSubdomainsLoading(false);
                setIocInfoLoading(false);
                setBasicInfoLoading(false);
                setAttackPortraitLoading(false);
                setVendorLoadingStates({
                    '公安一所': false,
                    '奇安信': false,
                    '华为情报': false,
                    '腾讯': false,
                    '360': false,
                    '绿盟': false,
                    '阿里云': false,
                    '知道创宇': false
                });
            }, 10000);

            return () => {
                clearTimeout(timeoutTimer);
            };
        } else {
            setIsSimulatingTimeout(false);
            setShowEmptyData(false);
            setBasicInfoLoading(false);
            setAttackPortraitLoading(false);
            // 重置所有其他 loading 状态
            setAttackTraceLoading(false);
            setExternalTraceLoading(false);
            setFingerprintLoading(false);
            setPortsLoading(false);
            setSameSegmentLoading(false);
            setReverseDomainLoading(false);
            setDnsRecordsLoading(false);
            setWhoisLoading(false);
            setSubdomainsLoading(false);
            setIocInfoLoading(false);
        }
    }, [query]);

    // 移除了设置饼图初始状态的 useEffect，因为已经在 useState 初始化时设置




    // 控制多源威胁情报厂商的loading状态
    useEffect(() => {
        // 如果正在模拟超时，不执行正常的数据加载
        if (isSimulatingTimeout) return;

        const timers: NodeJS.Timeout[] = [];

        // 统一使用相同的厂商列表
        const vendors = ['公安一所', '奇安信', '华为情报', '腾讯', '360', '绿盟', '阿里云', '知道创宇'];
        vendors.forEach((vendor, index) => {
            const timer = setTimeout(() => {
                setVendorLoadingStates(prev => ({
                    ...prev,
                    [vendor]: false
                }));
            }, 1500 + index * 300); // 1.5秒到3.3秒之间，每个厂商间隔300ms

            timers.push(timer);
        });

        return () => {
            timers.forEach(timer => clearTimeout(timer));
        };
    }, [isSimulatingTimeout]);

    useEffect(() => {
        if (isSimulatingTimeout) return;
        if (relatedInfoTabKey === 'externalTrace') {
            setExternalTraceLoading(true);
            const timer = setTimeout(() => {
                setExternalTraceLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [relatedInfoTabKey, isSimulatingTimeout]);

    useEffect(() => {
        if (isSimulatingTimeout) return;
        if (activeTabKey === 'attackTrace') {
            setAttackTraceLoading(true);
            const timer = setTimeout(() => {
                setAttackTraceLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'externalTrace') {
            setExternalTraceLoading(true);
            const timer = setTimeout(() => {
                setExternalTraceLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'fingerprint') {
            setFingerprintLoading(true);
            const timer = setTimeout(() => {
                setFingerprintLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'ports') {
            setPortsLoading(true);
            const timer = setTimeout(() => {
                setPortsLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'sameSegment') {
            setSameSegmentLoading(true);
            const timer = setTimeout(() => {
                setSameSegmentLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'reverseDomain') {
            setReverseDomainLoading(true);
            const timer = setTimeout(() => {
                setReverseDomainLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'dnsRecords') {
            setDnsRecordsLoading(true);
            const timer = setTimeout(() => {
                setDnsRecordsLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'whois') {
            setWhoisLoading(true);
            const timer = setTimeout(() => {
                setWhoisLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
        if (activeTabKey === 'subdomains') {
            setSubdomainsLoading(true);
            const timer = setTimeout(() => {
                setSubdomainsLoading(false);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, [activeTabKey, isSimulatingTimeout]);

    // 控制IOC信息的loading状态
    useEffect(() => {
        if (isSimulatingTimeout) return;
        const timer = setTimeout(() => {
            setIocInfoLoading(false);
        }, 2500); // 2.5秒后显示内容

        return () => clearTimeout(timer);
    }, [isSimulatingTimeout]);

    const handleTabChange = (key: string) => {
        setActiveTabKey(key);
    };

    const RecordDisplay: React.FC<{
        leftRecords: { label: string; value: string }[];
        rightRecords: { label: string; value: string }[];
        leftStartNumber?: number;
        rightStartNumber?: number;
    }> = ({ leftRecords, rightRecords, leftStartNumber = 1, rightStartNumber = 5 }) => {
        const renderNumberColumn = (start: number, count: number) => (
            <Col span={1} style={{ maxWidth: 30 }}>
                <div style={{ width: 24, backgroundColor: '#E3F1FD', textAlign: 'center', padding: 4, borderRadius: 4, color: '#999' }}>
                    {[...Array(count)].map((_, i) => (
                        <div key={i}>{start + i}</div>
                    ))}
                </div>
            </Col>
        );

        const renderRecordColumn = (records: { label: string; value: string }[]) => (
            <>
                <Col span={3}>
                    <div style={{ padding: 4, color: '#999' }}>
                        {records.map((record, i) => (
                            <div key={i}>{record.label}</div>
                        ))}
                    </div>
                </Col>
                <Col span={8}>
                    <div style={{ padding: 4 }}>
                        {records.map((record, i) => (
                            <div key={i}>{record.value}</div>
                        ))}
                    </div>
                </Col>
            </>
        );

        return (
            <div style={{ fontSize: 14, color: '#333', fontWeight: 400, backgroundColor: '#F7FBFF', padding: '12px 16px', borderRadius: 4, border: '1px solid #f3f3f3' }}>
                <Row gutter={[24, 24]} style={{ borderRadius: 4 }}>
                    {renderNumberColumn(leftStartNumber, leftRecords.length)}
                    {renderRecordColumn(leftRecords)}
                    {renderNumberColumn(rightStartNumber, rightRecords.length)}
                    {renderRecordColumn(rightRecords)}
                </Row>
            </div>
        );
    };

    const renderDNSRecords = () => {
        return (
            <Table
                columns={[
                    {
                        title: '解析结果',
                        dataIndex: 'resolveResult',
                        key: 'resolveResult',
                        width: '25%',
                    },
                    {
                        title: '地理位置',
                        dataIndex: 'location',
                        key: 'location',
                        width: '25%',
                        render: ({ country, city }) => {
                            return <span>{country} | {city}</span>;
                        },
                    },
                    {
                        title: 'ASN',
                        dataIndex: 'asn',
                        key: 'asn',
                        width: '25%',
                    },
                    {
                        title: '记录类型',
                        dataIndex: 'recordType',
                        key: 'recordType',
                        width: '25%',
                        render: (type) => <Tag color="blue">{type}</Tag>
                    }
                ]}
                dataSource={[
                    {
                        key: '1',
                        resolveResult: '156.254.127.112',
                        location: {
                            country: '美国',
                            city: '洛杉矶'
                        },
                        asn: 'AS7922 Comcast Cable Communications',
                        recordType: 'A'
                    },
                    {
                        key: '2',
                        resolveResult: '2001:db8::1',
                        location: {
                            country: '中国',
                            city: '北京'
                        },
                        asn: 'AS4134 China Telecom',
                        recordType: 'AAAA'
                    },
                    {
                        key: '3',
                        resolveResult: '3.46.8.12',
                        location: {
                            country: '德国',
                            city: '柏林'
                        },
                        asn: 'AS3320 Deutsche Telekom AG',
                        recordType: 'NS'
                    },
                    {
                        key: '4',
                        resolveResult: '5.99.6.3',
                        location: {
                            country: '英国',
                            city: '伦敦'
                        },
                        asn: 'AS2856 British Telecommunications PLC',
                        recordType: 'MX'
                    },
                    {
                        key: '5',
                        resolveResult: '3.55.67.23',
                        location: {
                            country: '法国',
                            city: '巴黎'
                        },
                        asn: 'AS3215 Orange S.A.',
                        recordType: 'TXT'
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

    const renderWhois = () => {
        const leftRecords = [
            { label: '注册者:', value: 'REDACTED FOR PRIVACY' },
            { label: '注册机构:', value: 'REDACTED FOR PRIVACY' },
            { label: '邮箱:', value: '信息已设置隐私保护' },
            { label: '地址:', value: 'Redacted for Privacy Purposes' },
            { label: '电话:', value: 'ALLOCATED UNSPECIFIED REDACTED FOR PRIVACY' }
        ];

        const rightRecords = [
            { label: '注册时间:', value: '2024-02-29 06:11:09' },
            { label: '过期时间:', value: '2024-02-29 06:11:09' },
            { label: '更新时间:', value: '2024-02-29 06:11:09' },
            { label: '域名服务商:', value: 'Chengdu west dimension digital technology Co., LTD' },
            { label: '域名服务器:', value: 'ns3.4cun.com; ns4.4cun.com' }
        ];

        return <RecordDisplay
            leftRecords={leftRecords}
            rightRecords={rightRecords}
            leftStartNumber={1}
            rightStartNumber={6}
        />;
    };

    const renderSubdomains = () => {
        return (
            <Table
                columns={[
                    {
                        title: '域名',
                        dataIndex: 'domain',
                        key: 'domain',
                        width: '30%',
                    },
                    {
                        title: '威胁等级',
                        dataIndex: 'threatLevel',
                        key: 'threatLevel',
                        width: '20%',
                    },
                    {
                        title: '创建时间',
                        dataIndex: 'firstParseTime',
                        key: 'firstParseTime',
                        width: '25%',
                        sorter: (a, b) => new Date(a.firstParseTime).getTime() - new Date(b.firstParseTime).getTime(),
                    },
                    {
                        title: '更新时间',
                        dataIndex: 'lastParseTime',
                        key: 'lastParseTime',
                        width: '25%',
                        sorter: (a, b) => new Date(a.lastParseTime).getTime() - new Date(b.lastParseTime).getTime(),
                    }
                ]}
                dataSource={[
                    {
                        key: '1',
                        domain: 'mail.example.com',
                        threatLevel: <Tag color="red">高危</Tag>,
                        firstParseTime: '2024-01-15 08:30:00',
                        lastParseTime: '2024-02-29 10:15:23'
                    },
                    {
                        key: '2',
                        domain: 'api.example.com',
                        threatLevel: <Tag color="orange">中危</Tag>,
                        firstParseTime: '2024-01-16 09:45:12',
                        lastParseTime: '2024-02-29 11:20:45'
                    },
                    {
                        key: '3',
                        domain: 'blog.example.com',
                        threatLevel: <Tag color="red">高危</Tag>,
                        firstParseTime: '2024-01-17 14:22:33',
                        lastParseTime: '2024-02-29 09:05:18'
                    },
                    {
                        key: '4',
                        domain: 'dev.example.com',
                        threatLevel: <Tag color="green">低危</Tag>,
                        firstParseTime: '2024-01-18 16:40:55',
                        lastParseTime: '2024-02-29 08:30:42'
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

    const PortCard: React.FC<{
        port: number;
        service: string;
    }> = ({ port, service }) => {
        return (
            <div style={{
                padding: '24px 20px',
                border: '1px solid #f0f0f0',
                borderRadius: 8,
                backgroundColor: '#fff',
                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
                height: '120px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#1890ff';
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(24, 144, 255, 0.15)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#f0f0f0';
                    e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)';
                    e.currentTarget.style.transform = 'translateY(0)';
                }}
            >
                {/* 背景装饰 */}
                <div style={{
                    position: 'absolute',
                    top: -20,
                    right: -20,
                    width: 60,
                    height: 60,
                    background: 'linear-gradient(135deg, #1890ff10, #1890ff05)',
                    borderRadius: '50%',
                    zIndex: 0
                }} />

                {/* 端口号 */}
                <div style={{
                    fontSize: 32,
                    fontWeight: 700,
                    color: '#1890ff',
                    lineHeight: 1,
                    marginBottom: 8,
                    zIndex: 1
                }}>
                    {port}
                </div>

                {/* 服务名称 */}
                <div style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: '#666',
                    textAlign: 'center',
                    zIndex: 1,
                    letterSpacing: '0.5px'
                }}>
                    服务：{service}
                </div>


            </div>
        );
    };

    // 将renderPorts改为组件
    const RenderPorts: React.FC = () => {
        const [expanded, setExpanded] = useState(false);

        const portsData = [
            { port: 21, service: 'FTP' },
            { port: 22, service: 'SSH' },
            { port: 23, service: 'Telnet' },
            { port: 25, service: 'SMTP' },
            { port: 53, service: 'DNS' },
            { port: 80, service: 'HTTP' },
            { port: 110, service: 'POP3' },
            { port: 143, service: 'IMAP' },
            { port: 443, service: 'HTTPS' },
            { port: 993, service: 'IMAPS' },
            { port: 995, service: 'POP3S' },
            { port: 1433, service: 'MSSQL' },
            { port: 1521, service: 'Oracle' },
            { port: 3306, service: 'MySQL' },
            { port: 3389, service: 'RDP' },
            { port: 5432, service: 'PostgreSQL' },
            { port: 5900, service: 'VNC' },
            { port: 6379, service: 'Redis' },
            { port: 8080, service: 'HTTP Proxy' },
            { port: 8443, service: 'HTTPS Alt' },
            { port: 27017, service: 'MongoDB' }
        ];

        const displayPorts = expanded ? portsData : portsData.slice(0, 12);

        return (
            <div style={{ position: 'relative' }}>
                <Row gutter={[16, 16]} style={{
                    marginBottom: portsData.length > 5 ? 16 : 0,
                }}>
                    {displayPorts.map((port, index) => (
                        <Col key={index} span={4} style={{ paddingLeft: 8, paddingRight: 8 }}>
                            <PortCard {...port} />
                        </Col>
                    ))}
                </Row>

                {portsData.length > 12 && (
                    <div style={{
                        position: 'absolute',
                        bottom: -32,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        cursor: 'pointer',
                        color: '#0E7CFD'
                    }}
                        onClick={() => setExpanded(!expanded)}
                    >
                        {expanded ? <UpOutlined /> : <DownOutlined />}
                    </div>
                )}
            </div>
        );
    };

    // 保证tabContentsRaw定义在tabContents前面，且只包含纯JSX
    const tabContentsRaw = {
        sameSegment: <Table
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
                    title: '情报类型',
                    dataIndex: 'intelType',
                    key: 'intelType',
                },
                {
                    title: '归属地',
                    dataIndex: 'location',
                    key: 'location',
                    render: ({ country, city }) => {
                        // getFlagComponent不是hook，只是普通函数
                        const FlagComponent = getFlagComponent(country);
                        return (
                            <Space>
                                {FlagComponent && <FlagComponent style={{ width: 16 }} />}
                                <span>{country} | {city}</span>
                            </Space>
                        );
                    },
                },
                {
                    title: '创建时间',
                    dataIndex: 'firstAttackTime',
                    key: 'firstAttackTime',
                    sorter: (a, b) => new Date(a.firstAttackTime).getTime() - new Date(b.firstAttackTime).getTime(),
                },
                {
                    title: '更新时间',
                    dataIndex: 'updateTime',
                    key: 'updateTime',
                    sorter: (a, b) => new Date(a.updateTime).getTime() - new Date(b.updateTime).getTime(),
                }
            ]}
            dataSource={[
                {
                    key: '1',
                    ip: '192.168.1.100',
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
                    ip: '192.168.1.101',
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
                    ip: '192.168.1.102',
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
                    ip: '192.168.1.103',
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
        />,
        reverseDomain: <Table
            columns={[
                {
                    title: '域名',
                    dataIndex: 'domain',
                    key: 'domain',
                    width: '40%',
                },
                {
                    title: '情报状态',
                    dataIndex: 'intelStatus',
                    key: 'intelStatus',
                    width: '30%',
                    render: (status) => {
                        const colors: Record<string, string> = {
                            '有效': 'green',
                            '未知': 'orange'
                        };
                        return <Tag color={colors[status]}>{status}</Tag>;
                    }
                },
                {
                    title: '情报类型',
                    dataIndex: 'intelType',
                    key: 'intelType',
                    width: '30%',
                }
            ]}
            dataSource={[
                {
                    key: '1',
                    domain: 'malware.example.com',
                    intelStatus: '有效',
                    intelType: '远控木马'
                },
                {
                    key: '2',
                    domain: 'phishing.test.org',
                    intelStatus: '有效',
                    intelType: '钓鱼网站'
                },
                {
                    key: '3',
                    domain: 'botnet.attack.net',
                    intelStatus: '未知',
                    intelType: '僵尸网络'
                },
                {
                    key: '4',
                    domain: 'spam.mail.com',
                    intelStatus: '未知',
                    intelType: '垃圾邮件'
                },
                {
                    key: '5',
                    domain: 'c2.server.io',
                    intelStatus: '有效',
                    intelType: 'C2服务器'
                }
            ]}
            pagination={{
                total: 5,
                pageSize: 10,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total) => `共 ${total} 条记录`,
            }}
        />
    };

    // tabContents所有tab都用WaveLoading样式，loading时渲染占位div，否则渲染内容
    const tabContents = {
        compromisedExternal: (
            <div>
                {externalTraceLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : (
                    <div>
                        <Row style={{ marginBottom: 16 }}>
                            <Col flex="auto">
                                <Space>
                                    <LabelSelect
                                        label="失陷单位"
                                        placeholder="请选择失陷单位"
                                        style={{ width: 300 }}
                                        options={[
                                            { label: '研******部', value: '研******部' },
                                            { label: '销******部', value: '销******部' },
                                            { label: '人******部', value: '人******部' },
                                            { label: '财******部', value: '财******部' }
                                        ]}
                                    />
                                    <LabelSelect
                                        label="威胁类型"
                                        placeholder="请选择"
                                        style={{ width: 200 }}
                                        options={[
                                            { label: '反弹Shell', value: '反弹Shell' },
                                            { label: 'C2通信', value: 'C2通信' },
                                            { label: '数据外传', value: '数据外传' },
                                            { label: '恶意下载', value: '恶意下载' }
                                        ]}
                                    />
                                </Space>
                            </Col>
                            <Col>
                                <Space>
                                    <Button type="primary" icon={<SearchOutlined />}>
                                        查询
                                    </Button>
                                    <Button icon={<ReloadOutlined />}>
                                        重置
                                    </Button>
                                </Space>
                            </Col>
                        </Row>
                        <Table
                            columns={[
                                {
                                    title: '最近外联时间',
                                    dataIndex: 'lastConnectTime',
                                    key: 'lastConnectTime',
                                    sorter: (a, b) => new Date(a.lastConnectTime).getTime() - new Date(b.lastConnectTime).getTime(),
                                },
                                {
                                    title: '失陷主机',
                                    dataIndex: 'controlledHost',
                                    key: 'controlledHost',
                                },
                                {
                                    title: '失陷单位',
                                    dataIndex: 'department',
                                    key: 'department',
                                },
                                {
                                    title: '所属行业',
                                    dataIndex: 'industry',
                                    key: 'industry',
                                },
                                {
                                    title: '威胁类型',
                                    dataIndex: 'connectType',
                                    key: 'connectType',
                                },
                                {
                                    title: '外联次数',
                                    dataIndex: 'connectCount',
                                    key: 'connectCount',
                                    sorter: (a, b) => a.connectCount - b.connectCount,
                                }
                            ]}
                            dataSource={[
                                {
                                    key: '1',
                                    lastConnectTime: '2023-12-05 09:20:00',
                                    controlledHost: '192.***.***.109',
                                    department: '研******部',
                                    industry: '科研机构',
                                    connectType: 'C2通信',
                                    connectCount: 452
                                },
                                {
                                    key: '2',
                                    lastConnectTime: '2023-12-04 14:15:00',
                                    controlledHost: '192.***.***.110',
                                    department: '销******部',
                                    industry: '制造业',
                                    connectType: '反弹Shell',
                                    connectCount: 12
                                },
                                {
                                    key: '3',
                                    lastConnectTime: '2023-12-02 11:30:00',
                                    controlledHost: '192.***.***.111',
                                    department: '人******部',
                                    industry: '金融行业',
                                    connectType: '恶意下载',
                                    connectCount: 89
                                },
                                {
                                    key: '4',
                                    lastConnectTime: '2023-12-01 08:45:00',
                                    controlledHost: '192.***.***.112',
                                    department: '财******部',
                                    industry: '政府机构',
                                    connectType: '数据外传',
                                    connectCount: 234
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
                    </div>
                )}
            </div>
        ),
        frontalAttack: (
            <div>
                {attackTraceLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : (
                    <div>
                        <Row style={{ marginBottom: 16 }}>
                            <Col flex="auto">
                                <Space>
                                    <LabelSelect
                                        label="历史攻击单位"
                                        placeholder="请选择历史攻击单位"
                                        style={{ width: 300 }}
                                        options={[
                                            { label: '中******部', value: '中******部' },
                                            { label: '航******院', value: '航******院' },
                                            { label: '天******公司', value: '天******公司' },
                                            { label: '北******局', value: '北******局' }
                                        ]}
                                    />
                                    <LabelSelect
                                        label="攻击类型"
                                        placeholder="请选择"
                                        style={{ width: 200 }}
                                        options={[
                                            { label: 'SQL注入', value: 'SQL注入' },
                                            { label: 'XSS攻击', value: 'XSS攻击' },
                                            { label: 'DDOS攻击', value: 'DDOS攻击' },
                                            { label: '暴力破解', value: '暴力破解' }
                                        ]}
                                    />
                                </Space>
                            </Col>
                            <Col>
                                <Space>
                                    <Button type="primary" icon={<SearchOutlined />}>
                                        查询
                                    </Button>
                                    <Button icon={<ReloadOutlined />}>
                                        重置
                                    </Button>
                                </Space>
                            </Col>
                        </Row>
                        <Table
                            columns={[
                                {
                                    title: '最近攻击时间',
                                    dataIndex: 'lastAttackTime',
                                    key: 'lastAttackTime',
                                    sorter: (a, b) => new Date(a.lastAttackTime).getTime() - new Date(b.lastAttackTime).getTime(),
                                },
                                {
                                    title: '攻击目标',
                                    dataIndex: 'target',
                                    key: 'target',
                                },
                                {
                                    title: '历史攻击单位',
                                    dataIndex: 'historyTargets',
                                    key: 'historyTargets',
                                },
                                {
                                    title: '所属行业',
                                    dataIndex: 'industry',
                                    key: 'industry',
                                },
                                {
                                    title: '攻击类型',
                                    dataIndex: 'attackType',
                                    key: 'attackType',
                                },
                                {
                                    title: '攻击次数',
                                    dataIndex: 'attackCount',
                                    key: 'attackCount',
                                    sorter: (a, b) => a.attackCount - b.attackCount,
                                }
                            ]}
                            dataSource={[
                                {
                                    key: '1',
                                    lastAttackTime: '2023-12-01 15:30:00',
                                    target: '192.***.***.109',
                                    historyTargets: '北*******部',
                                    industry: '金融行业',
                                    attackType: 'SQL注入',
                                    attackTags: ['Metasploit', '冰蝎（Behinder）'],
                                    attackCount: 156
                                },
                                {
                                    key: '2',
                                    lastAttackTime: '2023-11-30 18:45:00',
                                    target: '192.***.***.109',
                                    historyTargets: '上*******院',
                                    industry: '教育行业',
                                    attackType: 'XSS攻击',
                                    attackTags: ['Ninja', '飞企互联FE业务协作平台ProxyServletUti文件读取漏洞'],
                                    attackCount: 89
                                },
                                {
                                    key: '3',
                                    lastAttackTime: '2023-11-28 11:20:00',
                                    target: '192.***.***.109',
                                    historyTargets: '中*******公司',
                                    industry: '政府机构',
                                    attackType: 'DDoS攻击',
                                    attackTags: ['Sliver', 'Cobalt Strike'],
                                    attackCount: 234
                                }
                            ]}
                            pagination={{
                                total: 3,
                                pageSize: 10,
                                showSizeChanger: true,
                                showQuickJumper: true,
                                showTotal: (total) => `共 ${total} 条记录`,
                            }}
                        />
                    </div>
                )}
            </div>
        ),
        dnsRecords: (
            <div>
                {dnsRecordsLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : renderDNSRecords()}
            </div>
        ),
        whois: (
            <div>
                {whoisLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : renderWhois()}
            </div>
        ),
        subdomains: (
            <div>
                {subdomainsLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : renderSubdomains()}
            </div>
        ),
        fingerprint: (
            <div>
                {fingerprintLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : renderFingerprint()}
            </div>
        ),
        ports: (
            <div>
                {portsLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : <RenderPorts />}
            </div>
        ),
        sameSegment: (
            <div>
                {sameSegmentLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : tabContentsRaw.sameSegment}
            </div>
        ),
        reverseDomain: (
            <div>
                {reverseDomainLoading ? (
                    <div style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <WaveLoading size={8} color="#1890ff" />
                    </div>
                ) : tabContentsRaw.reverseDomain}
            </div>
        )
    };

    // 攻击轨迹tab内容（包含子tabs）
    const attackTraceTabContent = (
        <div>
            <Tabs
                activeKey={attackTraceSubTabKey}
                onChange={setAttackTraceSubTabKey}
                items={[
                    {
                        key: 'frontalAttack',
                        label: (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                正向攻击
                                <span style={{
                                    backgroundColor: '#f3f3f3',
                                    color: '#666',
                                    padding: '0 8px',
                                    borderRadius: '10px',
                                    fontSize: '12px',
                                    minWidth: '20px',
                                    height: '20px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    1234
                                </span>
                            </span>
                        ),
                        children: tabContents.frontalAttack
                    },
                    {
                        key: 'compromisedExternal',
                        label: (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                失陷外联
                                <span style={{
                                    backgroundColor: '#f3f3f3',
                                    color: '#666',
                                    padding: '0 8px',
                                    borderRadius: '10px',
                                    fontSize: '12px',
                                    minWidth: '20px',
                                    height: '20px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    89
                                </span>
                            </span>
                        ),
                        children: tabContents.compromisedExternal
                    }
                ]}
            />
        </div>
    );

    const getFlagComponent = (country: string) => {
        const componentMap: { [key: string]: any } = {
            '美国': US,
            '中国': CN,
            '英国': GB,
            '法国': FR,
            '德国': DE,
            '俄罗斯': RU
        };
        return componentMap[country];
    };

    const uploadProps: UploadProps = {
        fileList,
        onChange: ({ fileList: newFileList }) => {
            setFileList(newFileList);
        },
        beforeUpload: (file) => {
            const isValidType = [
                'image/jpeg',
                'image/png',
                'image/gif',
                'application/pdf',
                'application/msword',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            ].includes(file.type);

            if (!isValidType) {
                message.error('只支持上传图片、PDF和Word文件！');
                return Upload.LIST_IGNORE;
            }

            if (fileList.length >= 5) {
                message.error('最多只能上传5个文件！');
                return Upload.LIST_IGNORE;
            }

            const isLt10M = file.size / 1024 / 1024 < 10;
            if (!isLt10M) {
                message.error('文件大小不能超过10MB！');
                return Upload.LIST_IGNORE;
            }

            return false; // 阻止自动上传
        },
        multiple: true,
    };

    const handleFeedback = async (values: any) => {
        console.log('Feedback values:', values);
        console.log('Uploaded files:', fileList);
        message.success('反馈提交成功');
        setFeedbackVisible(false);
        setFileList([]);
        feedbackForm.resetFields();
    };





    // 各厂商的通信样本数据
    const vendorSamples: Record<string, Array<{ key: string; hash: string }>> = {
        // 外联情报厂商
        '奇安信': [
            { key: '1', hash: 'd41d8cd98f00b204e9800998ecf8427e' },
            { key: '2', hash: '5d41402abc4b2a76b9719d911017c592' },
            { key: '3', hash: '098f6bcd4621d373cade4e832627b4f6' },
            { key: '4', hash: 'a94a8fe5ccb19ba61c4c0873d391e987982fbbd3' },
            { key: '5', hash: '7c4a8d09ca3762af61e59520943dc26494f8941b' }
        ],
        '腾讯': [
            { key: '1', hash: 'e10adc3949ba59abbe56e057f20f883e' },
            { key: '2', hash: '25f9e794323b453885f5181f1b624d0b' }
        ],
        '360': [
            { key: '1', hash: '96e79218965eb72c92a549dd5a330112' },
            { key: '2', hash: 'fcea920f7412b5da7be0cf42b8c93759' },
            { key: '3', hash: 'e3ceb5881a0a1fdaad01296d7554868d' }
        ],
        '阿里云': [
            { key: '1', hash: 'c81e728d9d4c2f636f067f89cc14862c' },
            { key: '2', hash: 'eccbc87e4b5ce2fe28308fd9f2a7baf3' }
        ],
        // 攻击情报厂商
        '公安一所': [
            { key: '1', hash: 'a1b2c3d4e5f678901234567890123456' },
            { key: '2', hash: 'b2c3d4e5f67890123456789012345678' },
            { key: '3', hash: 'c3d4e5f6789012345678901234567890' }
        ],
        '绿盟': [
            { key: '1', hash: 'd4e5f678901234567890123456789012' },
            { key: '2', hash: 'e5f67890123456789012345678901234' }
        ],
        '知道创宇': [
            { key: '1', hash: 'f6789012345678901234567890123456' },
            { key: '2', hash: '78901234567890123456789012345678' },
            { key: '3', hash: '89012345678901234567890123456789' },
            { key: '4', hash: '90123456789012345678901234567890' }
        ]
    };



    const handleVirusFamilyClick = (familyName: string) => {
        setCurrentVirusFamily(familyName);
        setVirusFamilyModalVisible(true);
    };

    // 处理攻击画像节点点击
    const handleAttackPortraitNodeClick = (nodeId: string) => {
        setExpandedNodes((prev) => {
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
    const handleAttackPortraitSubNodeClick = (nodeId: string) => {
        setExpandedSubNodes((prev) => {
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
    const { attackNodes, attackEdges } = useMemo(() => {
        // 如果超时显示空数据，返回空的 nodes 和 edges
        if (showEmptyData) {
            return { attackNodes: [], attackEdges: [] };
        }
        const nodes: any[] = [];
        const edges: any[] = [];

        const MAIN_NODE_WIDTH = 200; // 主节点宽度
        const CHILD_NODE_WIDTH = 140; // 子节点宽度
        const SUBCHILD_NODE_WIDTH = 300; // 子子节点宽度
        const CHILD_NODE_SPACING = 20; // 子节点之间的间距
        const SUBCHILD_NODE_SPACING = 20; // 子子节点之间的间距
        const GROUP_SPACING = 40; // 主节点组之间的间距
        const IP_Y = 50;
        const ACTIVITY_Y = 250; // 活跃状态节点Y位置（IP往下170）
        const MAIN_Y = 520; // 主节点Y位置（活跃状态节点往下200）
        const CHILD_Y = 670; // 子节点Y位置（主节点往下150）
        const SUBCHILD_Y = 820; // 子子节点Y位置（子节点往下150）
        const EDGE_COLOR = '#b1b1b7'; // 固定边的颜色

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
            const isExpanded = expandedNodes.has(config.id);
            const childCount = config.data.length;

            let groupWidth;
            if (isExpanded && childCount > 0) {
                // 展开时：子节点宽度 * 数量 + 间距 * (数量 - 1)
                groupWidth = childCount * CHILD_NODE_WIDTH + (childCount - 1) * CHILD_NODE_SPACING;
            } else {
                // 未展开时：使用主节点宽度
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
                isActivityNode: true,
                label: (
                    <div style={{ width: '100%', padding: '0 20px' }}>
                        <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '10px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img src="/images/huaxiang.png" alt="" style={{ width: '24px', height: '24px' }} />
                            <span>203.100.32.110</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px 20px', color: '#999' }}>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>首次攻击时间：2025-01-23 23:00</div>
                            <div style={{ fontSize: '12px', textAlign: 'left' }}>最近攻击时间：2026-01-03 21:33</div>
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
                            {/* 定义渐变 */}
                            <defs>
                                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#1890ff" stopOpacity="0.4" />
                                    <stop offset="100%" stopColor="#1890ff" stopOpacity="0.05" />
                                </linearGradient>
                            </defs>

                            {/* 背景网格 */}
                            <line x1={padding} y1={0} x2={padding} y2={chartHeight - 20} stroke="#e0e0e0" strokeWidth="1" />
                            <line x1={padding} y1={chartHeight - 20} x2={chartWidth - padding} y2={chartHeight - 20} stroke="#e0e0e0" strokeWidth="1" />

                            {/* 填充区域 */}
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

                            {/* 折线 */}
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

                            {/* 数据点 */}
                            {activityData.map((d, i) => {
                                const x = padding + (i / (activityData.length - 1)) * (chartWidth - 2 * padding);
                                const y = chartHeight - 20 - ((d.value / maxValue) * (chartHeight - 30));
                                // 只显示每3个月的标签，避免拥挤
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
            style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
            markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
        });

        // 添加主节点和子节点
        let currentX = startX;
        groupInfos.forEach(({ config, groupWidth, isExpanded, childCount }) => {
            // 计算主节点在其组内的居中位置
            const mainNodeX = currentX + groupWidth / 2 - MAIN_NODE_WIDTH / 2;

            // 添加主节点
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
                                // border: `1px solid ${config.borderColor}`,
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

            // 活跃状态节点到主节点的连接线（固定颜色）
            edges.push({
                id: `e-activity-${config.id}`,
                source: 'activity',
                target: config.id,
                type: 'smoothstep',
                style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
            });

            // 如果节点已展开，添加子节点
            if (isExpanded && childCount > 0) {
                // 计算子节点组的总宽度
                const childrenTotalWidth = childCount * CHILD_NODE_WIDTH + (childCount - 1) * CHILD_NODE_SPACING;
                // 计算主节点的中心X位置
                const mainNodeCenterX = mainNodeX + MAIN_NODE_WIDTH / 2;
                // 让子节点组的中心与主节点中心对齐
                const childrenStartX = mainNodeCenterX - childrenTotalWidth / 2;

                config.data.forEach((item: any, index: number) => {
                    const childId = item.id;
                    const childX = childrenStartX + index * (CHILD_NODE_WIDTH + CHILD_NODE_SPACING);
                    const hasChildren = item.children && item.children.length > 0;
                    const isSubExpanded = expandedSubNodes.has(childId);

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

                    // 主节点到子节点的连接线（固定颜色）
                    edges.push({
                        id: `e-${config.id}-${childId}`,
                        source: config.id,
                        target: childId,
                        type: 'smoothstep',
                        style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                        markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
                    });

                    // 如果子节点有children且已展开，添加子子节点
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

                            // 子节点到子子节点的连接线
                            edges.push({
                                id: `e-${childId}-${subChildId}`,
                                source: childId,
                                target: subChildId,
                                type: 'smoothstep',
                                style: { stroke: EDGE_COLOR, strokeWidth: 1, strokeDasharray: '5,5' },
                                markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR }
                            });
                        });
                    }
                });
            }

            // 更新当前 X 位置到下一个组
            currentX += groupWidth + GROUP_SPACING;
        });

        return { attackNodes: nodes, attackEdges: edges };
    }, [expandedNodes, expandedSubNodes, attackPortraitMockData, showEmptyData]);

    // 根据查询类型获取厂商列表
    const getVendorsByQueryType = () => {
        const vendors = [
            {
                name: '公安一所',
                logo: '/images/公安一所.png',
                threatLevel: 'red',
                confidenceLevel: 3,
                aptOrg: 'APT28',
                virusFamily: 'Fancy Bear间谍软件',
                firstSeen: '2024-12-01 10:00:00',
                lastSeen: '2024-12-11 12:03:44',
                expireTime: '2024-12-31 11:22:31',
                sampleCount: 3
            },
            {
                name: '奇安信',
                logo: '/images/奇安信.png',
                threatLevel: 'red',
                confidenceLevel: 3,
                aptOrg: 'Lazarus',
                virusFamily: 'Lockbit勒索病毒',
                firstSeen: '2024-12-01 10:00:00',
                lastSeen: '2024-12-11 12:03:44',
                expireTime: '2024-12-31 11:22:31',
                sampleCount: 5
            },
            {
                name: '华为情报',
                logo: '/images/华为.png',
                threatLevel: 'unknown',
                confidenceLevel: 0,
                aptOrg: '--',
                virusFamily: '--',
                firstSeen: '--',
                lastSeen: '--',
                expireTime: '--',
                sampleCount: 0
            },
            {
                name: '腾讯',
                logo: '/images/腾讯.png',
                threatLevel: 'orange',
                confidenceLevel: 2,
                aptOrg: 'APT29',
                virusFamily: 'Emotet木马',
                firstSeen: '2024-12-02 15:30:00',
                lastSeen: '2024-12-12 09:45:00',
                expireTime: '2024-12-30 15:30:00',
                sampleCount: 2
            },
            {
                name: '360',
                logo: '/images/360.png',
                threatLevel: 'red',
                confidenceLevel: 3,
                aptOrg: 'WannaCry',
                virusFamily: 'WannaCry勒索病毒',
                firstSeen: '2024-12-03 08:15:00',
                lastSeen: '2024-12-13 14:20:00',
                expireTime: '2024-12-29 08:15:00',
                sampleCount: 3
            },
            {
                name: '绿盟',
                logo: '/images/绿盟.png',
                threatLevel: 'green',
                confidenceLevel: 1,
                aptOrg: 'APT28',
                virusFamily: '--',
                firstSeen: '2024-12-04 11:20:00',
                lastSeen: '2024-12-14 16:10:00',
                expireTime: '2024-12-28 11:20:00',
                sampleCount: 1
            },
            {
                name: '阿里云',
                logo: '/images/阿里.png',
                threatLevel: 'orange',
                confidenceLevel: 2,
                aptOrg: '挖矿组织',
                virusFamily: '--',
                firstSeen: '2024-12-05 13:45:00',
                lastSeen: '2024-12-15 10:30:00',
                expireTime: '2024-12-27 13:45:00',
                sampleCount: 2
            },
            {
                name: '知道创宇',
                logo: '/images/知道创宇.png',
                threatLevel: 'red',
                confidenceLevel: 3,
                aptOrg: 'APT28',
                virusFamily: 'Fancy Bear间谍软件',
                firstSeen: '2024-12-06 07:30:00',
                lastSeen: '2024-12-16 12:15:00',
                expireTime: '2024-12-26 07:30:00',
                sampleCount: 4
            }
        ];
        return vendors;
    };

    // 病毒家族详细信息数据
    const virusFamilyDetails: Record<string, {
        name: string;
        type: string;
        description: string;
        firstSeen: string;
        threatLevel: string;
        targets: string[];
        techniques: string[];
        iocExamples: string[];
    }> = {
        'Lockbit勒索病毒': {
            name: 'Lockbit勒索病毒',
            type: '勒索软件',
            description: 'Lockbit是一个高度复杂的勒索软件家族，以其快速加密能力和双重勒索策略而闻名。该恶意软件主要针对企业网络，通过加密关键文件并要求支付赎金来获取解密密钥。',
            firstSeen: '2019年9月',
            threatLevel: '高危',
            targets: ['企业网络', '政府机构', '医疗机构', '金融机构'],
            techniques: ['网络钓鱼', '漏洞利用', '横向移动', '权限提升'],
            iocExamples: ['lockbit.exe', 'lockbit.bit', '*.lockbit']
        },
        'Emotet木马': {
            name: 'Emotet木马',
            type: '银行木马',
            description: 'Emotet是一种模块化的银行木马，最初设计用于窃取银行凭证。它通过垃圾邮件传播，能够下载其他恶意软件，并作为其他威胁的传播媒介。',
            firstSeen: '2014年',
            threatLevel: '高危',
            targets: ['银行用户', '企业员工', '政府机构'],
            techniques: ['垃圾邮件', '宏病毒', '凭证窃取', '模块化加载'],
            iocExamples: ['emotet.exe', 'emotet.dll', '*.emotet']
        },
        'WannaCry勒索病毒': {
            name: 'WannaCry勒索病毒',
            type: '勒索软件',
            description: 'WannaCry是一个全球性的勒索软件攻击，利用Windows SMB协议的漏洞进行传播。它在2017年造成了全球性的网络安全事件，影响了超过150个国家的30多万台计算机。',
            firstSeen: '2017年5月',
            threatLevel: '高危',
            targets: ['Windows系统', '企业网络', '医疗机构', '政府机构'],
            techniques: ['漏洞利用', '蠕虫传播', '文件加密', '勒索'],
            iocExamples: ['wcry.exe', '@WanaDecryptor@.exe', '*.wcry']
        },
        'Fancy Bear间谍软件': {
            name: 'Fancy Bear间谍软件',
            type: '高级持续性威胁(APT)',
            description: 'Fancy Bear是一个与俄罗斯政府相关的APT组织，专门从事网络间谍活动。该组织使用多种恶意软件工具进行长期的情报收集和网络渗透。',
            firstSeen: '2007年',
            threatLevel: '高危',
            targets: ['政府机构', '军事组织', '外交部门', '媒体机构'],
            techniques: ['鱼叉式钓鱼', '零日漏洞', '凭证窃取', '数据窃取'],
            iocExamples: ['x-agent.exe', 'x-tunnel.exe', '*.bear']
        }
    };

    // 威胁类型数据
    const vendorThreatTypes: Record<string, string[]> = {
        // 外联情报厂商
        '奇安信': ['远控木马类', '勒索软件', '间谍软件', '钓鱼网站', '挖矿木马', '后门程序'],
        '腾讯': ['钓鱼网站', '恶意软件', '网络攻击'],
        '360': ['勒索软件', '木马程序', '病毒'],
        '阿里云': ['挖矿木马', 'DDoS攻击', '数据窃取'],
        // 攻击情报厂商
        '公安一所': ['APT攻击', '网络间谍', '数据窃取', '恶意代码'],
        '绿盟': ['恶意软件', '网络攻击', '漏洞利用', '社会工程学'],
        '知道创宇': ['网络钓鱼', '恶意链接', '欺诈网站', '恶意广告']
    };

    if (!query || !queryType) {
        return null;
    }

    return (
        <div style={{ maxWidth: '100%', overflow: 'hidden' }}>
            <Row gutter={[24, 24]}>
                <Col span={24}>
                    <Row gutter={16} align="middle" wrap={false}>
                        <Col flex="auto" style={{ minWidth: 0 }}>
                            <Dropdown
                                menu={{
                                    items: searchHistory.map((item, index) => ({
                                        key: index,
                                        label: (
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    padding: '4px 8px',
                                                    borderRadius: '4px',
                                                    transition: 'background-color 0.2s'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.backgroundColor = '#f5f5f5';
                                                    const deleteBtn = e.currentTarget.querySelector('.delete-btn') as HTMLElement;
                                                    if (deleteBtn) {
                                                        deleteBtn.style.opacity = '1';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                    const deleteBtn = e.currentTarget.querySelector('.delete-btn') as HTMLElement;
                                                    if (deleteBtn) {
                                                        deleteBtn.style.opacity = '0';
                                                    }
                                                }}
                                            >
                                                <span style={{ flex: 1 }}>{item}</span>
                                                <Button
                                                    className="delete-btn"
                                                    type="text"
                                                    size="small"
                                                    icon={<DeleteOutlined />}
                                                    onClick={(e) => handleDeleteSearchHistory(index, e)}
                                                    style={{
                                                        padding: '0 4px',
                                                        height: 'auto',
                                                        color: '#999',
                                                        opacity: 0,
                                                        transition: 'opacity 0.2s'
                                                    }}
                                                />
                                            </div>
                                        ),
                                    })),
                                }}
                                trigger={['click']}
                                placement="bottomLeft"
                            >
                                <Input
                                    placeholder={'请输入IP / 域名 / URL'}
                                    style={{ height: 40, border: '1px solid #f0f0f0', fontSize: 14, padding: '0 16px', boxShadow: 'none' }}
                                    styles={{
                                        input: { boxShadow: 'none' }
                                    }}
                                    defaultValue={query}
                                />
                            </Dropdown>
                        </Col>
                        <Col flex="none">
                            <Button icon={<SearchOutlined />} type={'default'} style={{ height: 40, fontSize: 14, padding: '0 24px' }}
                                onClick={() => {
                                }}
                            >
                                情报查询
                            </Button>
                        </Col>
                    </Row>
                </Col>
                {/* 威胁情报概览卡片 */}
                <Col span={24}>
                    <Card style={{ overflow: 'visible', position: 'relative' }}>
                        {basicInfoLoading && (
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                backdropFilter: 'blur(4px)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                zIndex: 10,
                                borderRadius: '8px'
                            }}>
                                <WaveLoading size={12} color="#1890ff" />
                            </div>
                        )}
                        <Row gutter={24} align="top">
                            {/* 左侧 - 固定宽度186px */}
                            <Col flex="0 0 186px" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', gap: 8 }}>
                                <img
                                    src={randomStatusImage}
                                    alt="威胁状态"
                                    style={{ width: '100%', height: 'auto', maxWidth: '186px' }}
                                />
                                <div style={{ fontSize: 24, color: '#666', fontWeight: 500, marginTop: 12 }}>{showEmptyData ? '-' : '2/7'}</div>
                            </Col>

                            {/* 中间 - 根据inputType调整宽度 */}
                            <Col flex="auto" style={{
                                minWidth: 0,
                                maxWidth: inputType === 'ip' ? 'calc(100% - 390px)' : undefined
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', marginBottom: 12, flexWrap: 'wrap', gap: 12 }}>
                                    <Tooltip title="点击复制">
                                        <div
                                            style={{
                                                fontSize: query.length > 100 ? 14 : query.length > 50 ? 20 : 32,
                                                fontWeight: 600,
                                                color: '#262626',
                                                maxWidth: '600px',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis',
                                                whiteSpace: 'nowrap',
                                                cursor: 'pointer'
                                            }}
                                            title={query}
                                            onClick={() => {
                                                if (query) {
                                                    navigator.clipboard.writeText(query);
                                                    message.success('已复制');
                                                }
                                            }}
                                        >
                                            {query}
                                        </div>
                                    </Tooltip>
                                    <Tooltip title="研判">
                                        <div style={{
                                            width: 32,
                                            height: 32,
                                            borderRadius: '50%',
                                            backgroundColor: '#e6f7ff',
                                            color: '#1890ff',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer'
                                        }}>
                                            <RiMicroscopeLine size={16} />
                                        </div>
                                    </Tooltip>
                                    <Button
                                        type="primary"
                                        icon={<RiFileTextLine size={16} />}
                                        onClick={() => setFeedbackVisible(true)}
                                    >
                                        误报反馈
                                    </Button>
                                </div>
                                <div style={{ fontSize: 14, color: '#666', marginBottom: 12 }}>
                                    {showEmptyData ? (
                                        <span>7家情报源综合分析：- 家 判定恶意 | - 家 判定安全 | - 家 判定未知</span>
                                    ) : (() => {
                                        // 生成三个随机数，总和为7
                                        const malicious = Math.floor(Math.random() * 8); // 0-7
                                        const safe = Math.floor(Math.random() * (8 - malicious)); // 0到(7-malicious)
                                        const unknown = 7 - malicious - safe; // 剩余的数量
                                        return (
                                            <>
                                                7家情报源综合分析：
                                                <span style={{ color: '#1890ff' }}>{malicious}家</span> 判定恶意 <span style={{ margin: '0 8px' }}>|</span> <span style={{ color: '#1890ff' }}>{safe}家</span> 判定安全 <span style={{ margin: '0 8px' }}>|</span> <span style={{ color: '#1890ff' }}>{unknown}家</span> 判定未知
                                            </>
                                        );
                                    })()}
                                </div>
                                <div style={{ marginBottom: 16 }}>
                                    {showEmptyData ? (
                                        <Space size={8}>
                                            <Tag color="default" style={{ color: '#999', borderColor: '#d9d9d9' }}>受控外联</Tag>
                                            <Tag color="default" style={{ color: '#999', borderColor: '#d9d9d9' }}>正向攻击</Tag>
                                            <Tag color="default" style={{ color: '#999', borderColor: '#d9d9d9' }}>本地黑名单</Tag>
                                            <Tag color="default" style={{ color: '#999', borderColor: '#d9d9d9' }}>本地白名单</Tag>
                                            <Tag color="default" style={{ color: '#999', borderColor: '#d9d9d9' }}>私有情报</Tag>
                                        </Space>
                                    ) : (() => {
                                        // 随机决定哪些标签是激活状态
                                        const tags = [
                                            { label: '受控外联', active: Math.random() > 0.5 },
                                            { label: '正向攻击', active: Math.random() > 0.5 },
                                            { label: '本地黑名单', active: Math.random() > 0.5 },
                                            { label: '本地白名单', active: Math.random() > 0.5 },
                                            { label: '私有情报', active: Math.random() > 0.5 }
                                        ];
                                        const hasJudged = Math.random() > 0.5; // 是否已研判
                                        return (
                                            <Space size={8}>
                                                {tags.map((tag, index) => (
                                                    <Tag
                                                        key={index}
                                                        color={tag.active ? 'red' : 'default'}
                                                        style={{
                                                            color: tag.active ? undefined : '#999',
                                                            borderColor: tag.active ? undefined : '#d9d9d9'
                                                        }}
                                                    >
                                                        {tag.label}
                                                    </Tag>
                                                ))}
                                                {hasJudged && (
                                                    <Tag color="blue">已研判</Tag>
                                                )}
                                            </Space>
                                        );
                                    })()}
                                </div>

                                {/* 描述数据区域 */}
                                {(inputType === 'domain' || inputType === 'url') && (
                                    <div style={{
                                        background: 'linear-gradient(to right, #f0f7ff 0%, rgba(240, 247, 255, 0) 100%)',
                                        padding: '16px',
                                        borderRadius: '4px',
                                        overflow: 'hidden'
                                    }}>
                                        <Row gutter={[24, 12]} style={{ maxWidth: '100%' }}>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>注册时间：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '2023-01-15 10:30:00'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>过期时间：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '2024-01-15 10:30:00'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>域名注册商：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '阿里云'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>域名服务器：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : 'ns3.4cun.com; ns4.4cun.com'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>域名注册邮箱：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : 'admin@example.com'}</span>
                                                </div>
                                            </Col>
                                        </Row>
                                    </div>
                                )}

                                {/* IP 信息数据区域 - 仅IP搜索时显示 */}
                                {inputType === 'ip' && (
                                    <div style={{
                                        background: 'linear-gradient(to right, #f0f7ff 0%, rgba(240, 247, 255, 0) 100%)',
                                        padding: '16px',
                                        borderRadius: '4px',
                                        overflow: 'hidden'
                                    }}>
                                        <Row gutter={[24, 12]} style={{ maxWidth: '100%' }}>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>归属地：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '中国 北京'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>经纬度：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '116.4074, 39.9042'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>ASN：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : 'AS4134 China Telecom'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>运营商：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : '中国电信'}</span>
                                                </div>
                                            </Col>
                                            <Col span={8}>
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <span style={{ color: '#8c8c8c', fontSize: 14, whiteSpace: 'nowrap' }}>资产标签：</span>
                                                    <span style={{ color: '#262626', fontSize: 14 }}>{showEmptyData ? '-' : 'Web服务器, 数据库'}</span>
                                                </div>
                                            </Col>
                                        </Row>
                                    </div>
                                )}
                            </Col>

                        </Row>

                        {/* 右侧地图 - 使用绝对定位固定在右边 - 仅IP搜索时显示 */}
                        {inputType === 'ip' && (
                            <div style={{
                                position: 'absolute',
                                top: 24,
                                right: 24,
                                width: '456px',
                                maxHeight: '100%',
                                display: 'flex',
                                alignItems: 'flex-start',
                            }}>
                                <img
                                    src="/images/map.png"
                                    alt="地图"
                                    style={{
                                        width: '100%',
                                        height: 'auto',
                                        maxHeight: '230px',
                                        objectFit: 'contain',
                                        display: 'block'
                                    }}
                                />
                            </div>
                        )}
                    </Card>
                </Col>

                {/* 多源威胁情报卡片 */}
                <Col span={24}>
                    <Card
                        title={
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <span>多源威胁情报</span>
                                    <Radio.Group
                                        value={intelligenceFilter}
                                        onChange={(e) => setIntelligenceFilter(e.target.value)}
                                    >
                                        <Radio value="全部情报">全部情报</Radio>
                                        <Radio value="受控外联">受控外联</Radio>
                                        <Radio value="正向攻击">正向攻击</Radio>
                                    </Radio.Group>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <Button
                                        onClick={() => setHistoryDrawerVisible(true)}
                                    >
                                        情报变更历史
                                    </Button>
                                    <Segmented
                                        options={[
                                            { label: <AppstoreOutlined />, value: 'grid' },
                                            { label: <UnorderedListOutlined />, value: 'list' }
                                        ]}
                                        value={viewMode}
                                        onChange={(value) => setViewMode(value as string)}
                                        size="middle"
                                    />
                                </div>
                            </div>
                        }
                        style={{ borderRadius: 8, overflow: 'visible' }}
                    >
                        {viewMode === 'grid' ? (
                            <div style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '16px',
                                maxWidth: '100%',
                                width: '100%'
                            }}>
                                {getVendorsByQueryType().map((vendor) => {
                                    // 为每个厂商生成独立的随机状态
                                    const vendorPulseRandom = Math.random();
                                    let vendorPulseStatus: 'alive' | 'inactive' | 'managed' | 'unknown';
                                    if (vendorPulseRandom < 0.25) {
                                        vendorPulseStatus = 'alive';
                                    } else if (vendorPulseRandom < 0.5) {
                                        vendorPulseStatus = 'inactive';
                                    } else if (vendorPulseRandom < 0.75) {
                                        vendorPulseStatus = 'managed';
                                    } else {
                                        vendorPulseStatus = 'unknown';
                                    }
                                    const vendorPulseStatusText =
                                        vendorPulseStatus === 'alive' ? '存活' :
                                            vendorPulseStatus === 'inactive' ? '失活' :
                                                vendorPulseStatus === 'managed' ? '被安全机构托管' :
                                                    '未知';
                                    const showJudgedBadge = Math.random() > 0.5;

                                    return (
                                        <div key={vendor.name} style={{
                                            flex: '1 1 calc(25% - 12px)',
                                            minWidth: '280px',
                                            maxWidth: '100%',
                                            height: '100%'
                                        }}>
                                            <VendorCardWithLoading vendor={vendor.name} isLoading={vendorLoadingStates[vendor.name]}>
                                                <Card type="inner"
                                                    style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'visible', position: 'relative' }}
                                                    styles={{ body: { padding: '16px', overflow: 'visible' } }}
                                                >
                                                    {/* 标题区域 */}
                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <img src={vendor.logo} alt={vendor.name} style={{ width: 32, height: 32 }} />
                                                            <span style={{ fontSize: 16, fontWeight: 500, color: '#262626' }}>{vendor.name}</span>
                                                            {showJudgedBadge && (
                                                                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '4px', width: 36, height: 36 }}>
                                                                    <RiAlbumLine size={24} color="#1890ff" />
                                                                    <RiAlbumLine size={16} color="#1890ff" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
                                                                    <span style={{
                                                                        position: 'absolute',
                                                                        fontSize: '8px',
                                                                        color: '#1890ff',
                                                                        fontWeight: 600,
                                                                        transform: 'rotate(15deg) translate(-50%, -50%)',
                                                                        whiteSpace: 'nowrap',
                                                                        top: 'calc(50% + 3px)',
                                                                        left: 'calc(50% - 1px)',
                                                                        transformOrigin: 'center center',
                                                                        backgroundColor: '#fff',
                                                                        padding: '0 1px',
                                                                        lineHeight: 1,
                                                                        borderRadius: '2px',
                                                                        zIndex: 1
                                                                    }}>已研判</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                            {/* 攻击类型tag */}
                                                            {vendor.name !== '华为情报' && (() => {
                                                                const isGonganYisuo = vendor.name === '公安一所';
                                                                const attackType = isGonganYisuo ? '正向攻击' : '受控外联';
                                                                return (
                                                                    <Tag
                                                                        icon={<ArrowUpOutlined style={isGonganYisuo ? { transform: 'rotate(180deg)' } : {}} />}
                                                                        color="red"
                                                                        bordered={false}
                                                                        style={{ fontSize: '12px', padding: '2px 6px' }}
                                                                    >
                                                                        {attackType}
                                                                    </Tag>
                                                                );
                                                            })()}
                                                            {/* 威胁等级tag */}
                                                            {showEmptyData ? (
                                                                <Tag color="default" style={{ fontSize: '12px', padding: '2px 6px' }}>
                                                                    -
                                                                </Tag>
                                                            ) : vendor.threatLevel === 'unknown' ? (
                                                                <>
                                                                    <Tag color="default" style={{ fontSize: '12px', padding: '2px 6px' }}>
                                                                        未知
                                                                    </Tag>
                                                                    <div style={{ position: 'relative', display: 'inline-block' }}>
                                                                        <Tag
                                                                            color="default"
                                                                            style={{ fontSize: '12px', padding: '2px 6px' }}
                                                                            onMouseEnter={(e) => {
                                                                                const tooltip = e.currentTarget.parentElement?.querySelector('.expired-tooltip') as HTMLElement;
                                                                                if (tooltip) {
                                                                                    tooltip.style.opacity = '1';
                                                                                    tooltip.style.visibility = 'visible';
                                                                                }
                                                                            }}
                                                                            onMouseLeave={(e) => {
                                                                                const tooltip = e.currentTarget.parentElement?.querySelector('.expired-tooltip') as HTMLElement;
                                                                                if (tooltip) {
                                                                                    tooltip.style.opacity = '0';
                                                                                    tooltip.style.visibility = 'hidden';
                                                                                }
                                                                            }}
                                                                        >
                                                                            过期情报
                                                                        </Tag>
                                                                        <div
                                                                            className="expired-tooltip"
                                                                            style={{
                                                                                position: 'absolute',
                                                                                top: '100%',
                                                                                left: '50%',
                                                                                transform: 'translateX(-50%)',
                                                                                marginTop: '8px',
                                                                                backgroundColor: '#fff',
                                                                                border: '1px solid #d9d9d9',
                                                                                borderRadius: '6px',
                                                                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                                                                padding: '12px',
                                                                                zIndex: 1000,
                                                                                opacity: 0,
                                                                                visibility: 'hidden',
                                                                                transition: 'all 0.2s ease',
                                                                                minWidth: '450px'
                                                                            }}
                                                                            onMouseEnter={(e) => {
                                                                                e.currentTarget.style.opacity = '1';
                                                                                e.currentTarget.style.visibility = 'visible';
                                                                            }}
                                                                            onMouseLeave={(e) => {
                                                                                e.currentTarget.style.opacity = '0';
                                                                                e.currentTarget.style.visibility = 'hidden';
                                                                            }}
                                                                        >
                                                                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                                                                                <thead>
                                                                                    <tr style={{ backgroundColor: '#fafafa' }}>
                                                                                        <th style={{ padding: '8px 12px', color: '#262626', fontWeight: 500, textAlign: 'left', borderBottom: '1px solid #f0f0f0', minWidth: '100px' }}>过期时间</th>
                                                                                        <th style={{ padding: '8px 12px', color: '#262626', fontWeight: 500, textAlign: 'left', borderBottom: '1px solid #f0f0f0', width: '110px' }}>威胁类型</th>
                                                                                        <th style={{ padding: '8px 12px', color: '#262626', fontWeight: 500, textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>情报标签</th>
                                                                                    </tr>
                                                                                </thead>
                                                                                <tbody>
                                                                                    <tr>
                                                                                        <td style={{ padding: '8px 12px', color: '#8c8c8c', minWidth: '100px', verticalAlign: 'top' }}>
                                                                                            <div>2024-01-15</div>
                                                                                            <div>10:30:00</div>
                                                                                        </td>
                                                                                        <td style={{ padding: '8px 12px', color: '#262626', width: '110px', verticalAlign: 'top' }}>操作系统暴力破解攻击</td>
                                                                                        <td style={{ padding: '8px 12px' }}>
                                                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                                                                <Tooltip title="热点">
                                                                                                    <Tag
                                                                                                        style={{
                                                                                                            fontSize: '11px',
                                                                                                            padding: '2px 4px',
                                                                                                            display: 'flex',
                                                                                                            alignItems: 'center',
                                                                                                            justifyContent: 'center',
                                                                                                            cursor: 'pointer',
                                                                                                            backgroundColor: '#f0f5ff',
                                                                                                            border: 'none'
                                                                                                        }}
                                                                                                    >
                                                                                                        <FireIcon size={10} />
                                                                                                    </Tag>
                                                                                                </Tooltip>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    恶意IP
                                                                                                </Tag>
                                                                                            </div>
                                                                                        </td>
                                                                                    </tr>
                                                                                    <tr>
                                                                                        <td style={{ padding: '8px 12px', color: '#8c8c8c', minWidth: '100px', verticalAlign: 'top' }}>
                                                                                            <div>2024-02-20</div>
                                                                                            <div>11:30:00</div>
                                                                                        </td>
                                                                                        <td style={{ padding: '8px 12px', color: '#262626', width: '110px', verticalAlign: 'top' }}>恶意软件</td>
                                                                                        <td style={{ padding: '8px 12px' }}>
                                                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                                                                <Tooltip title="热点">
                                                                                                    <Tag
                                                                                                        style={{
                                                                                                            fontSize: '11px',
                                                                                                            padding: '2px 4px',
                                                                                                            display: 'flex',
                                                                                                            alignItems: 'center',
                                                                                                            justifyContent: 'center',
                                                                                                            cursor: 'pointer',
                                                                                                            backgroundColor: '#f0f5ff',
                                                                                                            border: 'none'
                                                                                                        }}
                                                                                                    >
                                                                                                        <FireIcon size={10} />
                                                                                                    </Tag>
                                                                                                </Tooltip>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    可疑域名
                                                                                                </Tag>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    C2服务器
                                                                                                </Tag>
                                                                                            </div>
                                                                                        </td>
                                                                                    </tr>
                                                                                    <tr>
                                                                                        <td style={{ padding: '8px 12px', color: '#8c8c8c', minWidth: '100px', verticalAlign: 'top' }}>
                                                                                            <div>2024-03-10</div>
                                                                                            <div>12:30:00</div>
                                                                                        </td>
                                                                                        <td style={{ padding: '8px 12px', color: '#262626', width: '110px', verticalAlign: 'top' }}>钓鱼攻击</td>
                                                                                        <td style={{ padding: '8px 12px' }}>
                                                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                                                                <Tooltip title="热点">
                                                                                                    <Tag
                                                                                                        style={{
                                                                                                            fontSize: '11px',
                                                                                                            padding: '2px 4px',
                                                                                                            display: 'flex',
                                                                                                            alignItems: 'center',
                                                                                                            justifyContent: 'center',
                                                                                                            cursor: 'pointer',
                                                                                                            backgroundColor: '#f0f5ff',
                                                                                                            border: 'none'
                                                                                                        }}
                                                                                                    >
                                                                                                        <FireIcon size={10} />
                                                                                                    </Tag>
                                                                                                </Tooltip>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    钓鱼网站
                                                                                                </Tag>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    垃圾邮件
                                                                                                </Tag>
                                                                                                <Tag color="default" style={{ fontSize: '11px', padding: '1px 4px' }}>
                                                                                                    僵尸网络
                                                                                                </Tag>
                                                                                            </div>
                                                                                        </td>
                                                                                    </tr>
                                                                                </tbody>
                                                                            </table>
                                                                        </div>
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                <Tag
                                                                    style={{
                                                                        fontSize: '12px',
                                                                        padding: '2px 6px',
                                                                        backgroundColor: showEmptyData ? undefined : (vendor.threatLevel === 'red' || vendor.threatLevel === 'orange' ? '#ff0000' : vendor.threatLevel === 'green' ? '#52c41a' : undefined),
                                                                        color: showEmptyData ? undefined : (vendor.threatLevel === 'red' || vendor.threatLevel === 'orange' || vendor.threatLevel === 'green' ? '#fff' : undefined),
                                                                        border: showEmptyData ? undefined : (vendor.threatLevel === 'red' || vendor.threatLevel === 'orange' ? '1px solid #ff0000' : vendor.threatLevel === 'green' ? '1px solid #52c41a' : undefined)
                                                                    }}
                                                                >
                                                                    {showEmptyData ? '-' : (vendor.threatLevel === 'red' ? '恶意' : vendor.threatLevel === 'orange' ? '恶意' : vendor.threatLevel === 'green' ? '安全' : '安全')}
                                                                </Tag>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div style={{ backgroundColor: '#fafafa', padding: '16px', borderRadius: '6px', height: '100%', display: 'flex', flexDirection: 'column' }}>
                                                        {/* 威胁类型 */}
                                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0' }}>
                                                            <span style={{ fontSize: 14, color: '#8c8c8c', fontWeight: 500, minWidth: '60px' }}>威胁类型</span>
                                                            <span style={{ fontSize: 14, color: '#262626' }}>
                                                                {showEmptyData || vendor.threatLevel === 'unknown' ? '-' : 'DDoS攻击'}
                                                            </span>
                                                        </div>

                                                        {/* 病毒家族 */}
                                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0' }}>
                                                            <span style={{ fontSize: 14, color: '#8c8c8c', fontWeight: 500, minWidth: '60px' }}>病毒家族</span>
                                                            {showEmptyData || vendor.threatLevel === 'unknown' ? (
                                                                <span style={{ fontSize: 14, color: '#262626' }}>-</span>
                                                            ) : (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', flex: 1, maxWidth: 'calc(100% - 72px)' }}>
                                                                    {(() => {
                                                                        const virusTags = [
                                                                            vendor.virusFamily !== '--' ? vendor.virusFamily : '--',
                                                                            '木马程序',
                                                                            '勒索软件',
                                                                            '间谍软件'
                                                                        ].filter(tag => tag !== '--');

                                                                        // 动态计算能显示的tag数量
                                                                        const maxVisible = virusTags.length <= 2 ? virusTags.length : 1;
                                                                        const visibleTags = virusTags.slice(0, maxVisible);
                                                                        const hiddenCount = virusTags.length - maxVisible;

                                                                        return (
                                                                            <>
                                                                                {visibleTags.map((tag, index) => (
                                                                                    <Tag
                                                                                        key={index}
                                                                                        color="geekblue"
                                                                                        bordered={false}
                                                                                        style={{
                                                                                            cursor: index === 0 && vendor.virusFamily !== '--' ? 'pointer' : 'default'
                                                                                        }}
                                                                                        onClick={index === 0 && vendor.virusFamily !== '--' ? () => handleVirusFamilyClick(vendor.virusFamily) : undefined}
                                                                                    >
                                                                                        {tag}
                                                                                    </Tag>
                                                                                ))}
                                                                                {hiddenCount > 0 && (
                                                                                    <Tag
                                                                                        color="geekblue"
                                                                                        bordered={false}
                                                                                    >
                                                                                        +{hiddenCount}
                                                                                    </Tag>
                                                                                )}
                                                                            </>
                                                                        );
                                                                    })()}
                                                                </div>
                                                            )}
                                                        </div>
                                                        {/* 情报标签 */}
                                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0' }}>
                                                            <span style={{ fontSize: 14, color: '#8c8c8c', fontWeight: 500, minWidth: '60px' }}>情报标签</span>
                                                            {showEmptyData || vendor.threatLevel === 'unknown' ? (
                                                                <span style={{ fontSize: 14, color: '#262626' }}>-</span>
                                                            ) : (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', flex: 1, maxWidth: 'calc(100% - 10px)' }}>
                                                                    {(() => {
                                                                        const intelTags = ['APT组织', 'C2服务器', '僵尸网络', '钓鱼网站', '恶意域名', '远控木马'];
                                                                        // 动态计算能显示的tag数量
                                                                        const maxVisible = intelTags.length <= 2 ? intelTags.length : 1;
                                                                        const visibleTags = intelTags.slice(0, maxVisible);
                                                                        const hiddenCount = intelTags.length - maxVisible;

                                                                        return (
                                                                            <>
                                                                                {/* 火苗icon标签 */}
                                                                                <Tooltip title="热点">
                                                                                    <Tag
                                                                                        color="geekblue"
                                                                                        bordered={false}
                                                                                        style={{
                                                                                            padding: '2px 6px',
                                                                                            display: 'flex',
                                                                                            alignItems: 'center',
                                                                                            justifyContent: 'center',
                                                                                            cursor: 'pointer'
                                                                                        }}
                                                                                    >
                                                                                        <FireIcon size={12} />
                                                                                    </Tag>
                                                                                </Tooltip>
                                                                                {visibleTags.map((tag, index) => (
                                                                                    <Tag key={index} color="geekblue" bordered={false}>
                                                                                        {tag}
                                                                                    </Tag>
                                                                                ))}
                                                                                {hiddenCount > 0 && (
                                                                                    <Tag color="geekblue" bordered={false}>
                                                                                        +{hiddenCount}
                                                                                    </Tag>
                                                                                )}
                                                                            </>
                                                                        );
                                                                    })()}
                                                                </div>
                                                            )}
                                                        </div>
                                                        {/* 存活状态 */}
                                                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 0' }}>
                                                            <span style={{ fontSize: 14, color: '#8c8c8c', fontWeight: 500, minWidth: '60px' }}>存活状态</span>
                                                            <span style={{ fontSize: 14, color: '#262626' }}>{showEmptyData ? '-' : vendorPulseStatusText}</span>
                                                        </div>
                                                    </div>

                                                </Card>
                                            </VendorCardWithLoading>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <Table
                                dataSource={getVendorsByQueryType().map((vendor) => {
                                    // 为每个厂商生成独立的随机状态
                                    const vendorPulseRandom = Math.random();
                                    let vendorPulseStatus: 'alive' | 'inactive' | 'managed' | 'unknown';
                                    if (vendorPulseRandom < 0.25) {
                                        vendorPulseStatus = 'alive';
                                    } else if (vendorPulseRandom < 0.5) {
                                        vendorPulseStatus = 'inactive';
                                    } else if (vendorPulseRandom < 0.75) {
                                        vendorPulseStatus = 'managed';
                                    } else {
                                        vendorPulseStatus = 'unknown';
                                    }
                                    const vendorMicroscopeStatus = Math.random() > 0.5;

                                    return {
                                        key: vendor.name,
                                        vendor: vendor.name,
                                        logo: vendor.logo,
                                        pulseStatus: showEmptyData ? 'unknown' : vendorPulseStatus,
                                        microscopeStatus: showEmptyData ? false : vendorMicroscopeStatus,
                                        intelType: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '未知' : (vendor.threatLevel === 'green' ? '安全' : '恶意')),
                                        threatLevel: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '-' : vendor.threatLevel),
                                        confidenceLevel: showEmptyData ? 0 : vendor.confidenceLevel,
                                        threatType: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '-' : 'DDoS攻击'),
                                        virusFamily: showEmptyData ? '-' : (vendor.virusFamily === '--' ? '-' : vendor.virusFamily),
                                        intelTags: showEmptyData ? [] : (vendor.threatLevel === 'unknown' ? [] : [
                                            { label: 'APT组织', type: 'geekblue' },
                                            { label: 'C2服务器', type: 'geekblue' },
                                            { label: '僵尸网络', type: 'geekblue' },
                                            { label: '钓鱼网站', type: 'geekblue' },
                                            { label: '恶意域名', type: 'geekblue' },
                                            { label: '远控木马', type: 'geekblue' }
                                        ]),
                                        protocol: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '-' : 'HTTP'),
                                        affectedSystem: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '-' : ['Windows 10', 'Windows Server 2016', 'Linux Ubuntu 20.04']),
                                        remoteControlType: showEmptyData ? '-' : (vendor.threatLevel === 'unknown' ? '-' : 'C2通信'),
                                        lastActiveTime: showEmptyData ? '-' : (vendor.lastSeen === '--' ? '-' : vendor.lastSeen),
                                        firstSeenTime: showEmptyData ? '-' : (vendor.firstSeen === '--' ? '-' : vendor.firstSeen),
                                        relatedInfo: showEmptyData ? 0 : vendor.sampleCount
                                    };
                                })}
                                columns={[
                                    {
                                        title: '厂商',
                                        dataIndex: 'vendor',
                                        key: 'vendor',
                                        width: 120,
                                        fixed: 'left',
                                        render: (text: string, record: any) => (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <img src={record.logo} alt={text} style={{ width: 24, height: 24 }} />
                                                <span>{text}</span>
                                            </div>
                                        )
                                    },
                                    {
                                        title: '情报类型',
                                        dataIndex: 'intelType',
                                        key: 'intelType',
                                        width: 100,
                                        render: (text: string) => {
                                            if (text === '未知') {
                                                return <Tag color="default">未知</Tag>;
                                            }
                                            if (text === '恶意') {
                                                return (
                                                    <Tag
                                                        style={{
                                                            backgroundColor: '#ff0000',
                                                            color: '#fff',
                                                            border: '1px solid #ff0000'
                                                        }}
                                                    >
                                                        恶意
                                                    </Tag>
                                                );
                                            }
                                            if (text === '安全') {
                                                return (
                                                    <Tag
                                                        style={{
                                                            backgroundColor: '#52c41a',
                                                            color: '#fff',
                                                            border: '1px solid #52c41a'
                                                        }}
                                                    >
                                                        安全
                                                    </Tag>
                                                );
                                            }
                                            return text;
                                        }
                                    },
                                    {
                                        title: '威胁等级',
                                        dataIndex: 'threatLevel',
                                        key: 'threatLevel',
                                        width: 100,
                                        render: (level: string) => {
                                            if (level === '-') return '-';
                                            if (level === 'unknown') {
                                                return <Tag>未知</Tag>;
                                            }
                                            if (level === 'red') {
                                                return <Tag color="red">高</Tag>;
                                            }
                                            if (level === 'orange') {
                                                return <Tag color="orange">中</Tag>;
                                            }
                                            if (level === 'green') {
                                                return <Tag color="green">低</Tag>;
                                            }
                                            return <Tag>未知</Tag>;
                                        }
                                    },
                                    {
                                        title: '置信度',
                                        dataIndex: 'confidenceLevel',
                                        key: 'confidenceLevel',
                                        width: 100,
                                        render: (level: number) => {
                                            if (level === 0) return '-';
                                            if (level >= 2) return '高';
                                            return '低';
                                        }
                                    },
                                    {
                                        title: '威胁类型',
                                        dataIndex: 'threatType',
                                        key: 'threatType',
                                        width: 120
                                    },
                                    {
                                        title: '病毒家族',
                                        dataIndex: 'virusFamily',
                                        key: 'virusFamily',
                                        width: 300,
                                        render: (family: string) => {
                                            if (family === '-' || family === '--') return '-';
                                            const families = [family, '木马程序', '勒索软件', '间谍软件'];
                                            return (
                                                <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                                                    {families.map((item, index) => (
                                                        <Tag key={index} color="geekblue" bordered={false} style={{ marginRight: 0 }}>{item}</Tag>
                                                    ))}
                                                </div>
                                            );
                                        }
                                    },
                                    {
                                        title: '情报标签',
                                        dataIndex: 'intelTags',
                                        key: 'intelTags',
                                        width: 350,
                                        render: (tags: Array<{ label: string; type: string }>) => {
                                            if (tags.length === 0) return '-';
                                            const maxVisible = 4;
                                            const visibleTags = tags.slice(0, maxVisible);
                                            const hiddenCount = tags.length - maxVisible;
                                            return (
                                                <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', whiteSpace: 'nowrap', alignItems: 'center' }}>
                                                    {/* 火苗icon标签 */}
                                                    <Tooltip title="热点">
                                                        <Tag
                                                            color="geekblue"
                                                            bordered={false}
                                                            style={{
                                                                marginRight: 0,
                                                                padding: '2px 6px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <FireIcon size={12} />
                                                        </Tag>
                                                    </Tooltip>
                                                    {visibleTags.map((tag, index) => (
                                                        <Tag key={index} color="geekblue" bordered={false} style={{ marginRight: 0 }}>{tag.label}</Tag>
                                                    ))}
                                                    {hiddenCount > 0 && (
                                                        <Tag color="geekblue" bordered={false} style={{ marginRight: 0 }}>
                                                            +{hiddenCount}
                                                        </Tag>
                                                    )}
                                                </div>
                                            );
                                        }
                                    },
                                    {
                                        title: '协议',
                                        dataIndex: 'protocol',
                                        key: 'protocol',
                                        width: 100
                                    },
                                    {
                                        title: '受影响系统',
                                        dataIndex: 'affectedSystem',
                                        key: 'affectedSystem',
                                        width: 300,
                                        render: (systems: string | string[]) => {
                                            if (systems === '-' || systems === '--') return '-';
                                            const systemArray = Array.isArray(systems) ? systems : [systems];
                                            return (
                                                <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
                                                    {systemArray.map((system, index) => (
                                                        <Tag key={index} color="default" style={{
                                                            backgroundColor: '#fff',
                                                            color: '#666',
                                                            border: '1px solid #d9d9d9',
                                                            marginRight: 0
                                                        }}>{system}</Tag>
                                                    ))}
                                                </div>
                                            );
                                        }
                                    },
                                    {
                                        title: '最近活跃时间',
                                        dataIndex: 'lastActiveTime',
                                        key: 'lastActiveTime',
                                        width: 160,
                                        render: (time: string) => <span style={{ whiteSpace: 'nowrap' }}>{time}</span>
                                    },
                                    {
                                        title: '首次发现时间',
                                        dataIndex: 'firstSeenTime',
                                        key: 'firstSeenTime',
                                        width: 160,
                                        render: (time: string) => <span style={{ whiteSpace: 'nowrap' }}>{time}</span>
                                    },
                                    {
                                        title: '存活状态',
                                        dataIndex: 'pulseStatus',
                                        key: 'pulseStatus',
                                        width: 100,
                                        render: (status: 'alive' | 'inactive' | 'managed' | 'unknown') => {
                                            if (status === 'alive') return '存活';
                                            if (status === 'inactive') return '失活';
                                            if (status === 'managed') return '被安全机构托管';
                                            return '未知';
                                        }
                                    },
                                    {
                                        title: '研判状态',
                                        dataIndex: 'microscopeStatus',
                                        key: 'microscopeStatus',
                                        width: 100,
                                        render: (status: boolean) => status ? '已研判' : '未研判'
                                    },
                                    {
                                        title: '关联信息',
                                        dataIndex: 'relatedInfo',
                                        key: 'relatedInfo',
                                        width: 150,
                                        render: (count: number) => {
                                            if (count === 0) return '-';
                                            return (
                                                <Space>
                                                    <Button type="link" size="small" style={{ padding: 0 }}>IOC</Button>
                                                    <Button type="link" size="small" style={{ padding: 0 }}>样本</Button>
                                                </Space>
                                            );
                                        }
                                    }
                                ]}
                                scroll={{ x: 'max-content' }}
                                pagination={false}
                            />
                        )}

                        {/* 关联信息tabs - 在8个小卡片下面 */}
                        <div style={{ marginTop: '24px' }}>
                            <Tabs
                                activeKey={relatedInfoTabKey}
                                onChange={setRelatedInfoTabKey}
                                items={[
                                    {
                                        key: 'ioc',
                                        label: (
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                关联IOC信息
                                                <span style={{
                                                    backgroundColor: '#f3f3f3',
                                                    color: '#666',
                                                    padding: '0 8px',
                                                    borderRadius: '10px',
                                                    fontSize: '12px',
                                                    minWidth: '20px',
                                                    height: '20px',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    156
                                                </span>
                                            </span>
                                        ),
                                        children: (
                                            iocInfoLoading ? (
                                                <div style={{
                                                    minHeight: 300,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    <WaveLoading size={8} color="#1890ff" />
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', width: '100%', overflow: 'hidden' }}>
                                                    <div style={{ flex: '1 1 400px', minWidth: 0, overflow: 'auto' }}>
                                                        <Table
                                                            scroll={{ x: 'max-content' }}
                                                            pagination={{
                                                                current: iocCurrentPage,
                                                                pageSize: iocPageSize,
                                                                total: 4,
                                                                showSizeChanger: true,
                                                                showQuickJumper: true,
                                                                showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
                                                                pageSizeOptions: ['10', '20', '50'],
                                                                onChange: (page, pageSize) => {
                                                                    setIocCurrentPage(page);
                                                                    setIocPageSize(pageSize);
                                                                },
                                                                style: { marginRight: '16px' }
                                                            }}
                                                            dataSource={[
                                                                { key: '1', port: '80', uri: '-', type: '恶意IP', firstSeen: '2024-12-01 10:00:00', vendor: '奇安信' },
                                                                { key: '2', port: '443', uri: '-', type: '恶意域名', firstSeen: '2024-12-02 14:30:00', vendor: '腾讯' },
                                                                { key: '3', port: '80', uri: '/payload.exe', type: '恶意URL', firstSeen: '2024-12-03 09:15:00', vendor: '360' },
                                                                { key: '4', port: '10023', uri: '-', type: '恶意文件MD5', firstSeen: '2024-12-04 16:45:00', vendor: '华为' },
                                                            ]}
                                                            columns={[
                                                                { title: '端口号', dataIndex: 'port', key: 'port', width: 80 },
                                                                { title: 'URI', dataIndex: 'uri', key: 'uri', width: 120 },
                                                                { title: '威胁情报类型', dataIndex: 'type', key: 'type', width: 120 },
                                                                { title: '首次发现时间', dataIndex: 'firstSeen', key: 'firstSeen', width: 150 },
                                                                { title: '厂商', dataIndex: 'vendor', key: 'vendor', width: 100 }
                                                            ]}
                                                            onRow={(record) => ({
                                                                onClick: () => handleIocRowClick(record),
                                                                style: {
                                                                    cursor: 'pointer',
                                                                    backgroundColor: record.key === selectedIocKey ? '#f0f9ff' : 'transparent',
                                                                    transition: 'background-color 0.2s'
                                                                }
                                                            })}
                                                            style={{
                                                                fontSize: 12,
                                                                border: '1px solid #F0F0F0',
                                                                borderRadius: '6px'
                                                            }}
                                                        />
                                                    </div>
                                                    <div style={{ flex: '0 1 400px', minWidth: '300px' }}>
                                                        <Card type="inner" title={
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                <span>证据链</span>
                                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                                    <div
                                                                        style={{ cursor: 'pointer' }}
                                                                        onClick={handleShowEvidenceChainModal}
                                                                        title="查看证据链详情"
                                                                    >
                                                                        <RiFullscreenLine
                                                                            size={18}
                                                                            color="#ccc"
                                                                        />
                                                                    </div>
                                                                    <div
                                                                        style={{ cursor: 'pointer' }}
                                                                        onClick={handleCopyEvidenceChain}
                                                                        title="复制证据链信息"
                                                                    >
                                                                        <RiFileCopyLine
                                                                            size={18}
                                                                            color="#ccc"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        } style={{ height: '100%' }}>
                                                            {evidenceChainData[selectedIocKey as keyof typeof evidenceChainData] ? (
                                                                <div style={{
                                                                    height: '100%',
                                                                    fontSize: '12px',
                                                                    lineHeight: '1.6',
                                                                    color: '#333',
                                                                    wordWrap: 'break-word',
                                                                    wordBreak: 'break-all',
                                                                    overflowWrap: 'break-word'
                                                                }}>
                                                                    <div style={{ marginBottom: '12px', wordBreak: 'break-all' }}>
                                                                        <span>ParentProcess:</span>
                                                                        <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.ParentProcess}</span>
                                                                    </div>
                                                                    <div style={{ marginBottom: '12px', wordBreak: 'break-all' }}>
                                                                        <span>CurrentProcess:</span>
                                                                        <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.CurrentProcess}</span>
                                                                    </div>
                                                                    <div style={{ marginBottom: '12px', wordBreak: 'break-all' }}>
                                                                        <span>Related:</span>
                                                                        <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.Related}</span>
                                                                    </div>
                                                                    <div style={{ marginBottom: '12px', wordBreak: 'break-all' }}>
                                                                        <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.IP}</span>
                                                                    </div>
                                                                    <div style={{ marginBottom: '12px', wordBreak: 'break-all' }}>
                                                                        <span>TechniqueRefer:</span>
                                                                        <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.TechniqueRefer}</span>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <Empty
                                                                    description="暂无信息"
                                                                    style={{
                                                                        height: '100%',
                                                                        display: 'flex',
                                                                        flexDirection: 'column',
                                                                        justifyContent: 'center',
                                                                        minHeight: 240
                                                                    }}
                                                                />
                                                            )}
                                                        </Card>
                                                    </div>
                                                </div>
                                            )
                                        )
                                    },
                                    {
                                        key: 'sample',
                                        label: (
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                关联样本
                                                <span style={{
                                                    backgroundColor: '#f3f3f3',
                                                    color: '#666',
                                                    padding: '0 8px',
                                                    borderRadius: '10px',
                                                    fontSize: '12px',
                                                    minWidth: '20px',
                                                    height: '20px',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    23
                                                </span>
                                            </span>
                                        ),
                                        children: <div>关联样本内容</div>
                                    },
                                    {
                                        key: 'domain',
                                        label: (
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                C段情报
                                                <span style={{
                                                    backgroundColor: '#f3f3f3',
                                                    color: '#666',
                                                    padding: '0 8px',
                                                    borderRadius: '10px',
                                                    fontSize: '12px',
                                                    minWidth: '20px',
                                                    height: '20px',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    4
                                                </span>
                                            </span>
                                        ),
                                        children: tabContents.sameSegment
                                    },
                                    {
                                        key: 'attackTrace',
                                        label: (
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                攻击轨迹
                                                <span style={{
                                                    backgroundColor: '#f3f3f3',
                                                    color: '#666',
                                                    padding: '0 8px',
                                                    borderRadius: '10px',
                                                    fontSize: '12px',
                                                    minWidth: '20px',
                                                    height: '20px',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    1323
                                                </span>
                                            </span>
                                        ),
                                        children: attackTraceTabContent
                                    }
                                ]}
                            />
                        </div>
                    </Card>
                </Col>

                {/* 攻击者画像卡片 */}
                <Col span={24}>
                    <Card
                        title="攻击者画像"
                        style={{ borderRadius: 8, overflow: 'visible', position: 'relative' }}
                    >
                        {attackPortraitLoading && (
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                backdropFilter: 'blur(4px)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                zIndex: 10,
                                borderRadius: '8px'
                            }}>
                                <WaveLoading size={12} color="#1890ff" />
                            </div>
                        )}
                        <style dangerouslySetInnerHTML={{ __html: attackPortraitStyles }} />
                        <div style={{
                            width: '100%',
                            height: expandedSubNodes.size > 0 ? '900px' : (expandedNodes.size > 0 ? '750px' : '550px'),
                            transition: 'height 0.3s ease'
                        }} className="attack-portrait-flow">
                            <ReactFlow
                                nodes={attackNodes}
                                edges={attackEdges}
                                nodeTypes={nodeTypes}
                                onNodeClick={(_event, node) => {
                                    // 主节点点击
                                    if (['target', 'method', 'industry', 'port'].includes(node.id)) {
                                        handleAttackPortraitNodeClick(node.id);
                                    }
                                    // 子节点点击（检查是否是method-1，它有children）
                                    else if (node.id.startsWith('method-') && !node.id.includes('-1-')) {
                                        handleAttackPortraitSubNodeClick(node.id);
                                    }
                                }}
                                fitView
                                fitViewOptions={{ padding: 0.2 }}
                                zoomOnScroll={false}
                                nodesDraggable={false}
                                nodesConnectable={false}
                            >
                                <Controls showZoom={true} showFitView={true} showInteractive={false} />
                                <Background variant={BackgroundVariant.Dots} gap={12} size={1} color="#aaa" />
                            </ReactFlow>
                        </div>
                    </Card>
                </Col>

                <Col span={24}>
                    <Card
                        title="情报测绘信息"
                        tabList={getTabs()}
                        activeTabKey={activeTabKey}
                        onTabChange={handleTabChange}
                        style={{ overflow: 'hidden' }}
                    >
                        <div style={{ overflow: 'auto' }}>
                            {tabContents[activeTabKey as keyof typeof tabContents]}
                        </div>
                    </Card>
                </Col>
            </Row >
            <Modal
                title={`${currentVendor}威胁情报 - 通信样本`}
                open={communicationModalVisible}
                onCancel={() => setCommunicationModalVisible(false)}
                footer={null}
                width={800}
            >
                <Table
                    pagination={false}
                    dataSource={vendorSamples[currentVendor] || []}
                    columns={[
                        { title: '样本Hash', dataIndex: 'hash', key: 'hash', ellipsis: true }
                    ]}
                    style={{
                        fontSize: 12,
                        border: '1px solid #F0F0F0',
                        borderRadius: '6px'
                    }}
                />
            </Modal>

            <Modal
                title="证据链详情"
                open={evidenceChainModalVisible}
                onCancel={() => setEvidenceChainModalVisible(false)}
                footer={null}
                width={600}
            >
                {evidenceChainData[selectedIocKey as keyof typeof evidenceChainData] ? (
                    <div style={{
                        fontSize: '14px',
                        lineHeight: '1.8',
                        color: '#333',
                        wordWrap: 'break-word',
                        wordBreak: 'break-all',
                        overflowWrap: 'break-word'
                    }}>
                        <div style={{ marginBottom: '16px', wordBreak: 'break-all' }}>
                            <span>ParentProcess:</span>
                            <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.ParentProcess}</span>
                        </div>
                        <div style={{ marginBottom: '16px', wordBreak: 'break-all' }}>
                            <span>CurrentProcess:</span>
                            <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.CurrentProcess}</span>
                        </div>
                        <div style={{ marginBottom: '16px', wordBreak: 'break-all' }}>
                            <span>Related:</span>
                            <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.Related}</span>
                        </div>
                        <div style={{ marginBottom: '16px', wordBreak: 'break-all' }}>
                            <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.IP}</span>
                        </div>
                        <div style={{ marginBottom: '16px', wordBreak: 'break-all' }}>
                            <span>TechniqueRefer:</span>
                            <span>{evidenceChainData[selectedIocKey as keyof typeof evidenceChainData]?.TechniqueRefer}</span>
                        </div>
                    </div>
                ) : (
                    <Empty
                        description="暂无证据链信息"
                        style={{
                            padding: '40px 0'
                        }}
                    />
                )}
            </Modal>

            <Modal
                title="误报反馈"
                open={feedbackVisible}
                onCancel={() => {
                    setFeedbackVisible(false);
                    setFileList([]);
                    feedbackForm.resetFields();
                }}
                footer={null}
                width={480}
            >
                <Form
                    form={feedbackForm}
                    onFinish={handleFeedback}
                    initialValues={{ intelContent: query }}
                >
                    <Form.Item
                        name="intelContent"
                        rules={[{ required: true, message: '请输入情报内容' }]}
                    >
                        <LabelInput label="情报内容" required placeholder="请输入情报内容" disabled />
                    </Form.Item>
                    <Form.Item
                        name="feedbackReason"
                        rules={[{ required: true, message: '请选择误报类型' }]}
                    >
                        <LabelSelect
                            label="误报类型"
                            required
                            placeholder="请选择误报类型"
                            options={[
                                { label: '其他情报平台标记白/未知', value: '其他情报平台标记白/未知' },
                                { label: '当前情报为正常服务/应用', value: '当前情报为正常服务/应用' },
                                { label: '威胁类型标签标记不准确', value: '威胁类型标签标记不准确' },
                                { label: '其他', value: '其他' }
                            ]}
                        />
                    </Form.Item>
                    <Form.Item
                        name="feedbackContent"
                        rules={[{ required: true, message: '请输入反馈内容' }]}
                    >
                        <LabelTextArea label="反馈内容" required placeholder="请输入反馈内容" rows={4} />
                    </Form.Item>
                    <Form.Item
                        name="attachments"
                        labelCol={{ style: { width: '80px' } }}
                        rules={[{ required: true, message: '请上传附件' }]}
                    >
                        <Upload.Dragger {...uploadProps}>
                            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                            <p className="ant-upload-text">上传附件</p>
                            <p className="ant-upload-hint" style={{ color: '#999', fontSize: 12, paddingLeft: 16, paddingRight: 16 }}>
                                支持png、jpg、jpeg、gif、pdf、docx、doc格式，最多上传5个文件，单个文件不超过5MB。
                            </p>
                        </Upload.Dragger>
                    </Form.Item>
                    <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                        <Space>
                            <Button onClick={() => { setFeedbackVisible(false); setFileList([]); feedbackForm.resetFields(); }}>
                                取消
                            </Button>
                            <Button type="primary" htmlType="submit">
                                提交
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
            <Modal
                title={`${currentVirusFamily}病毒家族详细信息`}
                open={virusFamilyModalVisible}
                onCancel={() => setVirusFamilyModalVisible(false)}
                footer={null}
                width={600}
            >
                {currentVirusFamily && virusFamilyDetails[currentVirusFamily] && (
                    <div>
                        <p style={{ lineHeight: 1.6, color: '#595959', fontSize: 14 }}>{virusFamilyDetails[currentVirusFamily].description}</p>
                    </div>
                )}
            </Modal>
            <Modal
                title="奇安信威胁情报 - 威胁类型"
                open={threatTypeModalVisible}
                onCancel={() => setThreatTypeModalVisible(false)}
                footer={null}
                width={600}
            >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(vendorThreatTypes['奇安信'] || []).map((type, index) => (
                        <Tag key={index} color="volcano" style={{ margin: 0, padding: '4px 8px' }}>
                            {type}
                        </Tag>
                    ))}
                </div>
            </Modal>

            {/* 情报变更历史抽屉 */}
            <Drawer
                title="情报变更历史"
                placement="right"
                width={480}
                open={historyDrawerVisible}
                onClose={() => setHistoryDrawerVisible(false)}
            >
                <Timeline
                    items={[
                        {
                            color: 'blue',
                            children: (
                                <div style={{ paddingBottom: 16 }}>
                                    <div style={{ fontSize: 14, color: '#999', marginBottom: 8 }}>2026-01-21 14:30:22</div>
                                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>奇安信</div>
                                    <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                                        <div style={{ marginBottom: 8 }}>
                                            威胁等级：中危 → 高危
                                        </div>
                                        <div>
                                            威胁类型：可疑IP → 恶意IP
                                        </div>
                                    </div>
                                </div>
                            )
                        },
                        {
                            color: 'blue',
                            children: (
                                <div style={{ paddingBottom: 16 }}>
                                    <div style={{ fontSize: 14, color: '#999', marginBottom: 8 }}>2026-01-20 09:15:43</div>
                                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>360</div>
                                    <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                                        <div style={{ marginBottom: 8 }}>
                                            情报状态：安全 → 可疑
                                        </div>
                                        <div>
                                            关联家族：- → Cobalt Strike
                                        </div>
                                    </div>
                                </div>
                            )
                        },
                        {
                            color: 'blue',
                            children: (
                                <div style={{ paddingBottom: 16 }}>
                                    <div style={{ fontSize: 14, color: '#999', marginBottom: 8 }}>2026-01-18 16:42:11</div>
                                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>腾讯</div>
                                    <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                                        <div style={{ marginBottom: 8 }}>
                                            威胁等级：- → 中危
                                        </div>
                                        <div>
                                            攻击类型：- → 扫描探测
                                        </div>
                                    </div>
                                </div>
                            )
                        },
                        {
                            color: 'blue',
                            children: (
                                <div style={{ paddingBottom: 16 }}>
                                    <div style={{ fontSize: 14, color: '#999', marginBottom: 8 }}>2026-01-15 11:28:36</div>
                                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>绿盟</div>
                                    <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                                        <div style={{ marginBottom: 8 }}>
                                            置信度：高 → 低
                                        </div>
                                        <div>
                                            情报来源：蜜罐捕获 → 蜜罐捕获、主动探测
                                        </div>
                                    </div>
                                </div>
                            )
                        },
                        {
                            color: 'blue',
                            children: (
                                <div style={{ paddingBottom: 16 }}>
                                    <div style={{ fontSize: 14, color: '#999', marginBottom: 8 }}>2026-01-10 08:00:00</div>
                                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8 }}>基础信息</div>
                                    <div style={{ background: '#f5f5f5', padding: 12, borderRadius: 4 }}>
                                        <div>
                                            归属地：- → 美国 | 加利福尼亚州
                                        </div>
                                    </div>
                                </div>
                            )
                        }
                    ]}
                />
            </Drawer>
        </div >
    );
};

export default ThreatIntelligenceDetail;
