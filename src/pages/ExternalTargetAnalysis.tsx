import React, { useEffect, useState } from 'react';
import { Card, Form, Select, Button, Table, Space, Row, Col, Modal, Input, message, Drawer, Tag, Alert, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined, ExportOutlined, DeleteOutlined, SaveOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';

interface DataType {
    key: string;
    externalTarget: string;
    domainOrUrl: string;
    nextHopDns: string;
    destinationIp: string;
    lastRequestTime: string;
    hitType: string;
    threatLevel: string;
    requestCount: number;
}

interface DetailDataType {
    key: string;
    lastRequestTime: string;
    controlledHost: string;
    assetGroup: string;
    requestCount: number;
}

const { Option } = Select;

const HIT_TYPE_OPTIONS = ['IP情报', '域名情报', 'URL情报'];
const THREAT_LEVEL_COLOR: Record<string, string> = {
    高危: 'red',
    中危: 'orange',
    低危: 'green',
};

const ASSET_GROUPS = ['办公终端组', '研发终端组', '服务器组', '核心业务组', '访客网络组'];

const ExternalTargetAnalysis: React.FC = () => {
    const [form] = Form.useForm();
    const location = useLocation();
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [conditionName, setConditionName] = useState('');
    const [savedConditions, setSavedConditions] = useState<{ label: string; value: string; conditions: any }[]>([]);
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [currentRecord, setCurrentRecord] = useState<DataType | null>(null);
    const [sortField, setSortField] = useState<string | null>(null);

    // 模拟数据
    const mockData: DataType[] = [
        {
            key: '1',
            externalTarget: 'cdn-update.example.com',
            domainOrUrl: 'https://cdn-update.example.com/api/v1/sync',
            nextHopDns: 'dns1.isp.net',
            destinationIp: '203.0.113.12',
            lastRequestTime: '2024-03-11 12:05',
            hitType: '域名情报',
            threatLevel: '高危',
            requestCount: 78,
        },
        {
            key: '2',
            externalTarget: 'login-secure.example.net',
            domainOrUrl: 'https://login-secure.example.net/auth',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.4',
            lastRequestTime: '2024-03-11 12:03',
            hitType: 'URL情报',
            threatLevel: '高危',
            requestCount: 42,
        },
        {
            key: '3',
            externalTarget: 'api-control.example.org',
            domainOrUrl: 'https://api-control.example.org/v2/beacon',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.88',
            lastRequestTime: '2024-03-11 12:08',
            hitType: '域名情报',
            threatLevel: '高危',
            requestCount: 23,
        },
        {
            key: '4',
            externalTarget: 'static-assets.example.com',
            domainOrUrl: 'https://static-assets.example.com/pkg/update.zip',
            nextHopDns: 'dns1.isp.net',
            destinationIp: '198.51.100.26',
            lastRequestTime: '2024-03-11 12:15',
            hitType: 'IP情报',
            threatLevel: '中危',
            requestCount: 56,
        },
        {
            key: '5',
            externalTarget: 'pool-miner.example.com',
            domainOrUrl: 'stratum+tcp://pool-miner.example.com:3333',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '203.0.113.67',
            lastRequestTime: '2024-03-11 12:20',
            hitType: '域名情报',
            threatLevel: '高危',
            requestCount: 17,
        },
        {
            key: '6',
            externalTarget: 'media.example-cdn.net',
            domainOrUrl: 'https://media.example-cdn.net/content/track.js',
            nextHopDns: 'dns3.isp.net',
            destinationIp: '198.51.100.91',
            lastRequestTime: '2024-03-11 12:25',
            hitType: 'URL情报',
            threatLevel: '低危',
            requestCount: 95,
        },
        {
            key: '7',
            externalTarget: 'reporting.example.com',
            domainOrUrl: 'https://reporting.example.com/collect',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.144',
            lastRequestTime: '2024-03-11 12:30',
            hitType: 'IP情报',
            threatLevel: '中危',
            requestCount: 38,
        },
        {
            key: '8',
            externalTarget: 'gateway.example.net',
            domainOrUrl: 'https://gateway.example.net/agent/heartbeat',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.121',
            lastRequestTime: '2024-03-11 12:35',
            hitType: '域名情报',
            threatLevel: '高危',
            requestCount: 47,
        },
        {
            key: '9',
            externalTarget: 'updates.example.org',
            domainOrUrl: 'https://updates.example.org/client/upgrade',
            nextHopDns: 'dns3.isp.net',
            destinationIp: '203.0.113.201',
            lastRequestTime: '2024-03-11 12:40',
            hitType: 'URL情报',
            threatLevel: '中危',
            requestCount: 21,
        },
        {
            key: '10',
            externalTarget: 'ads.example.com',
            domainOrUrl: 'https://ads.example.com/sdk/init',
            nextHopDns: 'dns1.isp.net',
            destinationIp: '198.51.100.55',
            lastRequestTime: '2024-03-11 12:45',
            hitType: 'IP情报',
            threatLevel: '低危',
            requestCount: 86,
        },
        {
            key: '11',
            externalTarget: 'telemetry.example.net',
            domainOrUrl: 'https://telemetry.example.net/v1/report',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.9',
            lastRequestTime: '2024-03-11 12:50',
            hitType: 'URL情报',
            threatLevel: '中危',
            requestCount: 32,
        },
        {
            key: '12',
            externalTarget: 'secure-login.example.com',
            domainOrUrl: 'https://secure-login.example.com/account/signin',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.200',
            lastRequestTime: '2024-03-11 12:55',
            hitType: '域名情报',
            threatLevel: '高危',
            requestCount: 53,
        },
    ];

    const columns: ColumnsType<DataType> = [
        {
            title: '最近外联时间',
            dataIndex: 'lastRequestTime',
            key: 'lastRequestTime',
            width: 180,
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
            width: 340,
            render: (text: string) => <span style={{ whiteSpace: 'nowrap' }}>{text}</span>,
        },
        {
            title: '域名/URL',
            dataIndex: 'domainOrUrl',
            key: 'domainOrUrl',
            width: 420,
            render: (text: string) => <span style={{ whiteSpace: 'nowrap' }}>{text}</span>,
        },
        {
            title: '下一跳DNS',
            dataIndex: 'nextHopDns',
            key: 'nextHopDns',
            width: 180,
        },
        {
            title: '目的IP',
            dataIndex: 'destinationIp',
            key: 'destinationIp',
            width: 160,
        },
        {
            title: '命中类型',
            dataIndex: 'hitType',
            key: 'hitType',
            width: 140,
        },
        {
            title: '威胁等级',
            dataIndex: 'threatLevel',
            key: 'threatLevel',
            width: 110,
            render: (text: string) => <Tag bordered={false} color={THREAT_LEVEL_COLOR[text] || 'default'}>{text}</Tag>,
        },
        {
            title: '外联次数',
            dataIndex: 'requestCount',
            key: 'requestCount',
            width: 110,
            sorter: (a, b) => a.requestCount - b.requestCount,
        },
        {
            title: '操作',
            key: 'operation',
            width: 80,
            fixed: 'right',
            render: (_, record) => (
                <Button
                    type="link"
                    size="small"
                    onClick={() => {
                        setCurrentRecord(record);
                        setDrawerVisible(true);
                    }}
                >
                    详情
                </Button>
            ),
        },
    ];

    const getDetailData = (record: DataType): DetailDataType[] => {
        return Array.from({ length: 18 }, (_, index) => {
            const minute = String((index * 3) % 60).padStart(2, '0');
            const ipSuffix = (index % 200) + 10;
            const controlledHost = index % 2 === 0
                ? `10.10.${record.key}.${ipSuffix}`
                : `2001:db8:${record.key}:1::${ipSuffix.toString(16)}`;
            return {
                key: `${record.key}-${index + 1}`,
                lastRequestTime: `2024-03-11 13:${minute}`,
                controlledHost,
                assetGroup: ASSET_GROUPS[index % ASSET_GROUPS.length],
                requestCount: 8 + index * 2,
            };
        });
    };

    const detailColumns: ColumnsType<DetailDataType> = [
        {
            title: '最近外联时间',
            dataIndex: 'lastRequestTime',
            key: 'lastRequestTime',
            sorter: (a, b) => a.lastRequestTime.localeCompare(b.lastRequestTime),
        },
        {
            title: '受控主机',
            dataIndex: 'controlledHost',
            key: 'controlledHost',
        },
        {
            title: '防护资产组',
            dataIndex: 'assetGroup',
            key: 'assetGroup',
            render: (text: string) => <Tag color="blue" bordered={false}>{text}</Tag>,
        },
        {
            title: '外联次数',
            dataIndex: 'requestCount',
            key: 'requestCount',
            sorter: (a, b) => a.requestCount - b.requestCount,
        },
    ];

    const onFinish = (values: any) => {
        console.log('Search form values:', values);
    };

    const handleReset = () => {
        form.resetFields();
        const params = new URLSearchParams(location.search);
        const target = params.get('target');
        if (target) {
            form.setFieldsValue({ externalTarget: target });
        }
    };

    // 添加选择框配置
    const rowSelection = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys);
        },
        columnWidth: 50,
    };

    // 计算当前页的数据
    const getCurrentPageData = () => {
        let data = [...mockData];
        if (sortField) {
            data.sort((a, b) => {
                if (sortField === 'requestCount') {
                    return a.requestCount - b.requestCount;
                }
                if (sortField === 'lastRequestTime') {
                    return a.lastRequestTime.localeCompare(b.lastRequestTime);
                }
                return 0;
            });
        }

        const startIndex = (currentPage - 1) * pageSize;
        return data.slice(startIndex, startIndex + pageSize);
    };

    // 处理页码改变
    const handlePageChange = (page: number, size?: number) => {
        setCurrentPage(page);
        size && setPageSize(size);
        setSelectedRowKeys([]);
    };

    // 处理每页条数改变
    const handleSizeChange = (_: number, size: number) => {
        setPageSize(size);
        setCurrentPage(1);
        setSelectedRowKeys([]);
    };

    // 处理保存条件按钮点击
    const handleSaveCondition = () => {
        const currentConditions = form.getFieldsValue();
        const hasConditions = Object.values(currentConditions).some(value => value !== undefined && value !== '');
        if (!hasConditions) {
            message.warning('请至少设置一个搜索条件');
            return;
        }
        setIsModalVisible(true);
    };

    // 处理模态框确认
    const handleModalOk = () => {
        if (!conditionName.trim()) {
            message.warning('请输入条件名称');
            return;
        }

        const currentConditions = form.getFieldsValue();
        const newCondition = {
            label: conditionName,
            value: conditionName,
            conditions: currentConditions,
        };

        setSavedConditions([...savedConditions, newCondition]);
        setIsModalVisible(false);
        setConditionName('');
        message.success('搜索条件保存成功');
    };

    // 处理快捷搜索选择
    const handleQuickSearch = (value: string) => {
        const selectedCondition = savedConditions.find(item => item.value === value);
        if (selectedCondition) {
            form.setFieldsValue(selectedCondition.conditions);
        }
    };

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const target = params.get('target');
        if (target) {
            form.setFieldsValue({ externalTarget: target });
        }
    }, [location.search, form]);

    const detailData = currentRecord ? getDetailData(currentRecord) : [];

    return (
        <Card>
            <Form
                form={form}
                name="external_target_analysis_search"
                onFinish={onFinish}
                style={{ marginBottom: 24 }}
            >
                <Row gutter={[16, 16]}>
                    <Col span={6}>
                        <Form.Item name="quickSearch" style={{ marginBottom: 0 }}>
                            <LabelSelect
                                label="快捷搜索"
                                placeholder="请选择"
                                onChange={handleQuickSearch}
                                allowClear
                            >
                                {savedConditions.map(item => (
                                    <Option key={item.value} value={item.value}>
                                        {item.label}
                                    </Option>
                                ))}
                            </LabelSelect>
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="domainOrUrl" style={{ marginBottom: 0 }}>
                            <LabelInput
                                label="域名/URL"
                                placeholder="请输入"
                                allowClear
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="destinationIp" style={{ marginBottom: 0 }}>
                            <LabelInput
                                label="目的IP"
                                placeholder="请输入"
                                allowClear
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                            <LabelSelect
                                label="命中类型"
                                placeholder="请选择"
                                allowClear
                                options={HIT_TYPE_OPTIONS.map(item => ({ label: item, value: item }))}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={24}>
                        <Form.Item style={{ marginBottom: 0 }}>
                            <Space>
                                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                    搜索
                                </Button>
                                <Button icon={<ReloadOutlined />} onClick={handleReset}>
                                    重置
                                </Button>
                                <Button icon={<SaveOutlined />} onClick={handleSaveCondition}>
                                    保存条件
                                </Button>
                            </Space>
                        </Form.Item>
                    </Col>
                </Row>
            </Form>

            <div style={{ marginBottom: 16 }}>
                <Space>
                    <Button icon={<ExportOutlined />}>
                        导出
                    </Button>
                    <Button icon={<DeleteOutlined />} onClick={() => setSelectedRowKeys([])}>
                        清空
                    </Button>
                </Space>
                <Alert
                    message="基于外联检测日志，对外联目标每日记录进行分析。"
                    type="info"
                    showIcon
                    closable
                    style={{ marginTop: 12 }}
                />
                {selectedRowKeys.length > 0 && (
                    <Alert
                        message={
                            <span>
                                已选择{' '}
                                <span style={{ color: '#1677ff', fontWeight: 700 }}>{selectedRowKeys.length}</span>
                                {' '}项，总计：{' '}
                                <span style={{ color: '#1677ff', fontWeight: 700 }}>{mockData.length}</span>
                                {' '}项，单次导出最大限制为 50 万条
                            </span>
                        }
                        type="info"
                        showIcon
                        style={{ marginTop: 12 }}
                    />
                )}
            </div>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={getCurrentPageData()}
                scroll={{ x: 1800 }}
                pagination={{
                    total: mockData.length,
                    current: currentPage,
                    pageSize: pageSize,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条记录`,
                    onChange: handlePageChange,
                    onShowSizeChange: handleSizeChange,
                    pageSizeOptions: ['10', '20', '50', '100'],
                }}
                onChange={(_, __, sorter) => {
                    if (Array.isArray(sorter)) {
                        setSortField(sorter.length ? (sorter[0].field as string) : null);
                    } else if (sorter.field) {
                        setSortField(sorter.field as string);
                    } else {
                        setSortField(null);
                    }
                }}
            />

            <Modal
                title="保存搜索条件"
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={() => {
                    setIsModalVisible(false);
                    setConditionName('');
                }}
            >
                <Form layout="vertical">
                    <Form.Item
                        label="条件名称"
                        required
                        rules={[{ required: true, message: '请输入条件名称' }]}
                    >
                        <Input
                            placeholder="请输入条件名称"
                            value={conditionName}
                            onChange={e => setConditionName(e.target.value)}
                        />
                    </Form.Item>
                </Form>
            </Modal>

            <Drawer
                title="日志详情"
                placement="right"
                width="clamp(1000px, 50%, 100%)"
                onClose={() => {
                    setDrawerVisible(false);
                    setCurrentRecord(null);
                }}
                open={drawerVisible}
            >
                {currentRecord && (
                    <div>
                        <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 16 }}>
                            {currentRecord.externalTarget} 外联详情
                        </div>
                        <Table
                            rowKey="key"
                            columns={detailColumns}
                            dataSource={detailData}
                            pagination={{
                                total: detailData.length,
                                pageSize: 10,
                                showSizeChanger: true,
                                showQuickJumper: true,
                                showTotal: (total) => `共 ${total} 条记录`,
                                pageSizeOptions: ['10', '20', '50', '100'],
                            }}
                        />
                    </div>
                )}
            </Drawer>
        </Card>
    );
};

export default ExternalTargetAnalysis;
