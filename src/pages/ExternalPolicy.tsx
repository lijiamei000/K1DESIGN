import React, { useState } from 'react';
import { Card, Table, Button, Space, Switch, Row, Col, message, Modal, Form, Tag, Upload, Checkbox, Drawer, Radio, Typography, Divider } from 'antd';
import { ExclamationCircleOutlined, PlusOutlined, DeleteOutlined, ReloadOutlined, SearchOutlined, ExportOutlined, ImportOutlined, UploadOutlined } from '@ant-design/icons';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelTextArea from '@/components/LabelTextArea';
import LabelDatePicker from '@/components/LabelDatePicker';
import dayjs from 'dayjs';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';

interface PolicyData {
    key: string;
    policyName: string;
    assetGroup: string;
    publicIntelEnabled: boolean; // 公有情报源开关
    intelligenceVendor: string[]; // 情报厂商
    intelligenceTypeSettings: string[]; // 情报类型设置
    assetTypeSettings: string[]; // 情报资产类型
    threatLevel: string[]; // 威胁等级
    confidenceLevel: string[]; // 置信度
    customSource: string[]; // 自定义源
    action: string;
    description: string;
    status: boolean;
}

// New interfaces for URL and IP lists
interface CustomUrlData {
    key: string;
    url: string;
    matchType: string; // 匹配类型：精确匹配 | 正则匹配
    expiryTime: string; // 过期时间
    description: string;
    createTime: string; // 创建时间
}

interface CustomIpData {
    key: string;
    ip: string;
    portRange: string; // 端口范围
    expiryTime: string; // 过期时间
    description: string;
    createTime: string; // 创建时间
}

const tabList = [
    { key: 'policy', tab: '策略列表' },
    { key: 'customUrl', tab: '自定义外联URL' },
    { key: 'customIp', tab: '自定义外联IP' },
];

// 情报类型设置选项
const intelligenceTypeOptions = [
    { label: '扫描探测', value: 'scan_detect' },
    { label: '漏洞利用-通用漏洞', value: 'exploit_general' },
    { label: '漏洞利用-产品漏洞', value: 'exploit_product' },
    { label: '暴力破解', value: 'brute_force' },
    { label: '带外交互回显地址', value: 'oob_address' },
    { label: '社工钓鱼-木马投递类', value: 'phishing_trojan' },
    { label: '社工钓鱼-凭据窃取类', value: 'phishing_credential' },
    { label: '社工钓鱼-网络探针类', value: 'phishing_network' },
    { label: '远控木马', value: 'rat' },
    { label: '勒索软件', value: 'ransomware' },
    { label: '僵尸网络', value: 'botnet' },
    { label: '矿池', value: 'mining_pool' },
    { label: '网络蠕虫', value: 'worm' },
    { label: '远程控制软件', value: 'remote_control' },
    { label: '内网穿透/远程接入软件', value: 'intranet_penetration' },
    { label: '翻墙代理地址', value: 'proxy_address' },
    { label: '潜在有害应用程序', value: 'pua' },
    { label: '潜在有害程序站点', value: 'pup_site' },
];

// 情报资产类型选项
const assetTypeOptions = [
    { label: '服务器', value: 'server' },
    { label: '网络设备', value: 'network' },
    { label: '终端设备', value: 'endpoint' },
    { label: 'Web应用', value: 'web_app' },
    { label: '数据库', value: 'database' },
    { label: '云服务', value: 'cloud' },
    { label: '移动应用', value: 'mobile_app' },
    { label: 'IoT设备', value: 'iot' },
];

// 情报厂商选项
const intelligenceVendorOptions = [
    { label: '奇安信', value: 'qianxin' },
    { label: '腾讯', value: 'tencent' },
    { label: '360', value: '360' },
    { label: '华为', value: 'huawei' },
    { label: '阿里云', value: 'aliyun' },
    { label: '绿盟', value: 'nsfocus' },
    { label: '知道创宇', value: 'knownsec' },
];

