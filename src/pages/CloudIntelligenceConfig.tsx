import React, { useState } from 'react';
import {
    Card,
    Form,
    Button,
    Checkbox,
    InputNumber,
    Slider,
    Space,
    Divider,
    message,
    Modal,
    Progress,
    Alert,
    Collapse,
    Row,
    Col,
    Typography,
    Switch,
    Input,
    Select,
    Tag,
    Radio,
} from 'antd';
import {
    SaveOutlined,
    SearchOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;
const { Panel } = Collapse;
const { Option } = Select;

const CustomStyle = () => (
    <style>
        {`
            .custom-collapse .ant-collapse-header {
                align-items: center !important;
            }
            .custom-collapse .ant-collapse-expand-icon {
                display: flex;
                align-items: center;
                margin-right: 8px;
            }
            .subscription-mode-radio .ant-radio-wrapper {
                align-items: flex-start !important;
                display: flex !important;
            }
            .subscription-mode-radio .ant-radio {
                margin-top: 3px !important;
                flex-shrink: 0;
                align-self: flex-start !important;
            }
            .subscription-mode-radio .ant-radio-wrapper > span:last-child {
                padding-top: 0 !important;
            }
        `}
    </style>
);

// 情报类型定义(基于PRD)
const THREAT_TYPES = [
    { value: 'malware', label: '恶意软件(Malware)', defaultEnabled: true },
    { value: 'phishing', label: '钓鱼(Phishing)', defaultEnabled: true },
    { value: 'c2', label: 'C&C服务器(C2)', defaultEnabled: true },
    { value: 'adware', label: '流氓推广(Adware)', defaultEnabled: false },
    { value: 'mining', label: '挖矿(Mining)', defaultEnabled: true },
    { value: 'botnet', label: '僵尸网络(Botnet)', defaultEnabled: true },
    { value: 'scanner', label: '扫描器(Scanner)', defaultEnabled: true },
    { value: 'suspicious', label: '可疑行为(Suspicious)', defaultEnabled: false },
];

// 二级标签定义
// @ts-expect-error - Kept for future use
const _SECONDARY_TAGS = {
    malware: [
        { value: 'ransomware', label: '勒索软件(Ransomware)', defaultEnabled: true },
        { value: 'trojan', label: '木马(Trojan)', defaultEnabled: true },
        { value: 'grayware', label: '灰色软件(Grayware)', defaultEnabled: false },
        { value: 'backdoor', label: '后门(Backdoor)', defaultEnabled: true },
    ],
    adware: [
        { value: 'browser_hijack', label: '浏览器劫持', defaultEnabled: false },
        { value: 'popup', label: '推广弹窗', defaultEnabled: false },
        { value: 'bundled', label: '捆绑安装', defaultEnabled: false },
    ],
    phishing: [
        { value: 'credential_theft', label: '凭证窃取', defaultEnabled: true },
        { value: 'fake_login', label: '假冒登录页', defaultEnabled: true },
    ],
    c2: [
        { value: 'http_c2', label: 'HTTP C2', defaultEnabled: true },
        { value: 'dns_c2', label: 'DNS C2', defaultEnabled: true },
    ],
};

// 可选的厂商列表
const AVAILABLE_VENDORS = [
    { id: 'qax', name: '奇安信', logo: '/images/奇安信.png' },
    { id: 'tencent', name: '腾讯', logo: '/images/腾讯.png' },
    { id: '360', name: '360', logo: '/images/360.png' },
    { id: 'aliyun', name: '阿里云', logo: '/images/阿里.png' },
    { id: 'huawei', name: '华为', logo: '/images/华为.png' },
    { id: 'nsfocus', name: '绿盟', logo: '/images/绿盟.png' },
    { id: 'knownsec', name: '知道创宇', logo: '/images/知道创宇.png' },
];

// IOC类型定义
const IOC_TYPES = [
    { value: 'ip', label: 'IP地址' },
    { value: 'domain', label: '域名' },
    { value: 'url', label: 'URL' },
];

// 威胁等级定义
const THREAT_LEVELS = [
    { value: 'high', label: '高危' },
    { value: 'medium', label: '中危' },
    { value: 'low', label: '低危' },
];

// 置信度定义
const CONFIDENCE_LEVELS = [
    { value: 'high', label: '高' },
    { value: 'low', label: '低' },
];

// 新威胁类型定义
const NEW_THREAT_TYPES = [
    { value: 'remoteTrojan', label: '远程木马' },
    { value: 'stealerTrojan', label: '窃密木马' },
    { value: 'backdoor', label: '后门软件' },
    { value: 'botnet', label: '僵尸网络' },
    { value: 'ransomware', label: '勒索软件' },
    { value: 'apt', label: 'APT' },
    { value: 'cryptominer', label: '挖矿病毒' },
    { value: 'hackerTool', label: '黑客工具' },
    { value: 'maliciousDownload', label: '恶意下载' },
    { value: 'adware', label: '流氓推广' },
    { value: 'exploit', label: '漏洞利用' },
    { value: 'phishing', label: '社工钓鱼' },
    { value: 'infector', label: '感染型病毒' },
    { value: 'genericTrojan', label: '普通木马' },
];

// 所有可用的情报标签
const ALL_INTELLIGENCE_TAGS = [
    { id: 'apt', name: 'APT攻击' },
    { id: 'ransomware', name: '勒索软件' },
    { id: 'trojan', name: '木马病毒' },
    { id: 'botnet', name: '僵尸网络' },
    { id: 'phishing', name: '钓鱼攻击' },
    { id: 'cryptominer', name: '挖矿木马' },
    { id: 'backdoor', name: '后门程序' },
    { id: 'worm', name: '蠕虫病毒' },
    { id: 'ddos', name: 'DDoS攻击' },
    { id: 'c2', name: 'C2服务器' },
    { id: 'scanner', name: '扫描探测' },
    { id: 'exploit', name: '漏洞利用' },
    { id: 'malicious_domain', name: '恶意域名' },
    { id: 'suspicious_ip', name: '可疑IP' },
    { id: 'malware_family', name: '恶意软件家族' },
];

const CloudIntelligenceConfig: React.FC = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [testModalVisible, setTestModalVisible] = useState(false);
    const [testResult, setTestResult] = useState<any>(null);
    const [newThreatTypesMode, setNewThreatTypesMode] = useState(true);
    const [threatTypesCollapseActiveKey, setThreatTypesCollapseActiveKey] = useState<string | string[]>([]);

    // 情报标签相关状态
    const [tagModalVisible, setTagModalVisible] = useState(false);
    const [selectedTags, setSelectedTags] = useState<string[]>([]);
    const [tempSelectedTags, setTempSelectedTags] = useState<string[]>([]);
    const [tagSearchText, setTagSearchText] = useState('');

    const handleNewThreatTypesModeChange = () => {
        setNewThreatTypesMode(prev => {
            const newMode = !prev;
            form.setFieldValue('new_threat_types', newMode ? NEW_THREAT_TYPES.map(t => t.value) : []);
            return newMode;
        });
    };

    // 保存配置
    const handleSave = async (values: any) => {
        setLoading(true);
        try {
            // 构建配置对象
            const config = {
                selected_vendors: values.selected_vendors || [],
                vendor_threshold: values.vendor_threshold,
                enabled_types: values.enabled_types || [],
                tag_policies: values.tag_policies || {},
            };

            console.log('保存云端默认配置:', config);

            // 模拟API调用
            await new Promise((resolve) => setTimeout(resolve, 1000));

            message.success('云端默认配置已更新');
        } catch (error) {
            message.error('保存失败,请重试');
        } finally {
            setLoading(false);
        }
    };

    // 立即推送
    // @ts-expect-error - Kept for future use
    const _handlePushNow = () => {
        Modal.confirm({
            title: '确认立即推送配置?',
            content: (
                <div>
                    <p>将立即推送最新配置到所有使用云端默认配置的设备</p>
                    <Alert
                        message="预计影响设备"
                        description="约 128 台设备将收到配置更新,并在5分钟内完成情报重新同步"
                        type="info"
                        showIcon
                        style={{ marginTop: 12 }}
                    />
                </div>
            ),
            okText: '确认推送',
            cancelText: '取消',
            onOk: async () => {
                const hide = message.loading('正在推送配置...', 0);
                await new Promise((resolve) => setTimeout(resolve, 2000));
                hide();
                message.success('配置推送成功,设备将在5分钟内完成同步');
            },
        });
    };

    // 测试配置
    // @ts-expect-error - Kept for future use
    const _handleTestConfig = async () => {
        const values = form.getFieldsValue();

        setTestModalVisible(true);
        setTestResult(null);

        // 模拟配置测试
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // 模拟测试结果
        const mockResult = {
            total_count: 1234567,
            filtered_count: 89432,
            filter_ratio: 7.2,
            distribution: [
                { type: '恶意软件', count: 45231, percentage: 50.6 },
                { type: 'C&C服务器', count: 23145, percentage: 25.9 },
                { type: '钓鱼', count: 12456, percentage: 13.9 },
                { type: '挖矿', count: 8600, percentage: 9.6 },
            ],
            recommendation: values.vendor_threshold >= 5
                ? '当前配置较为严格,适合高可信度需求'
                : '当前配置较为宽松,注意误报风险',
            warning: values.vendor_threshold >= 7
                ? '筛选比例过低可能导致漏报'
                : null,
        };

        setTestResult(mockResult);
    };

    // 快捷操作
    // @ts-expect-error - Kept for future use
    const _handleSelectAll = () => {
        form.setFieldValue('enabled_types', THREAT_TYPES.map(t => t.value));
    };

    // @ts-expect-error - Kept for future use
    const _handleInvertSelection = () => {
        const current = form.getFieldValue('enabled_types') || [];
        const all = THREAT_TYPES.map(t => t.value);
        const inverted = all.filter(t => !current.includes(t));
        form.setFieldValue('enabled_types', inverted);
    };

    // @ts-expect-error - Kept for future use
    const _handleRecommended = () => {
        form.setFieldValue('enabled_types', THREAT_TYPES.filter(t => t.defaultEnabled).map(t => t.value));
    };

    // 打开标签选择模态框
    // @ts-expect-error - Kept for future use
    const _handleOpenTagModal = () => {
        setTempSelectedTags([...selectedTags]);
        setTagSearchText('');
        setTagModalVisible(true);
    };

    // 搜索标签
    const handleSearchTags = () => {
        // 搜索逻辑已通过 filteredTags 实时过滤
    };

    // 切换标签选中状态
    const handleToggleTag = (tagId: string) => {
        if (tempSelectedTags.includes(tagId)) {
            setTempSelectedTags(tempSelectedTags.filter(id => id !== tagId));
        } else {
            setTempSelectedTags([...tempSelectedTags, tagId]);
        }
    };

    // 移除候选区的标签
    const handleRemoveTag = (tagId: string) => {
        setTempSelectedTags(tempSelectedTags.filter(id => id !== tagId));
    };

    // 确认选择标签
    const handleConfirmTags = () => {
        setSelectedTags([...tempSelectedTags]);
        setTagModalVisible(false);
        message.success(`已选择 ${tempSelectedTags.length} 个标签`);
    };

    // 取消选择标签
    const handleCancelTags = () => {
        setTagModalVisible(false);
    };

    // 移除已选择的标签
    // @ts-expect-error - Kept for future use
    const _handleRemoveSelectedTag = (tagId: string) => {
        setSelectedTags(selectedTags.filter(id => id !== tagId));
    };

    // 过滤标签
    const filteredTags = ALL_INTELLIGENCE_TAGS.filter(tag =>
        tag.name.toLowerCase().includes(tagSearchText.toLowerCase())
    );

    return (
        <Card>
            <CustomStyle />
            <Form
                form={form}
                layout="vertical"
                onFinish={handleSave}
                initialValues={{
                    vendor_threshold: 0,
                    selected_vendors: AVAILABLE_VENDORS.map(vendor => vendor.id), // 默认全选所有厂商
                    enableCloudIntelligenceConfig: false, // 默认关闭
                    enabled_types: THREAT_TYPES.filter(t => t.defaultEnabled).map(t => t.value),
                    tag_policies: {},
                    ioc_types: IOC_TYPES.map(t => t.value), // 默认全选
                    threat_levels: THREAT_LEVELS.map(t => t.value), // 默认全选
                    intelligence_activity_value: 1,
                    intelligence_activity_unit: 'month',
                    confidence_levels: CONFIDENCE_LEVELS.map(t => t.value), // 默认全选
                    new_threat_types: NEW_THREAT_TYPES.map(t => t.value), // 默认全选
                    subscription_mode: 'loose', // 默认宽松模式
                }}
                style={{ width: 1280, margin: '0 auto' }}
            >
                {/* 全局开关 */}
                <Form.Item
                    name="enableCloudIntelligenceConfig"
                    label="云端情报配置"
                    valuePropName="checked"
                    layout='horizontal'
                    wrapperCol={{ style: { marginLeft: 16 } }}
                >
                    <Switch />
                </Form.Item>

                <Divider />

                {/* 配置项一: 情报厂商偏好 */}
                <div>
                    <h3 style={{ marginBottom: 16, marginLeft: 8 }}>情报厂商偏好</h3>
                    <div style={{ paddingLeft: 8 }}>
                        <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                            prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                        }>
                            {({ getFieldValue }) => {
                                const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                                return (
                                    <Form.Item name="selected_vendors">
                                        <Checkbox.Group style={{ width: '100%' }} disabled={!enableCloudIntelligenceConfig}>
                                            <Row gutter={[16, 16]}>
                                                {AVAILABLE_VENDORS.map((vendor) => (
                                                    <Col span={6} key={vendor.id}>
                                                        <Checkbox value={vendor.id}>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                                {vendor.name}
                                                                <img
                                                                    src={vendor.logo}
                                                                    alt={vendor.name}
                                                                    style={{
                                                                        width: '24px',
                                                                        height: '24px',
                                                                        objectFit: 'contain',
                                                                        verticalAlign: 'middle'
                                                                    }}
                                                                />
                                                            </span>
                                                        </Checkbox>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>
                                );
                            }}
                        </Form.Item>

                        <div style={{
                            background: '#e6f4ff',
                            padding: '12px',
                            borderRadius: '6px',
                            border: '1px solid #91caff',
                            lineHeight: '1.6',
                            fontSize: '14px',
                            marginTop: '16px',
                        }}>
                            <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                选择情报厂商，选中的厂商情报将被下发到设备。
                            </p>
                        </div>
                    </div>
                </div>

                <Divider />

                {/* 配置项二: 情报IOC类型 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>情报IOC类型</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Form.Item name="ioc_types">
                                        <Checkbox.Group style={{ width: '100%' }} disabled={!enableCloudIntelligenceConfig}>
                                            <Row gutter={[16, 16]}>
                                                {IOC_TYPES.map((type) => (
                                                    <Col span={6} key={type.value}>
                                                        <Checkbox value={type.value}>{type.label}</Checkbox>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                        marginTop: '16px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            选择需要订阅的情报指标类型，支持IP地址、域名和URL格式。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项二: 判黑厂商数阈值 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig ||
                    prevValues.selected_vendors !== currentValues.selected_vendors
                }>
                    {({ getFieldValue, setFieldsValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        const selectedVendors = getFieldValue('selected_vendors') || [];
                        const maxVendorThreshold = selectedVendors.length;

                        // Ensure current value doesn't exceed new max
                        const currentVendorThreshold = getFieldValue('vendor_threshold');
                        if (currentVendorThreshold > maxVendorThreshold) {
                            setFieldsValue({ vendor_threshold: maxVendorThreshold });
                        }

                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>判黑厂商数量</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Row gutter={24}>
                                        <Col span={12}>
                                            <Form.Item
                                                name="vendor_threshold"
                                            >
                                                <InputNumber
                                                    min={0}
                                                    max={maxVendorThreshold}
                                                    style={{ width: '25%' }}
                                                    addonAfter="家厂商"
                                                    disabled={!enableCloudIntelligenceConfig}
                                                />
                                            </Form.Item>
                                        </Col>
                                        <Col span={12}>
                                            <Form.Item
                                                name="vendor_threshold_slider"
                                                dependencies={['vendor_threshold']}
                                            >
                                                {({ getFieldValue, setFieldValue }) => (
                                                    <Slider
                                                        min={0}
                                                        max={maxVendorThreshold}
                                                        value={getFieldValue('vendor_threshold')}
                                                        onChange={(val) => setFieldValue('vendor_threshold', val)}
                                                        marks={{ 0: '0', [maxVendorThreshold]: maxVendorThreshold.toString() }}
                                                        disabled={!enableCloudIntelligenceConfig}
                                                    />
                                                )}
                                            </Form.Item>
                                        </Col>
                                    </Row>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            默认设置为0，表示不限制厂商数量。最大值等于已选择的厂商数量。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项三: 威胁等级筛选 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>威胁等级</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Form.Item name="threat_levels">
                                        <Checkbox.Group style={{ width: '100%' }} disabled={!enableCloudIntelligenceConfig}>
                                            <Row gutter={[16, 16]}>
                                                {THREAT_LEVELS.map((level) => (
                                                    <Col span={6} key={level.value}>
                                                        <Checkbox value={level.value}>{level.label}</Checkbox>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                        marginTop: '16px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            选择需要订阅的威胁等级，未选中的等级将被过滤。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项四: 情报活跃度筛选 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>情报活跃度</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Form.Item name="intelligence_activity_value">
                                        <InputNumber
                                            min={0}
                                            style={{ width: '25%' }}
                                            disabled={!enableCloudIntelligenceConfig}
                                            addonAfter={
                                                <Form.Item name="intelligence_activity_unit" noStyle>
                                                    <Select style={{ width: '80px' }} disabled={!enableCloudIntelligenceConfig}>
                                                        <Option value="minute">分钟</Option>
                                                        <Option value="hour">小时</Option>
                                                        <Option value="day">天</Option>
                                                        <Option value="month">月</Option>
                                                    </Select>
                                                </Form.Item>
                                            }
                                        />
                                    </Form.Item>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                        marginTop: '16px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            选择情报的活跃时间范围，例如：7天内活跃的情报。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项五: 置信度筛选 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>置信度</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Form.Item name="confidence_levels">
                                        <Checkbox.Group style={{ width: '100%' }} disabled={!enableCloudIntelligenceConfig}>
                                            <Row gutter={[16, 16]}>
                                                {CONFIDENCE_LEVELS.map((level) => (
                                                    <Col span={6} key={level.value}>
                                                        <Checkbox value={level.value}>{level.label}</Checkbox>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                        marginTop: '16px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            选择需要订阅的情报置信度，未选中的置信度将被过滤。
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项六: 威胁类似筛选 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>威胁类型</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Collapse
                                        activeKey={threatTypesCollapseActiveKey}
                                        onChange={(key) => setThreatTypesCollapseActiveKey(key)}
                                        className="custom-collapse"
                                    >
                                        <Panel
                                            key="1"
                                            header={
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    width: '100%',
                                                    padding: '4px 0'
                                                }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span>{threatTypesCollapseActiveKey.includes('1') ? '收起' : '展开'}</span>
                                                    </div>
                                                    <Button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleNewThreatTypesModeChange();
                                                        }}
                                                        disabled={!enableCloudIntelligenceConfig}
                                                    >
                                                        {newThreatTypesMode ? '反选' : '全选'}
                                                    </Button>
                                                </div>
                                            }
                                        >
                                            <Form.Item name="new_threat_types" style={{ marginBottom: 0 }}>
                                                <Checkbox.Group style={{ width: '100%' }} disabled={!enableCloudIntelligenceConfig}>
                                                    <Row gutter={[16, 16]}>
                                                        {NEW_THREAT_TYPES.map((type) => (
                                                            <Col span={6} key={type.value}>
                                                                <Checkbox value={type.value}>{type.label}</Checkbox>
                                                            </Col>
                                                        ))}
                                                    </Row>
                                                </Checkbox.Group>
                                            </Form.Item>
                                        </Panel>
                                    </Collapse>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 配置项: 情报标签 - 暂时隐藏 */}
                {/* <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>情报标签</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <div style={{
                                        background: '#f5f5f5',
                                        border: '1px dashed #d9d9d9',
                                        borderRadius: '6px',
                                        padding: '16px',
                                    }}>
                                        {selectedTags.length === 0 ? (
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                minHeight: '48px',
                                                color: '#999',
                                            }}>
                                                暂无标签
                                            </div>
                                        ) : (
                                            <Space wrap>
                                                {selectedTags.map(tagId => {
                                                    const tag = ALL_INTELLIGENCE_TAGS.find(t => t.id === tagId);
                                                    if (!tag) return null;
                                                    return (
                                                        <Tag
                                                            key={tag.id}
                                                            color="blue"
                                                            closable
                                                            onClose={() => handleRemoveSelectedTag(tag.id)}
                                                        >
                                                            {tag.name}
                                                        </Tag>
                                                    );
                                                })}
                                            </Space>
                                        )}
                                    </div>
                                    <Button
                                        icon={<PlusOutlined />}
                                        onClick={handleOpenTagModal}
                                        style={{ marginTop: 12 }}
                                        disabled={!enableCloudIntelligenceConfig}
                                    >
                                        添加标签
                                    </Button>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider /> */}

                {/* 配置项: 订阅模式 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <div>
                                <h3 style={{ marginBottom: 16, marginLeft: 8 }}>订阅模式</h3>
                                <div style={{ paddingLeft: 8 }}>
                                    <Form.Item name="subscription_mode">
                                        <Radio.Group disabled={!enableCloudIntelligenceConfig} className="subscription-mode-radio">
                                            <Space direction="vertical" size="middle">
                                                <Radio value="loose">
                                                    <div>
                                                        <div style={{ fontWeight: 500 }}>宽松模式</div>
                                                        <div style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '13px', marginTop: '4px' }}>
                                                            按照订阅方式筛选的情报未达到上限时，会自动使用基础下发配置筛选的情报做补充
                                                        </div>
                                                    </div>
                                                </Radio>
                                                <Radio value="strict">
                                                    <div>
                                                        <div style={{ fontWeight: 500 }}>严格模式</div>
                                                        <div style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '13px', marginTop: '4px' }}>
                                                            严格执行订阅配置，即使情报未达到上限也只下发符合订阅条件的情报
                                                        </div>
                                                    </div>
                                                </Radio>
                                            </Space>
                                        </Radio.Group>
                                    </Form.Item>

                                    <div style={{
                                        background: '#e6f4ff',
                                        padding: '12px',
                                        borderRadius: '6px',
                                        border: '1px solid #91caff',
                                        lineHeight: '1.6',
                                        fontSize: '14px',
                                        marginTop: '16px',
                                    }}>
                                        <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)' }}>
                                            <strong>示例：</strong>
                                        </p>
                                        <p style={{ margin: '8px 0 0 0', color: 'rgba(0, 0, 0, 0.65)' }}>
                                            • 宽松模式：下发300万订阅情报 + 100万基础配置情报（补充至上限）
                                        </p>
                                        <p style={{ margin: '4px 0 0 0', color: 'rgba(0, 0, 0, 0.65)' }}>
                                            • 严格模式：仅下发300万订阅情报
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                </Form.Item>

                <Divider />

                {/* 操作按钮 */}
                <Form.Item noStyle shouldUpdate={(prevValues, currentValues) =>
                    prevValues.enableCloudIntelligenceConfig !== currentValues.enableCloudIntelligenceConfig
                }>
                    {({ getFieldValue }) => {
                        const enableCloudIntelligenceConfig = getFieldValue('enableCloudIntelligenceConfig');
                        return (
                            <Form.Item>
                                <Space size="large">
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        icon={<SaveOutlined />}
                                        loading={loading}
                                        disabled={!enableCloudIntelligenceConfig}
                                    >
                                        保存配置
                                    </Button>


                                </Space>
                            </Form.Item>
                        );
                    }}
                </Form.Item>
            </Form>

            {/* 配置测试结果模态框 */}
            <Modal
                title="配置测试结果"
                open={testModalVisible}
                onCancel={() => setTestModalVisible(false)}
                footer={[
                    <Button key="close" onClick={() => setTestModalVisible(false)}>
                        关闭
                    </Button>,
                    <Button
                        key="apply"
                        type="primary"
                        onClick={() => {
                            setTestModalVisible(false);
                            form.submit();
                        }}
                    >
                        应用此配置
                    </Button>,
                ]}
                width={700}
            >
                {!testResult ? (
                    <div style={{ textAlign: 'center', padding: '40px 0' }}>
                        <Progress type="circle" percent={100} status="active" />
                        <p style={{ marginTop: 16 }}>正在测试配置...</p>
                    </div>
                ) : (
                    <div>
                        <Alert
                            message="基于当前配置,从云端情报库筛选结果:"
                            type="info"
                            showIcon
                            style={{ marginBottom: 16 }}
                        />
                        <Space direction="vertical" style={{ width: '100%' }} size="large">
                            <div>
                                <Row gutter={16}>
                                    <Col span={8}>
                                        <Card size="small">
                                            <div style={{ textAlign: 'center' }}>
                                                <Text type="secondary">总情报数</Text>
                                                <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8 }}>
                                                    {testResult.total_count.toLocaleString()}
                                                </div>
                                            </div>
                                        </Card>
                                    </Col>
                                    <Col span={8}>
                                        <Card size="small">
                                            <div style={{ textAlign: 'center' }}>
                                                <Text type="secondary">筛选后情报数</Text>
                                                <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8, color: '#1890ff' }}>
                                                    {testResult.filtered_count.toLocaleString()}
                                                </div>
                                            </div>
                                        </Card>
                                    </Col>
                                    <Col span={8}>
                                        <Card size="small">
                                            <div style={{ textAlign: 'center' }}>
                                                <Text type="secondary">筛选比例</Text>
                                                <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8, color: '#52c41a' }}>
                                                    {testResult.filter_ratio}%
                                                </div>
                                            </div>
                                        </Card>
                                    </Col>
                                </Row>
                            </div>

                            <div>
                                <Title level={5}>按类型分布:</Title>
                                {testResult.distribution.map((item: any, index: number) => (
                                    <div key={index} style={{ marginBottom: 12 }}>
                                        <Row align="middle" gutter={8}>
                                            <Col span={6}>
                                                <Text>{item.type}:</Text>
                                            </Col>
                                            <Col span={12}>
                                                <Progress
                                                    percent={item.percentage}
                                                    format={() => `${item.count.toLocaleString()} 条`}
                                                />
                                            </Col>
                                            <Col span={6}>
                                                <Text type="secondary">({item.percentage}%)</Text>
                                            </Col>
                                        </Row>
                                    </div>
                                ))}
                            </div>

                            {testResult.warning && (
                                <Alert message={testResult.warning} type="warning" showIcon />
                            )}
                            <Alert
                                message="建议"
                                description={testResult.recommendation}
                                type="success"
                                showIcon
                            />
                        </Space>
                    </div>
                )}
            </Modal>

            {/* 标签选择模态框 */}
            <Modal
                title="添加情报标签"
                open={tagModalVisible}
                onCancel={handleCancelTags}
                footer={[
                    <Button key="cancel" onClick={handleCancelTags}>
                        取消
                    </Button>,
                    <Button key="confirm" type="primary" onClick={handleConfirmTags}>
                        确定
                    </Button>,
                ]}
                width={800}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* 搜索区 */}
                    <div>
                        <Space.Compact style={{ width: '100%' }}>
                            <Input
                                placeholder="搜索标签名称"
                                value={tagSearchText}
                                onChange={(e) => setTagSearchText(e.target.value)}
                                onPressEnter={handleSearchTags}
                                prefix={<SearchOutlined />}
                            />
                            <Button type="primary" onClick={handleSearchTags}>
                                搜索
                            </Button>
                        </Space.Compact>
                    </div>

                    {/* 标签展示区 */}
                    <div>
                        <div style={{
                            marginBottom: 8,
                            fontSize: 14,
                            fontWeight: 500,
                            color: 'rgba(0, 0, 0, 0.85)',
                        }}>
                            全部标签
                        </div>
                        <div style={{
                            border: '1px dashed #d9d9d9',
                            borderRadius: '6px',
                            padding: '16px',
                            minHeight: '200px',
                            maxHeight: '300px',
                            overflowY: 'auto',
                            background: '#fff',
                        }}>
                            {filteredTags.length === 0 ? (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '168px',
                                    color: '#999',
                                }}>
                                    未找到匹配的标签
                                </div>
                            ) : (
                                <Space wrap>
                                    {filteredTags.map(tag => (
                                        <Tag
                                            key={tag.id}
                                            color="blue"
                                            style={{
                                                cursor: 'pointer',
                                                border: tempSelectedTags.includes(tag.id) ? '2px solid #1890ff' : 'none',
                                            }}
                                            onClick={() => handleToggleTag(tag.id)}
                                        >
                                            {tag.name}
                                            {tempSelectedTags.includes(tag.id) && ' ✓'}
                                        </Tag>
                                    ))}
                                </Space>
                            )}
                        </div>
                    </div>

                    {/* 已选择标签候选区 */}
                    <div>
                        <div style={{
                            marginBottom: 8,
                            fontSize: 14,
                            fontWeight: 500,
                            color: 'rgba(0, 0, 0, 0.85)',
                        }}>
                            已选择标签 ({tempSelectedTags.length})
                        </div>
                        <div style={{
                            border: '1px dashed #d9d9d9',
                            borderRadius: '6px',
                            padding: '16px',
                            minHeight: '100px',
                            background: '#fff',
                        }}>
                            {tempSelectedTags.length === 0 ? (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '68px',
                                    color: '#999',
                                }}>
                                    暂未选择标签
                                </div>
                            ) : (
                                <Space wrap>
                                    {tempSelectedTags.map(tagId => {
                                        const tag = ALL_INTELLIGENCE_TAGS.find(t => t.id === tagId);
                                        if (!tag) return null;
                                        return (
                                            <Tag
                                                key={tag.id}
                                                color="blue"
                                                closable
                                                onClose={() => handleRemoveTag(tag.id)}
                                            >
                                                {tag.name}
                                            </Tag>
                                        );
                                    })}
                                </Space>
                            )}
                        </div>
                    </div>
                </div>
            </Modal>
        </Card>
    );
};

export default CloudIntelligenceConfig;