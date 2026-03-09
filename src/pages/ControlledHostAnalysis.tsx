import React, { useEffect, useState } from 'react';
import { Card, Form, Select, Button, Table, Space, Row, Col, Drawer, Modal, Input, message, Tag, Alert, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined, ExportOutlined, SaveOutlined, StarOutlined, StarFilled, ExclamationCircleOutlined } from '@ant-design/icons';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';

interface DataType {
    key: string;
    controlledHost: string;
    assetGroup: string;
    lastRequestTime: string;
    externalTarget: string;
    domainOrUrl: string;
    nextHopDns: string;
    destinationIp: string;
    externalCount: number;
    hitType: string;
    actionType: string;
}

interface FavoriteIpItem {
    key: string;
    ip: string;
    type: string;
}

interface ExternalDetailLog {
    key: string;
    externalTime: string;
    domainOrUrl: string;
    destinationIp: string;
    threatType: string;
}

const { Option } = Select;

const ControlledHostAnalysis: React.FC = () => {
    const [form] = Form.useForm();
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [savedConditions, setSavedConditions] = useState<{ label: string; value: string; conditions: any }[]>([]);
    const [conditionName, setConditionName] = useState('');
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [isIpDrawerVisible, setIsIpDrawerVisible] = useState(false);
    const [ipSearchValue, setIpSearchValue] = useState('');
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [currentRecord, setCurrentRecord] = useState<DataType | null>(null);
    const [sortField, setSortField] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<'ascend' | 'descend' | null>(null);
    const [favoriteIps, setFavoriteIps] = useState<FavoriteIpItem[]>([
        { key: '1', ip: '192.168.1.100', type: '受控主机' },
        { key: '2', ip: '10.0.0.123', type: '受控主机' },
        { key: '3', ip: '2001:db8:10:1::12', type: '受控主机' },
    ]);

    useEffect(() => {
        const saved = localStorage.getItem('controlledHostFavoriteIps');
        if (saved) {
            setFavoriteIps(JSON.parse(saved));
        }
    }, []);

    useEffect(() => {
        localStorage.setItem('controlledHostFavoriteIps', JSON.stringify(favoriteIps));
    }, [favoriteIps]);

    const mockData: DataType[] = [
        { key: '1', controlledHost: '10.20.5.12', assetGroup: '办公终端组', lastRequestTime: '2024-03-11 12:05', externalTarget: 'cdn-update.example.com', domainOrUrl: 'https://cdn-update.example.com/api/v1/sync', nextHopDns: 'dns1.isp.net', destinationIp: '203.0.113.12', externalCount: 37, hitType: '域名情报', actionType: '阻断' },
        { key: '2', controlledHost: '2001:db8:10:1::12', assetGroup: '研发终端组', lastRequestTime: '2024-03-11 12:10', externalTarget: 'login-secure.example.net', domainOrUrl: 'https://login-secure.example.net/auth', nextHopDns: 'resolver.isp.net', destinationIp: '198.51.100.4', externalCount: 18, hitType: 'URL情报', actionType: '监控' },
        { key: '3', controlledHost: '10.20.5.33', assetGroup: '服务器组', lastRequestTime: '2024-03-11 12:15', externalTarget: 'api-control.example.org', domainOrUrl: 'https://api-control.example.org/v2/beacon', nextHopDns: 'dns2.isp.net', destinationIp: '203.0.113.88', externalCount: 56, hitType: 'IP情报', actionType: '阻断' },
        { key: '4', controlledHost: '2001:db8:10:2::21', assetGroup: '办公终端组', lastRequestTime: '2024-03-11 12:20', externalTarget: 'static-assets.example.com', domainOrUrl: 'https://static-assets.example.com/pkg/update.zip', nextHopDns: 'dns1.isp.net', destinationIp: '198.51.100.26', externalCount: 22, hitType: 'URL情报', actionType: '监控' },
        { key: '5', controlledHost: '10.20.6.18', assetGroup: '核心业务组', lastRequestTime: '2024-03-11 12:25', externalTarget: 'pool-miner.example.com', domainOrUrl: 'stratum+tcp://pool-miner.example.com:3333', nextHopDns: 'resolver.isp.net', destinationIp: '203.0.113.67', externalCount: 41, hitType: '域名情报', actionType: '阻断' },
        { key: '6', controlledHost: '2001:db8:10:3::7d', assetGroup: '访客网络组', lastRequestTime: '2024-03-11 12:30', externalTarget: 'media.example-cdn.net', domainOrUrl: 'https://media.example-cdn.net/content/track.js', nextHopDns: 'dns3.isp.net', destinationIp: '198.51.100.91', externalCount: 9, hitType: 'IP情报', actionType: '监控' },
        { key: '7', controlledHost: '10.20.7.44', assetGroup: '研发终端组', lastRequestTime: '2024-03-11 12:35', externalTarget: 'reporting.example.com', domainOrUrl: 'https://reporting.example.com/collect', nextHopDns: 'dns2.isp.net', destinationIp: '203.0.113.144', externalCount: 28, hitType: 'URL情报', actionType: '监控' },
        { key: '8', controlledHost: '2001:db8:10:4::44', assetGroup: '服务器组', lastRequestTime: '2024-03-11 12:40', externalTarget: 'gateway.example.net', domainOrUrl: 'https://gateway.example.net/agent/heartbeat', nextHopDns: 'resolver.isp.net', destinationIp: '198.51.100.121', externalCount: 63, hitType: '域名情报', actionType: '阻断' },
        { key: '9', controlledHost: '10.20.8.91', assetGroup: '办公终端组', lastRequestTime: '2024-03-11 12:45', externalTarget: 'updates.example.org', domainOrUrl: 'https://updates.example.org/client/upgrade', nextHopDns: 'dns3.isp.net', destinationIp: '203.0.113.201', externalCount: 24, hitType: 'IP情报', actionType: '监控' },
        { key: '10', controlledHost: '2001:db8:10:5::3a', assetGroup: '访客网络组', lastRequestTime: '2024-03-11 12:50', externalTarget: 'ads.example.com', domainOrUrl: 'https://ads.example.com/sdk/init', nextHopDns: 'dns1.isp.net', destinationIp: '198.51.100.55', externalCount: 11, hitType: 'URL情报', actionType: '监控' },
        { key: '11', controlledHost: '10.20.9.105', assetGroup: '核心业务组', lastRequestTime: '2024-03-11 12:55', externalTarget: 'telemetry.example.net', domainOrUrl: 'https://telemetry.example.net/v1/report', nextHopDns: 'dns2.isp.net', destinationIp: '203.0.113.9', externalCount: 46, hitType: '域名情报', actionType: '阻断' },
        { key: '12', controlledHost: '2001:db8:10:6::9f', assetGroup: '研发终端组', lastRequestTime: '2024-03-11 13:00', externalTarget: 'secure-login.example.com', domainOrUrl: 'https://secure-login.example.com/account/signin', nextHopDns: 'resolver.isp.net', destinationIp: '198.51.100.200', externalCount: 20, hitType: 'IP情报', actionType: '监控' },
    ];

    const columns: ColumnsType<DataType> = [
        {
            title: '最近外联时间',
            dataIndex: 'lastRequestTime',
            key: 'lastRequestTime',
            width: 130,
        },
        {
            title: '受控主机',
            dataIndex: 'controlledHost',
            key: 'controlledHost',
            width: 200,
            render: (text: string) => (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Button
                        type="link"
                        style={{ padding: 0, minWidth: 32, marginRight: 8 }}
                        icon={favoriteIps.some(item => item.ip === text) ? <StarFilled style={{ color: '#faad14' }} /> : <StarOutlined />}
                        onClick={(e) => {
                            e.stopPropagation();
                            handleToggleFavoriteIp(text);
                        }}
                    />
                    <span>{text}</span>
                </div>
            ),
        },
        {
            title: '防护资产组',
            dataIndex: 'assetGroup',
            key: 'assetGroup',
            width: 120,
            render: (text: string) => <Tag color="blue" bordered={false}>{text}</Tag>,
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
            width: 320,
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
        },
        {
            title: '目的IP',
            dataIndex: 'destinationIp',
            key: 'destinationIp',
        },
        {
            title: '外联次数',
            dataIndex: 'externalCount',
            key: 'externalCount',
        },
        {
            title: '命中类型',
            dataIndex: 'hitType',
            key: 'hitType',
        },
        {
            title: '处理动作',
            dataIndex: 'actionType',
            key: 'actionType',
        },
        {
            title: '操作',
            key: 'operation',
            fixed: 'right',
            width: 80,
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

    const getDetailLogs = (record: DataType): ExternalDetailLog[] => {
        const threatTypes = ['恶意域名', 'C2通信', '钓鱼站点', '挖矿活动', '黑名单命中'];
        return Array.from({ length: 10 }, (_, index) => {
            const minute = String(55 - index * 3).padStart(2, '0');
            return {
                key: `${record.key}-${index + 1}`,
                externalTime: `2024-03-11 13:${minute}`,
                domainOrUrl: `https://target-${record.key}-${index + 1}.example.com/api/v1/sync`,
                destinationIp: index % 2 === 0 ? `203.0.113.${20 + index}` : `2001:db8:20:1::${(20 + index).toString(16)}`,
                threatType: threatTypes[index % threatTypes.length],
            };
        });
    };

    const detailColumns: ColumnsType<ExternalDetailLog> = [
        {
            title: '外联时间',
            dataIndex: 'externalTime',
            key: 'externalTime',
            sorter: (a, b) => a.externalTime.localeCompare(b.externalTime),
        },
        {
            title: '域名/URL',
            dataIndex: 'domainOrUrl',
            key: 'domainOrUrl',
        },
        {
            title: '目的IP',
            dataIndex: 'destinationIp',
            key: 'destinationIp',
        },
        {
            title: '威胁类型',
            dataIndex: 'threatType',
            key: 'threatType',
            render: (text: string) => <Tag color="geekblue" bordered={false}>{text}</Tag>,
        },
    ];

    const onFinish = (values: any) => {
        console.log('Search form values:', values);
    };

    const handleReset = () => {
        form.resetFields();
    };

    const rowSelection = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys);
        },
        columnWidth: 50,
    };

    const getCurrentPageData = () => {
        let data = [...mockData];
        if (sortField && sortOrder) {
            data.sort((a, b) => {
                if (sortField === 'lastRequestTime') {
                    return sortOrder === 'ascend'
                        ? a.lastRequestTime.localeCompare(b.lastRequestTime)
                        : b.lastRequestTime.localeCompare(a.lastRequestTime);
                }
                return 0;
            });
        }

        const startIndex = (currentPage - 1) * pageSize;
        return data.slice(startIndex, startIndex + pageSize);
    };

    const handlePageChange = (page: number, size?: number) => {
        setCurrentPage(page);
        size && setPageSize(size);
        setSelectedRowKeys([]);
    };

    const handleSizeChange = (_: number, size: number) => {
        setPageSize(size);
        setCurrentPage(1);
        setSelectedRowKeys([]);
    };

    const handleQuickSearch = (value: string) => {
        const selectedCondition = savedConditions.find(item => item.value === value);
        if (selectedCondition) {
            form.setFieldsValue(selectedCondition.conditions);
        }
    };

    const handleSaveCondition = () => {
        const currentConditions = form.getFieldsValue();
        const hasConditions = Object.values(currentConditions).some(value => value !== undefined && value !== '');
        if (!hasConditions) {
            message.warning('请至少设置一个搜索条件');
            return;
        }
        setIsModalVisible(true);
    };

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
        setSavedConditions(prev => [...prev, newCondition]);
        setIsModalVisible(false);
        setConditionName('');
        message.success('搜索条件保存成功');
    };

    const handleDeleteFavoriteIp = (key: string) => {
        setFavoriteIps(prev => prev.filter(item => item.key !== key));
        message.success('已删除收藏IP');
    };

    const handleToggleFavoriteIp = (ip: string) => {
        const exists = favoriteIps.some(item => item.ip === ip);
        if (exists) {
            setFavoriteIps(prev => prev.filter(item => item.ip !== ip));
            message.info('已取消收藏');
        } else {
            setFavoriteIps(prev => [...prev, { key: ip, ip, type: '受控主机IP' }]);
            message.success('IP已添加到收藏夹');
        }
    };

    const filteredFavoriteIps = favoriteIps.filter(item =>
        !ipSearchValue || item.ip.toLowerCase().includes(ipSearchValue.toLowerCase())
    );

    return (
        <Card>
            <Form
                form={form}
                name="controlled_host_analysis_search"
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
                        <Form.Item name="controlledHost" style={{ marginBottom: 0 }}>
                            <LabelInput
                                label="受控主机"
                                placeholder="请输入"
                                allowClear
                            />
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
                            >
                                <Option value="域名情报">域名情报</Option>
                                <Option value="URL情报">URL情报</Option>
                                <Option value="IP情报">IP情报</Option>
                            </LabelSelect>
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="actionType" style={{ marginBottom: 0 }}>
                            <LabelSelect
                                label="处理动作"
                                placeholder="请选择"
                                allowClear
                            >
                                <Option value="阻断">阻断</Option>
                                <Option value="监控">监控</Option>
                            </LabelSelect>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item style={{ marginBottom: 0 }}>
                            <Space style={{ width: '100%', justifyContent: 'flex-start' }}>
                                <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                    搜索
                                </Button>
                                <Button icon={<ReloadOutlined />} onClick={handleReset}>
                                    重置
                                </Button>
                                <Button onClick={handleSaveCondition} icon={<SaveOutlined />}>
                                    保存条件
                                </Button>
                                <Button icon={<StarOutlined />} onClick={() => setIsIpDrawerVisible(true)}>
                                    IP收藏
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
                </Space>
                <Alert
                    message="基于外联检测日志，对受控主机每日记录进行分析。"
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
                                {' '}项，总计:{' '}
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
                className="controlled-host-analysis-table"
                scroll={{ x: 'max-content' }}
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
                        if (sorter.length && sorter[0].order) {
                            setSortField((sorter[0].field || sorter[0].columnKey) as string);
                            setSortOrder(sorter[0].order as 'ascend' | 'descend');
                        } else {
                            setSortField(null);
                            setSortOrder(null);
                        }
                    } else if (sorter.order) {
                        setSortField((sorter.field || sorter.columnKey) as string);
                        setSortOrder(sorter.order as 'ascend' | 'descend');
                    } else {
                        setSortField(null);
                        setSortOrder(null);
                    }
                }}
            />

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
                            外联详情（最近10条）
                        </div>
                        <Table
                            rowKey="key"
                            columns={detailColumns}
                            dataSource={getDetailLogs(currentRecord)}
                            pagination={false}
                        />
                    </div>
                )}
            </Drawer>

            <Drawer
                title="IP收藏"
                placement="right"
                width={600}
                onClose={() => {
                    setIsIpDrawerVisible(false);
                    setIpSearchValue('');
                }}
                open={isIpDrawerVisible}
            >
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col flex="auto">
                        <Input
                            placeholder="请输入IP地址"
                            value={ipSearchValue}
                            onChange={e => setIpSearchValue(e.target.value)}
                            allowClear
                        />
                    </Col>
                    <Col>
                        <Button type="primary">搜索</Button>
                    </Col>
                </Row>
                <Table
                    rowKey="key"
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
                            render: (text: string) => <Tag color="blue" bordered={false}>{text}</Tag>,
                        },
                        {
                            title: '操作',
                            key: 'action',
                            render: (_, record: FavoriteIpItem) => (
                                <Button type="link" danger onClick={() => handleDeleteFavoriteIp(record.key)}>
                                    删除
                                </Button>
                            ),
                        },
                    ]}
                    dataSource={filteredFavoriteIps}
                    pagination={false}
                />
            </Drawer>

            <Modal
                title="保存搜索条件"
                open={isModalVisible}
                onOk={handleModalOk}
                onCancel={() => {
                    setIsModalVisible(false);
                    setConditionName('');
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
                            value={conditionName}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConditionName(e.target.value)}
                        />
                    </Form.Item>
                </Form>
            </Modal>
        </Card>
    );
};

export default ControlledHostAnalysis;