const ExternalPolicy: React.FC = () => {
    const { selectedPermissions } = useAuthSimulation();
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [selectedUrlRowKeys, setSelectedUrlRowKeys] = useState<React.Key[]>([]);
    const [selectedIpRowKeys, setSelectedIpRowKeys] = useState<React.Key[]>([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingPolicy, setEditingPolicy] = useState<PolicyData | null>(null);
    const [policyData, setPolicyData] = useState<PolicyData[]>([
        {
            key: '1',
            policyName: '默认外联检测策略',
            assetGroup: '所有资产',
            publicIntelEnabled: true,
            intelligenceVendor: intelligenceVendorOptions.map(opt => opt.value),
            intelligenceTypeSettings: intelligenceTypeOptions.map(opt => opt.value),
            assetTypeSettings: assetTypeOptions.map(opt => opt.value),
            threatLevel: ['高危', '中危', '低危'],
            confidenceLevel: ['高', '中', '低'],
            customSource: ['custom_url', 'custom_ip'],
            action: '阻断',
            description: '系统默认的外联检测策略',
            status: true,
        },
    ]);

    const [customUrlData, setCustomUrlData] = useState<CustomUrlData[]>([
        {
            key: '1',
            url: 'http://example.com/malicious',
            matchType: '精确匹配',
            expiryTime: '2025-12-31 23:59:59',
            description: '恶意软件下载地址',
            createTime: '2025-01-01 10:00:00'
        },
        {
            key: '2',
            url: 'https://malware.example.net/.*',
            matchType: '正则匹配',
            expiryTime: '2025-06-30 23:59:59',
            description: '木马下载站点',
            createTime: '2025-01-05 14:30:00'
        },
        {
            key: '3',
            url: 'http://phishing.site.com/login',
            matchType: '精确匹配',
            expiryTime: '永久',
            description: '钓鱼网站',
            createTime: '2025-01-10 09:15:00'
        }
    ]);
    const [customIpData, setCustomIpData] = useState<CustomIpData[]>([
        {
            key: '1',
            ip: '1.2.3.4',
            portRange: '80',
            expiryTime: '2025-12-31 23:59:59',
            description: 'C&C服务器',
            createTime: '2025-01-01 10:00:00'
        },
        {
            key: '2',
            ip: '5.6.7.8',
            portRange: '8000-9000',
            expiryTime: '永久',
            description: '僵尸网络节点',
            createTime: '2025-01-08 16:20:00'
        }
    ]);

    const [activeTabKey, setActiveTabKey] = useState<string>('policy');
    const [form] = Form.useForm();
    const [urlSearchForm] = Form.useForm();
    const [ipSearchForm] = Form.useForm();
    const [urlSearchValue, setUrlSearchValue] = useState<string>('');
    const [ipSearchValue, setIpSearchValue] = useState<string>('');
    const [urlMatchTypes, setUrlMatchTypes] = useState<string[]>([]);
    const [urlDescriptionValue, setUrlDescriptionValue] = useState<string>('');
    const [ipDescriptionValue, setIpDescriptionValue] = useState<string>('');

    // URL 相关状态
    const [isUrlModalVisible, setIsUrlModalVisible] = useState(false);
    const [editingUrl, setEditingUrl] = useState<CustomUrlData | null>(null);
    const [urlForm] = Form.useForm();
    const [isUrlImportModalVisible, setIsUrlImportModalVisible] = useState(false);

    // IP 相关状态
    const [isIpModalVisible, setIsIpModalVisible] = useState(false);
    const [editingIp, setEditingIp] = useState<CustomIpData | null>(null);
    const [ipForm] = Form.useForm();
    const [isIpImportModalVisible, setIsIpImportModalVisible] = useState(false);

    // 公有情报源开关状态
    const [publicIntelEnabled, setPublicIntelEnabled] = useState(true);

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
        setPublicIntelEnabled(true);
        setIsModalVisible(true);
    };

    const showEditModal = (record: PolicyData) => {
        setEditingPolicy(record);
        setPublicIntelEnabled(record.publicIntelEnabled);
        form.setFieldsValue({
            policyName: record.policyName,
            assetGroup: assetGroupOptions.find(option => option.label === record.assetGroup)?.value,
            publicIntelEnabled: record.publicIntelEnabled,
            intelligenceVendor: record.intelligenceVendor,
            intelligenceTypeSettings: record.intelligenceTypeSettings,
            assetTypeSettings: record.assetTypeSettings,
            threatLevel: record.threatLevel,
            confidenceLevel: record.confidenceLevel,
            customSource: record.customSource,
            action: record.action,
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
        const assetGroupLabel = assetGroupOptions.find(option => option.value === values.assetGroup)?.label || '';

        if (editingPolicy) {
            const newData = policyData.map(item => {
                if (item.key === editingPolicy.key) {
                    return {
                        ...item,
                        policyName: values.policyName,
                        assetGroup: assetGroupLabel,
                        publicIntelEnabled: publicIntelEnabled,
                        intelligenceVendor: values.intelligenceVendor || [],
                        intelligenceTypeSettings: values.intelligenceTypeSettings || [],
                        assetTypeSettings: values.assetTypeSettings || [],
                        threatLevel: values.threatLevel || [],
                        confidenceLevel: values.confidenceLevel || [],
                        customSource: values.customSource || [],
                        action: values.action,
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
                assetGroup: assetGroupLabel,
                publicIntelEnabled: publicIntelEnabled,
                intelligenceVendor: values.intelligenceVendor || [],
                intelligenceTypeSettings: values.intelligenceTypeSettings || [],
                assetTypeSettings: values.assetTypeSettings || [],
                threatLevel: values.threatLevel || [],
                confidenceLevel: values.confidenceLevel || [],
                customSource: values.customSource || [],
                action: values.action,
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

    const policyColumns = [
        { title: '策略名称', dataIndex: 'policyName', key: 'policyName' },
        {
            title: '防护资产组',
            dataIndex: 'assetGroup',
            key: 'assetGroup',
        },
        {
            title: '情报源',
            key: 'intelligenceSource',
            render: (_: any, record: PolicyData) => {
                const sources: string[] = [];
                if (record.publicIntelEnabled) {
                    sources.push('公有情报源');
                }
                if (record.customSource?.includes('custom_url')) {
                    sources.push('自定义外联URL');
                }
                if (record.customSource?.includes('custom_ip')) {
                    sources.push('自定义外联IP');
                }
                return sources.join(', ') || '-';
            }
        },
        { title: '处理动作', dataIndex: 'action', key: 'action' },
        { title: '描述', dataIndex: 'description', key: 'description' },
        { title: '状态', dataIndex: 'status', key: 'status', render: (status: boolean, record: PolicyData) => (<Switch checked={status} onChange={(checked) => handleStatusChange(checked, record)} />) },
        { title: '操作', key: 'action', width: 150, render: (_: any, record: PolicyData) => (<Space><Button type="link" onClick={() => showEditModal(record)}>编辑</Button><Button type="link" danger onClick={() => handleDelete(record)}>删除</Button></Space>) },
    ];

    const customUrlColumns = [
        {
            title: '外联URL',
            dataIndex: 'url',
            key: 'url',
            ellipsis: true
        },
        {
            title: '匹配类型',
            dataIndex: 'matchType',
            key: 'matchType',
            width: 120,
            render: (text: string) => (
                <Tag color={text === '精确匹配' ? 'blue' : 'orange'}>{text}</Tag>
            )
        },
        {
            title: '过期时间',
            dataIndex: 'expiryTime',
            key: 'expiryTime',
            width: 180,
            sorter: (a: CustomUrlData, b: CustomUrlData) => {
                // "永久"排在最后
                if (a.expiryTime === '永久') return 1;
                if (b.expiryTime === '永久') return -1;
                return new Date(a.expiryTime).getTime() - new Date(b.expiryTime).getTime();
            }
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
            ellipsis: true
        },
        {
            title: '创建时间',
            dataIndex: 'createTime',
            key: 'createTime',
            width: 180,
            sorter: (a: CustomUrlData, b: CustomUrlData) => {
                return new Date(a.createTime).getTime() - new Date(b.createTime).getTime();
            }
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            render: (_: any, record: CustomUrlData) => (
                <Space>
                    <Button type="link" onClick={() => showUrlModal(record)}>编辑</Button>
                    <Button type="link" danger onClick={() => handleUrlDelete(record)}>删除</Button>
                </Space>
            )
        },
    ];

    const customIpColumns = [
        {
            title: '外联IP',
            dataIndex: 'ip',
            key: 'ip',
            width: 150
        },
        {
            title: '端口范围',
            dataIndex: 'portRange',
            key: 'portRange',
            width: 150
        },
        {
            title: '过期时间',
            dataIndex: 'expiryTime',
            key: 'expiryTime',
            width: 180,
            sorter: (a: CustomIpData, b: CustomIpData) => {
                // "永久"排在最后
                if (a.expiryTime === '永久') return 1;
                if (b.expiryTime === '永久') return -1;
                return new Date(a.expiryTime).getTime() - new Date(b.expiryTime).getTime();
            }
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
            ellipsis: true
        },
        {
            title: '创建时间',
            dataIndex: 'createTime',
            key: 'createTime',
            width: 180,
            sorter: (a: CustomIpData, b: CustomIpData) => {
                return new Date(a.createTime).getTime() - new Date(b.createTime).getTime();
            }
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            render: (_: any, record: CustomIpData) => (
                <Space>
                    <Button type="link" onClick={() => showIpModal(record)}>编辑</Button>
                    <Button type="link" danger onClick={() => handleIpDelete(record)}>删除</Button>
                </Space>
            )
        },
    ];

    // URL 搜索和重置
    const handleUrlSearch = (values: any) => {
        setUrlSearchValue(values.url || '');
        setUrlMatchTypes(values.matchType || []);
        setUrlDescriptionValue(values.description || '');
    };

    const handleUrlReset = () => {
        urlSearchForm.resetFields();
        setUrlSearchValue('');
        setUrlMatchTypes([]);
        setUrlDescriptionValue('');
    };

    const handleUrlExport = () => {
        message.success(`导出 ${selectedUrlRowKeys.length} 条URL记录`);
    };

    const handleUrlClear = () => {
        setSelectedUrlRowKeys([]);
        message.info('已清空选择');
    };

    // @ts-expect-error - Kept for future use
    const _handleUrlImport = () => {
        message.info('导入功能开发中');
    };

    // IP 搜索和重置
    const handleIpSearch = (values: any) => {
        setIpSearchValue(values.ip || '');
        setIpDescriptionValue(values.description || '');
    };

    const handleIpReset = () => {
        ipSearchForm.resetFields();
        setIpSearchValue('');
        setIpDescriptionValue('');
    };

    const handleIpExport = () => {
        message.success(`导出 ${selectedIpRowKeys.length} 条IP记录`);
    };

    const handleIpClear = () => {
        setSelectedIpRowKeys([]);
        message.info('已清空选择');
    };

    // @ts-expect-error - Kept for future use
    const _handleIpImport = () => {
        setIsIpImportModalVisible(true);
    };

    // URL Modal 处理函数
    const showUrlModal = (url?: CustomUrlData) => {
        setEditingUrl(url || null);
        if (url) {
            urlForm.setFieldsValue({
                url: url.url,
                matchType: url.matchType,
                expiryTime: url.expiryTime === '永久' ? null : dayjs(url.expiryTime),
                isPermanent: url.expiryTime === '永久',
                description: url.description
            });
        }
        setIsUrlModalVisible(true);
    };

    const handleUrlOk = () => {
        urlForm.validateFields().then((values) => {
            const expiryTime = values.isPermanent ? '永久' : values.expiryTime.format('YYYY-MM-DD HH:mm:ss');

            if (editingUrl) {
                // 编辑
                const newData = customUrlData.map(item => {
                    if (item.key === editingUrl.key) {
                        return {
                            ...item,
                            url: values.url,
                            matchType: values.matchType,
                            expiryTime: expiryTime,
                            description: values.description || ''
                        };
                    }
                    return item;
                });
                setCustomUrlData(newData);
                message.success('编辑成功');
            } else {
                // 添加
                const newUrl: CustomUrlData = {
                    key: String(customUrlData.length + 1),
                    url: values.url,
                    matchType: values.matchType,
                    expiryTime: expiryTime,
                    description: values.description || '',
                    createTime: dayjs().format('YYYY-MM-DD HH:mm:ss')
                };
                setCustomUrlData([...customUrlData, newUrl]);
                message.success('添加成功');
            }

            urlForm.resetFields();
            setIsUrlModalVisible(false);
            setEditingUrl(null);
        });
    };

    const handleUrlCancel = () => {
        urlForm.resetFields();
        setIsUrlModalVisible(false);
        setEditingUrl(null);
    };

    const handleUrlDelete = (record: CustomUrlData) => {
        Modal.confirm({
            title: '确认删除',
            icon: <ExclamationCircleOutlined />,
            content: `确定要删除URL "${record.url}" 吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk() {
                const newData = customUrlData.filter(item => item.key !== record.key);
                setCustomUrlData(newData);
                message.success('删除成功');
            }
        });
    };

    // IP Modal 处理函数
    const showIpModal = (ip?: CustomIpData) => {
        setEditingIp(ip || null);
        if (ip) {
            ipForm.setFieldsValue({
                ip: ip.ip,
                portRange: ip.portRange,
                expiryTime: ip.expiryTime === '永久' ? null : dayjs(ip.expiryTime),
                isPermanent: ip.expiryTime === '永久',
                description: ip.description
            });
        }
        setIsIpModalVisible(true);
    };

    const handleIpOk = () => {
        ipForm.validateFields().then((values) => {
            const expiryTime = values.isPermanent ? '永久' : values.expiryTime.format('YYYY-MM-DD HH:mm:ss');

            if (editingIp) {
                // 编辑
                const newData = customIpData.map(item => {
                    if (item.key === editingIp.key) {
                        return {
                            ...item,
                            ip: values.ip,
                            portRange: values.portRange,
                            expiryTime: expiryTime,
                            description: values.description || ''
                        };
                    }
                    return item;
                });
                setCustomIpData(newData);
                message.success('编辑成功');
            } else {
                // 添加
                const newIp: CustomIpData = {
                    key: String(customIpData.length + 1),
                    ip: values.ip,
                    portRange: values.portRange,
                    expiryTime: expiryTime,
                    description: values.description || '',
                    createTime: dayjs().format('YYYY-MM-DD HH:mm:ss')
                };
                setCustomIpData([...customIpData, newIp]);
                message.success('添加成功');
            }

            ipForm.resetFields();
            setIsIpModalVisible(false);
            setEditingIp(null);
        });
    };

    const handleIpCancel = () => {
        ipForm.resetFields();
        setIsIpModalVisible(false);
        setEditingIp(null);
    };

    const handleIpDelete = (record: CustomIpData) => {
        Modal.confirm({
            title: '确认删除',
            icon: <ExclamationCircleOutlined />,
            content: `确定要删除IP "${record.ip}" 吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk() {
                const newData = customIpData.filter(item => item.key !== record.key);
                setCustomIpData(newData);
                message.success('删除成功');
            }
        });
    };

    // 下载模板
    const handleDownloadUrlTemplate = () => {
        message.success('URL模板下载成功');
    };

    const handleDownloadIpTemplate = () => {
        message.success('IP模板下载成功');
    };

    // 筛选URL数据
    const filteredUrlData = customUrlData.filter(item => {
        // URL筛选
        const matchUrl = !urlSearchValue || item.url.toLowerCase().includes(urlSearchValue.toLowerCase());
        // 匹配类型筛选
        const matchType = urlMatchTypes.length === 0 || urlMatchTypes.includes(item.matchType);
        // 描述筛选
        const matchDescription = !urlDescriptionValue || item.description.toLowerCase().includes(urlDescriptionValue.toLowerCase());
        return matchUrl && matchType && matchDescription;
    });

    // 筛选IP数据
    const filteredIpData = customIpData.filter(item => {
        // IP筛选
        const matchIp = !ipSearchValue || item.ip.includes(ipSearchValue);
        // 描述筛选
        const matchDescription = !ipDescriptionValue || item.description.toLowerCase().includes(ipDescriptionValue.toLowerCase());
        return matchIp && matchDescription;
    });

    const contentList: Record<string, React.ReactNode> = {
        policy: (
            <div>
                <Row justify="space-between" style={{ marginBottom: 16 }}>
                    <Col>
                        <Space>
                            {selectedRowKeys.length > 0 && (
                                <Button icon={<DeleteOutlined />} onClick={() => setSelectedRowKeys([])}>
                                    清空{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
                                </Button>
                            )}
                        </Space>
                    </Col>
                    <Col>
                        <Space>
                            <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>
                                添加策略
                            </Button>
                            <Button icon={<ReloadOutlined />} onClick={() => message.success('刷新成功')}>
                                刷新
                            </Button>
                        </Space>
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
                {/* 搜索区域 */}
                <Form form={urlSearchForm} onFinish={handleUrlSearch} style={{ marginBottom: 24 }}>
                    <Row gutter={[16, 16]}>
                        <Col span={6}>
                            <Form.Item name="url" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="外联URL"
                                    placeholder="请输入外联URL"
                                    allowClear
                                />
                            </Form.Item>
                        </Col>
                        <Col span={6}>
                            <Form.Item name="matchType" style={{ marginBottom: 0 }}>
                                <LabelSelect
                                    label="匹配类型"
                                    mode="multiple"
                                    allowClear
                                    placeholder="请选择匹配类型"
                                    options={[
                                        { label: '精确匹配', value: '精确匹配' },
                                        { label: '正则匹配', value: '正则匹配' }
                                    ]}
                                />
                            </Form.Item>
                        </Col>
                        <Col span={6}>
                            <Form.Item name="description" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="描述"
                                    placeholder="请输入描述"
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
                                    <Button onClick={handleUrlReset} icon={<ReloadOutlined />}>
                                        重置
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>

                {/* 操作按钮区域 */}
                <Row justify="space-between" style={{ marginBottom: 16 }}>
                    <Col>
                        {selectedUrlRowKeys.length > 0 && (
                            <Space>
                                <Button icon={<ExportOutlined />} onClick={handleUrlExport}>
                                    导出{selectedUrlRowKeys.length > 0 ? `(${selectedUrlRowKeys.length})` : ''}
                                </Button>
                                <Button icon={<DeleteOutlined />} onClick={handleUrlClear}>
                                    清空{selectedUrlRowKeys.length > 0 ? `(${selectedUrlRowKeys.length})` : ''}
                                </Button>
                            </Space>
                        )}
                    </Col>
                    <Col>
                        <Space>
                            <Button type="primary" icon={<PlusOutlined />} onClick={() => showUrlModal()}>添加URL</Button>
                            <Button icon={<ImportOutlined />} onClick={() => setIsUrlImportModalVisible(true)}>导入</Button>
                        </Space>
                    </Col>
                </Row>

                {/* 表格 */}
                <Table
                    rowSelection={{
                        selectedRowKeys: selectedUrlRowKeys,
                        onChange: (newSelectedRowKeys: React.Key[]) => {
                            setSelectedUrlRowKeys(newSelectedRowKeys);
                        },
                        columnWidth: 50
                    }}
                    columns={customUrlColumns}
                    dataSource={filteredUrlData}
                    pagination={{
                        total: filteredUrlData.length,
                        pageSize: 10,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `共 ${total} 条`
                    }}
                />
            </div>
        ),
        customIp: (
            <div>
                {/* 搜索区域 */}
                <Form form={ipSearchForm} onFinish={handleIpSearch} style={{ marginBottom: 24 }}>
                    <Row gutter={[16, 16]}>
                        <Col span={8}>
                            <Form.Item name="ip" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="外联IP"
                                    placeholder="请输入外联IP"
                                    allowClear
                                />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item name="description" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="描述"
                                    placeholder="请输入描述"
                                    allowClear
                                />
                            </Form.Item>
                        </Col>
                        <Col span={8}>
                            <Form.Item style={{ marginBottom: 0 }}>
                                <Space>
                                    <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                        搜索
                                    </Button>
                                    <Button onClick={handleIpReset} icon={<ReloadOutlined />}>
                                        重置
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Col>
                    </Row>
                </Form>

                {/* 操作按钮区域 */}
                <Row justify="space-between" style={{ marginBottom: 16 }}>
                    <Col>
                        {selectedIpRowKeys.length > 0 && (
                            <Space>
                                <Button icon={<ExportOutlined />} onClick={handleIpExport}>
                                    导出{selectedIpRowKeys.length > 0 ? `(${selectedIpRowKeys.length})` : ''}
                                </Button>
                                <Button icon={<DeleteOutlined />} onClick={handleIpClear}>
                                    清空{selectedIpRowKeys.length > 0 ? `(${selectedIpRowKeys.length})` : ''}
                                </Button>
                            </Space>
                        )}
                    </Col>
                    <Col>
                        <Space>
                            <Button type="primary" icon={<PlusOutlined />} onClick={() => showIpModal()}>添加IP</Button>
                            <Button icon={<ImportOutlined />} onClick={() => setIsIpImportModalVisible(true)}>导入</Button>
                        </Space>
                    </Col>
                </Row>

                {/* 表格 */}
                <Table
                    rowSelection={{
                        selectedRowKeys: selectedIpRowKeys,
                        onChange: (newSelectedRowKeys: React.Key[]) => {
                            setSelectedIpRowKeys(newSelectedRowKeys);
                        },
                        columnWidth: 50
                    }}
                    columns={customIpColumns}
                    dataSource={filteredIpData}
                    pagination={{
                        total: filteredIpData.length,
                        pageSize: 10,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `共 ${total} 条`
                    }}
                />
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

            <Drawer
                title={editingPolicy ? "编辑策略" : "添加策略"}
                open={isModalVisible}
                onClose={handleCancel}
                width={600}
                footer={
                    <div style={{ textAlign: 'right' }}>
                        <Space>
                            <Button onClick={handleCancel}>取消</Button>
                            <Button type="primary" onClick={() => form.submit()}>确定</Button>
                        </Space>
                    </div>
                }
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleAdd}
                >
                    {/* 第一组：基本信息 */}
                    <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>基本信息</Typography.Title>

                    <Form.Item
                        name="policyName"
                        rules={[{ required: true, message: '请输入策略名称' }]}
                    >
                        <LabelInput
                            label="策略名称"
                            labelWidth={100}
                            required
                            placeholder="请输入策略名称"
                        />
                    </Form.Item>

                    <Form.Item
                        name="assetGroup"
                        rules={[{ required: true, message: '请选择防护资产组' }]}
                    >
                        <LabelSelect
                            label="防护资产组"
                            labelWidth={100}
                            required
                            placeholder="请选择防护资产组"
                            options={assetGroupOptions}
                        />
                    </Form.Item>

                    <Form.Item name="description">
                        <LabelInput
                            label="描述"
                            labelWidth={100}
                            placeholder="请输入描述信息"
                        />
                    </Form.Item>

                    <Divider style={{ margin: '24px 0' }} />

                    {/* 第二组：情报匹配 */}
                    <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>情报匹配</Typography.Title>

                    <Form.Item
                        name="publicIntelEnabled"
                        initialValue={true}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <span style={{ minWidth: '100px' }}>公有情报源</span>
                            <Switch
                                checked={publicIntelEnabled}
                                onChange={(checked) => setPublicIntelEnabled(checked)}
                            />
                        </div>
                    </Form.Item>

                    <Form.Item
                        name="intelligenceVendor"
                        rules={[{ required: publicIntelEnabled, message: '请选择情报厂商' }]}
                        initialValue={intelligenceVendorOptions.map(opt => opt.value)}
                    >
                        <LabelSelect
                            label="情报厂商"
                            labelWidth={100}
                            mode="multiple"
                            required={publicIntelEnabled}
                            placeholder="请选择情报厂商"
                            options={intelligenceVendorOptions}
                            disabled={!publicIntelEnabled}
                        />
                    </Form.Item>

                    <Form.Item
                        name="intelligenceTypeSettings"
                        rules={[{ required: publicIntelEnabled, message: '请选择威胁类型' }]}
                        initialValue={intelligenceTypeOptions.map(opt => opt.value)}
                    >
                        <LabelSelect
                            label="威胁类型"
                            labelWidth={100}
                            mode="multiple"
                            required={publicIntelEnabled}
                            placeholder="请选择威胁类型"
                            options={intelligenceTypeOptions}
                            disabled={!publicIntelEnabled}
                        />
                    </Form.Item>

                    <Form.Item
                        name="assetTypeSettings"
                        rules={[{ required: publicIntelEnabled, message: '请选择情报资产类型' }]}
                        initialValue={assetTypeOptions.map(opt => opt.value)}
                    >
                        <LabelSelect
                            label="情报资产类型"
                            labelWidth={100}
                            mode="multiple"
                            required={publicIntelEnabled}
                            placeholder="请选择情报资产类型"
                            options={assetTypeOptions}
                            disabled={!publicIntelEnabled}
                        />
                    </Form.Item>

                    <Form.Item name="threatLevel" rules={[{ required: publicIntelEnabled, message: '请选择情报威胁等级' }]}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', opacity: publicIntelEnabled ? 1 : 0.5 }}>
                            <span style={{ minWidth: '100px' }}>
                                {publicIntelEnabled && <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>}
                                情报威胁等级
                            </span>
                            <Checkbox.Group style={{ flex: 1 }} disabled={!publicIntelEnabled}>
                                <Checkbox value="高危">高危</Checkbox>
                                <Checkbox value="中危">中危</Checkbox>
                                <Checkbox value="低危">低危</Checkbox>
                            </Checkbox.Group>
                        </div>
                    </Form.Item>

                    <Form.Item name="confidenceLevel" rules={[{ required: publicIntelEnabled, message: '请选择置信度' }]}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', opacity: publicIntelEnabled ? 1 : 0.5 }}>
                            <span style={{ minWidth: '100px' }}>
                                {publicIntelEnabled && <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>}
                                置信度
                            </span>
                            <Checkbox.Group style={{ flex: 1 }} disabled={!publicIntelEnabled}>
                                <Checkbox value="高">高</Checkbox>
                                <Checkbox value="中">中</Checkbox>
                                <Checkbox value="低">低</Checkbox>
                            </Checkbox.Group>
                        </div>
                    </Form.Item>

                    <Divider style={{ margin: '24px 0' }} />

                    {/* 第三组：自定义源 */}
                    <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>自定义源</Typography.Title>

                    <Form.Item
                        name="customSource"
                        initialValue={['custom_url', 'custom_ip']}
                    >
                        <LabelSelect
                            label="自定义源"
                            labelWidth={100}
                            mode="multiple"
                            placeholder="请选择自定义源"
                            options={[
                                { label: '自定义外联URL', value: 'custom_url' },
                                { label: '自定义外联IP', value: 'custom_ip' },
                            ]}
                        />
                    </Form.Item>

                    <Divider style={{ margin: '24px 0' }} />

                    {/* 第三组：处置配置 */}
                    <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>处置配置</Typography.Title>

                    <Form.Item
                        name="action"
                        rules={[{ required: true, message: '请选择处理动作' }]}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <span style={{ minWidth: '100px' }}>
                                <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>
                                处理动作
                            </span>
                            <Radio.Group style={{ flex: 1 }}>
                                {/* 阻断选项 - 根据权限控制 */}
                                {selectedPermissions.includes('policy_control') && (
                                    <Radio value="阻断">阻断</Radio>
                                )}
                                <Radio value="监控">监控</Radio>
                            </Radio.Group>
                        </div>
                    </Form.Item>
                </Form>
            </Drawer>

            {/* URL 添加/编辑 Modal */}
            <Modal
                title={editingUrl ? "编辑外联URL" : "添加外联URL"}
                open={isUrlModalVisible}
                onOk={handleUrlOk}
                onCancel={handleUrlCancel}
                okText="确定"
                cancelText="取消"
                width={600}
            >
                <Form
                    form={urlForm}
                    layout="vertical"
                >
                    <Form.Item
                        name="url"
                        rules={[{ required: true, message: '请输入外联URL' }]}
                    >
                        <LabelInput
                            label="外联URL"
                            required
                            placeholder="http://example.com 或 https://example.com/.*"
                            tooltip={
                                <div>
                                    仅支持以下形式的URL:<br />
                                    1、127.0.0.1/test/test.php<br />
                                    2、/test/test.php<br />
                                    3、www.xxx.com<br />
                                    注：不支持带参数的URL
                                </div>
                            }
                        />
                    </Form.Item>

                    <Form.Item
                        name="matchType"
                        rules={[{ required: true, message: '请选择匹配类型' }]}
                    >
                        <LabelSelect
                            label="匹配类型"
                            required
                            placeholder="请选择匹配类型"
                            options={[
                                { label: '精确匹配', value: '精确匹配' },
                                { label: '正则匹配', value: '正则匹配' }
                            ]}
                        />
                    </Form.Item>

                    <Row gutter={16} align="middle" style={{ marginBottom: 24 }}>
                        <Col flex="1">
                            <Form.Item
                                noStyle
                                shouldUpdate={(prevValues, currentValues) => prevValues.isPermanent !== currentValues.isPermanent}
                            >
                                {({ getFieldValue }) => (
                                    <Form.Item
                                        name="expiryTime"
                                        rules={[
                                            { required: !getFieldValue('isPermanent'), message: '请选择过期时间' }
                                        ]}
                                        style={{ marginBottom: 0 }}
                                    >
                                        <LabelDatePicker
                                            label="过期时间"
                                            required={!getFieldValue('isPermanent')}
                                            showTime
                                            format="YYYY-MM-DD HH:mm:ss"
                                            placeholder="请选择过期时间"
                                            disabled={getFieldValue('isPermanent')}
                                        />
                                    </Form.Item>
                                )}
                            </Form.Item>
                        </Col>
                        <Col flex="none">
                            <Form.Item
                                name="isPermanent"
                                valuePropName="checked"
                                initialValue={false}
                                style={{ marginBottom: 0 }}
                            >
                                <Checkbox onChange={(e) => {
                                    if (e.target.checked) {
                                        urlForm.setFieldValue('expiryTime', null);
                                    }
                                }}>
                                    永久有效
                                </Checkbox>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="description">
                        <LabelTextArea
                            label="描述"
                            placeholder="请输入描述"
                            rows={4}
                        />
                    </Form.Item>
                </Form>
            </Modal>

            {/* URL 导入 Modal */}
            <Modal
                title="导入外联URL"
                open={isUrlImportModalVisible}
                onCancel={() => setIsUrlImportModalVisible(false)}
                footer={null}
            >
                <div style={{ marginBottom: 16 }}>
                    <Upload.Dragger
                        name="file"
                        action="/api/url/import"
                        accept=".xlsx,.xls"
                        showUploadList={true}
                        maxCount={1}
                        onChange={(info) => {
                            if (info.file.status === 'done') {
                                message.success(`${info.file.name} 导入成功`);
                                setIsUrlImportModalVisible(false);
                            } else if (info.file.status === 'error') {
                                message.error(`${info.file.name} 导入失败`);
                            }
                        }}
                    >
                        <p className="ant-upload-drag-icon">
                            <UploadOutlined />
                        </p>
                        <p className="ant-upload-text">
                            点击或拖拽文件到此区域上传
                        </p>
                    </Upload.Dragger>
                </div>
                <div style={{
                    padding: '8px 16px',
                    background: '#f5f5f5',
                    borderRadius: 6,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>
                        先下载模板，在模板中填写需要上传的数据
                    </span>
                    <Button
                        type="link"
                        onClick={handleDownloadUrlTemplate}
                        style={{ padding: 0 }}
                    >
                        下载模板
                    </Button>
                </div>
            </Modal>

            {/* IP 添加/编辑 Modal */}
            <Modal
                title={editingIp ? "编辑外联IP" : "添加外联IP"}
                open={isIpModalVisible}
                onOk={handleIpOk}
                onCancel={handleIpCancel}
                okText="确定"
                cancelText="取消"
                width={600}
            >
                <Form
                    form={ipForm}
                    layout="vertical"
                >
                    <Form.Item
                        name="ip"
                        rules={[{ required: true, message: '请输入外联IP' }]}
                    >
                        <LabelInput
                            label="外联IP"
                            required
                            placeholder="192.168.1.1"
                        />
                    </Form.Item>

                    <Form.Item
                        name="portRange"
                        rules={[{ required: true, message: '请输入端口范围' }]}
                    >
                        <LabelInput
                            label="端口范围"
                            required
                            placeholder="80 或 8000-9000"
                            tooltip={
                                <div>
                                    例如: 80 或 1-65535, 0为全部端口
                                </div>
                            }
                        />
                    </Form.Item>

                    <Row gutter={16} align="middle" style={{ marginBottom: 24 }}>
                        <Col flex="1">
                            <Form.Item
                                noStyle
                                shouldUpdate={(prevValues, currentValues) => prevValues.isPermanent !== currentValues.isPermanent}
                            >
                                {({ getFieldValue }) => (
                                    <Form.Item
                                        name="expiryTime"
                                        rules={[
                                            { required: !getFieldValue('isPermanent'), message: '请选择过期时间' }
                                        ]}
                                        style={{ marginBottom: 0 }}
                                    >
                                        <LabelDatePicker
                                            label="过期时间"
                                            required={!getFieldValue('isPermanent')}
                                            showTime
                                            format="YYYY-MM-DD HH:mm:ss"
                                            placeholder="请选择过期时间"
                                            disabled={getFieldValue('isPermanent')}
                                        />
                                    </Form.Item>
                                )}
                            </Form.Item>
                        </Col>
                        <Col flex="none">
                            <Form.Item
                                name="isPermanent"
                                valuePropName="checked"
                                initialValue={false}
                                style={{ marginBottom: 0 }}
                            >
                                <Checkbox onChange={(e) => {
                                    if (e.target.checked) {
                                        ipForm.setFieldValue('expiryTime', null);
                                    }
                                }}>
                                    永久有效
                                </Checkbox>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item name="description">
                        <LabelTextArea
                            label="描述"
                            placeholder="请输入描述"
                            rows={4}
                        />
                    </Form.Item>
                </Form>
            </Modal>

            {/* IP 导入 Modal */}
            <Modal
                title="导入外联IP"
                open={isIpImportModalVisible}
                onCancel={() => setIsIpImportModalVisible(false)}
                footer={null}
            >
                <div style={{ marginBottom: 16 }}>
                    <Upload.Dragger
                        name="file"
                        action="/api/ip/import"
                        accept=".xlsx,.xls"
                        showUploadList={true}
                        maxCount={1}
                        onChange={(info) => {
                            if (info.file.status === 'done') {
                                message.success(`${info.file.name} 导入成功`);
                                setIsIpImportModalVisible(false);
                            } else if (info.file.status === 'error') {
                                message.error(`${info.file.name} 导入失败`);
                            }
                        }}
                    >
                        <p className="ant-upload-drag-icon">
                            <UploadOutlined />
                        </p>
                        <p className="ant-upload-text">
                            点击或拖拽文件到此区域上传
                        </p>
                    </Upload.Dragger>
                </div>
                <div style={{
                    padding: '8px 16px',
                    background: '#f5f5f5',
                    borderRadius: 6,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>
                        先下载模板，在模板中填写需要上传的数据
                    </span>
                    <Button
                        type="link"
                        onClick={handleDownloadIpTemplate}
                        style={{ padding: 0 }}
                    >
                        下载模板
                    </Button>
                </div>
            </Modal>
        </Card>
    );
};

export default ExternalPolicy;