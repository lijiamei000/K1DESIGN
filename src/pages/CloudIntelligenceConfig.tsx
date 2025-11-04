import React, { useState } from 'react';
import {
    Card,
    Form,
    Button,
    Switch,
    Select,
    Checkbox,
    Cascader,
    InputNumber,
    Slider,
    Space,
    Divider,
    message,
    Tag
} from 'antd';
import { SyncOutlined, CheckCircleOutlined } from '@ant-design/icons';

// Mock data based on PRD
const threatTypeOptions = [
    {
        value: 'malware',
        label: '恶意软件',
        children: [
            { value: 'trojan', label: '木马' },
            { value: 'spyware', label: '间谍软件' },
            { value: 'adware', label: '广告软件' },
        ],
    },
    { value: 'phishing', label: '钓鱼网站' },
    { value: 'ransomware', label: '勒索软件' },
    { value: 'spam', label: '垃圾邮件' },
    { value: 'scanning', label: '网络扫描' },
    { value: 'rogue_promotion', label: '流氓推广' },
];

const vendorOptions = [
    { label: '厂商A', value: 'vendorA' },
    { label: '厂商B', value: 'vendorB' },
    { label: '厂商C', value: 'vendorC' },
    { label: '厂商D', value: 'vendorD' },
];

const industryOptions = [
    { label: '通用', value: 'general' },
    { label: '金融', value: 'finance' },
    { label: '医疗', value: 'healthcare' },
    { label: '政府', value: 'government' },
    { label: '教育', value: 'education' },
    { label: '能源', value: 'energy' },
    { label: '科技', value: 'technology' },
];

const geoOptions = [
    {
        value: 'asia',
        label: '亚洲',
        children: [
            { value: 'china', label: '中国' },
            { value: 'japan', label: '日本' },
        ],
    },
    {
        value: 'europe',
        label: '欧洲',
        children: [
            { value: 'germany', label: '德国' },
            { value: 'uk', label: '英国' },
        ],
    },
];

const CloudIntelligenceConfig: React.FC = () => {
    const [form] = Form.useForm();
    const [syncing, setSyncing] = useState(false);
    const [lastSyncTime, setLastSyncTime] = useState('2025-11-04 10:00:00');
    const [syncStatus, setSyncStatus] = useState<'connected' | 'syncing' | 'failed'>('connected');
    const autoSyncEnabled = Form.useWatch('autoSync', form);

    const handleSave = (values: any) => {
        console.log('Saving config:', values);
        message.success('配置已保存');
    };

    const handleSyncNow = () => {
        setSyncing(true);
        setSyncStatus('syncing');
        setTimeout(() => {
            setSyncing(false);
            setSyncStatus('connected');
            setLastSyncTime(new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-'));
            message.success('同步成功');
        }, 2000);
    };

    return (
        <Form
            form={form}
            layout="vertical"
            onFinish={handleSave}
            initialValues={{
                autoSync: true,
                syncInterval: 3600, // 1 hour
                intelTypes: ['ip', 'domain'],
                threatTypes: [['malware', 'trojan'], ['phishing']],
                minVendors: 3,
                confidence: 80,
                recency: '7d',
            }}
        >
            <Card title="云端情报下发配置" style={{ maxWidth: 1000, margin: '0 auto' }}>
                <Card type="inner" title="同步设置">
                    <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                        <Form.Item name="autoSync" label="自动同步" valuePropName="checked" style={{ marginBottom: 0 }}>
                            <Switch />
                        </Form.Item>
                        <Form.Item label="同步频率" name="syncInterval" style={{ marginBottom: 0 }}>
                            <Select style={{ width: 200 }} disabled={!autoSyncEnabled}>
                                <Select.Option value={1800}>每30分钟</Select.Option>
                                <Select.Option value={3600}>每1小时</Select.Option>
                                <Select.Option value={21600}>每6小时</Select.Option>
                                <Select.Option value={43200}>每12小时</Select.Option>
                                <Select.Option value={86400}>每天</Select.Option>
                            </Select>
                        </Form.Item>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>最近同步时间:</span>
                            <span>{lastSyncTime}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>同步状态:</span>
                            {syncStatus === 'connected' && <Tag color="success" icon={<CheckCircleOutlined />}>已连接</Tag>}
                            {syncStatus === 'syncing' && <Tag color="processing" icon={<SyncOutlined spin />}>同步中...</Tag>}
                            {syncStatus === 'failed' && <Tag color="error">同步失败</Tag>}
                        </div>
                    </Space>
                </Card>

                <Card type="inner" title="情报订阅条件" style={{ marginTop: 16 }}>
                    <Form.Item label="情报类型" name="intelTypes">
                        <Checkbox.Group options={[
                            { label: 'IP地址', value: 'ip' },
                            { label: '域名', value: 'domain' },
                            { label: 'URL', value: 'url' },
                            { label: '文件哈希', value: 'hash' },
                        ]} />
                    </Form.Item>
                    <Form.Item label="威胁类型 (支持二级标签)" name="threatTypes">
                        <Cascader options={threatTypeOptions} multiple placeholder="请选择威胁类型" />
                    </Form.Item>
                    <Form.Item label="最少判黑厂商数" name="minVendors">
                        <InputNumber min={1} max={10} />
                    </Form.Item>
                    <Form.Item label="情报厂商偏好" name="vendorPreference">
                        <Select mode="multiple" options={vendorOptions} placeholder="可选择一个或多个偏好的情报厂商" />
                    </Form.Item>
                    <Form.Item label="行业领域" name="industries">
                        <Select mode="multiple" options={industryOptions} placeholder="请选择行业领域" />
                    </Form.Item>
                    <Form.Item label="地域来源" name="geoOrigins">
                        <Cascader options={geoOptions} multiple placeholder="请选择地域来源" />
                    </Form.Item>
                    <Form.Item label="置信度 (0-100)" name="confidence">
                        <Slider min={0} max={100} />
                    </Form.Item>
                    <Form.Item label="情报时效性" name="recency">
                        <Select style={{ width: 200 }}>
                            <Select.Option value="24h">最近24小时</Select.Option>
                            <Select.Option value="7d">最近7天</Select.Option>
                            <Select.Option value="30d">最近30天</Select.Option>
                            <Select.Option value="all">全部</Select.Option>
                        </Select>
                    </Form.Item>
                </Card>

                <Divider />

                <Space>
                    <Button type="primary" htmlType="submit">
                        保存设置
                    </Button>
                    <Button onClick={handleSyncNow} loading={syncing} icon={<SyncOutlined />}>
                        立即同步
                    </Button>
                </Space>
            </Card>
        </Form>
    );
};

export default CloudIntelligenceConfig;