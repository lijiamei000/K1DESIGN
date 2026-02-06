import React, { useEffect, useState } from 'react';
import { Card, Form, Select, Button, Table, Space, Row, Col, Modal, Input, message, Drawer, Descriptions, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined, ExportOutlined, DeleteOutlined, SaveOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import LabelSelect from '@/components/LabelSelect';
import LabelInput from '@/components/LabelInput';

interface DataType {
    key: string;
    externalTarget: string;
    nextHopDns: string;
    destinationIp: string;
    lastRequestTime: string;
    hitType: string;
    threatLevel: string;
    requestCount: number;
}

const { Option } = Select;

const HIT_TYPE_OPTIONS = ['黑名单命中', '恶意域名', '钓鱼站点', 'C2通信', '挖矿活动'];
const THREAT_LEVEL_COLOR: Record<string, string> = {
    高: 'red',
    中: 'orange',
    低: 'green',
};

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
            nextHopDns: 'dns1.isp.net',
            destinationIp: '203.0.113.12',
            lastRequestTime: '2024-03-11 12:05',
            hitType: '恶意域名',
            threatLevel: '高',
            requestCount: 78,
        },
        {
            key: '2',
            externalTarget: 'login-secure.example.net',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.4',
            lastRequestTime: '2024-03-11 12:03',
            hitType: '钓鱼站点',
            threatLevel: '高',
            requestCount: 42,
        },
        {
            key: '3',
            externalTarget: 'api-control.example.org',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.88',
            lastRequestTime: '2024-03-11 12:08',
            hitType: 'C2通信',
            threatLevel: '高',
            requestCount: 23,
        },
        {
            key: '4',
            externalTarget: 'static-assets.example.com',
            nextHopDns: 'dns1.isp.net',
            destinationIp: '198.51.100.26',
            lastRequestTime: '2024-03-11 12:15',
            hitType: '黑名单命中',
            threatLevel: '中',
            requestCount: 56,
        },
        {
            key: '5',
            externalTarget: 'pool-miner.example.com',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '203.0.113.67',
            lastRequestTime: '2024-03-11 12:20',
            hitType: '挖矿活动',
            threatLevel: '高',
            requestCount: 17,
        },
        {
            key: '6',
            externalTarget: 'media.example-cdn.net',
            nextHopDns: 'dns3.isp.net',
            destinationIp: '198.51.100.91',
            lastRequestTime: '2024-03-11 12:25',
            hitType: '黑名单命中',
            threatLevel: '低',
            requestCount: 95,
        },
        {
            key: '7',
            externalTarget: 'reporting.example.com',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.144',
            lastRequestTime: '2024-03-11 12:30',
            hitType: '恶意域名',
            threatLevel: '中',
            requestCount: 38,
        },
        {
            key: '8',
            externalTarget: 'gateway.example.net',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.121',
            lastRequestTime: '2024-03-11 12:35',
            hitType: 'C2通信',
            threatLevel: '高',
            requestCount: 47,
        },
        {
            key: '9',
            externalTarget: 'updates.example.org',
            nextHopDns: 'dns3.isp.net',
            destinationIp: '203.0.113.201',
            lastRequestTime: '2024-03-11 12:40',
            hitType: '钓鱼站点',
            threatLevel: '中',
            requestCount: 21,
        },
        {
            key: '10',
            externalTarget: 'ads.example.com',
            nextHopDns: 'dns1.isp.net',
            destinationIp: '198.51.100.55',
            lastRequestTime: '2024-03-11 12:45',
            hitType: '黑名单命中',
            threatLevel: '低',
            requestCount: 86,
        },
        {
            key: '11',
            externalTarget: 'telemetry.example.net',
            nextHopDns: 'dns2.isp.net',
            destinationIp: '203.0.113.9',
            lastRequestTime: '2024-03-11 12:50',
            hitType: '恶意域名',
            threatLevel: '中',
            requestCount: 32,
        },
        {
            key: '12',
            externalTarget: 'secure-login.example.com',
            nextHopDns: 'resolver.isp.net',
            destinationIp: '198.51.100.200',
            lastRequestTime: '2024-03-11 12:55',
            hitType: '钓鱼站点',
            threatLevel: '高',
            requestCount: 53,
        },
    ];

    const columns: ColumnsType<DataType> = [
        {
            title: '外联目标',
            dataIndex: 'externalTarget',
            key: 'externalTarget',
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
            title: '最近请求时间',
            dataIndex: 'lastRequestTime',
            key: 'lastRequestTime',
        },
        {
            title: '命中类型',
            dataIndex: 'hitType',
            key: 'hitType',
        },
        {
            title: '威胁等级',
            dataIndex: 'threatLevel',
            key: 'threatLevel',
            render: (text: string) => <Tag color={THREAT_LEVEL_COLOR[text] || 'default'}>{text}</Tag>,
        },
        {
            title: '请求次数',
            dataIndex: 'requestCount',
            key: 'requestCount',
            sorter: (a, b) => a.requestCount - b.requestCount,
        },
        {
            title: '操作',
            key: 'operation',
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
                        <Form.Item name="hitType" style={{ marginBottom: 0 }}>
                            <LabelSelect
                                label="命中类型"
                                placeholder="请选择"
                                allowClear
                                options={HIT_TYPE_OPTIONS.map(item => ({ label: item, value: item }))}
                            />
                        </Form.Item>
                    </Col>
                    <Col span={6}>
                        <Form.Item name="externalTarget" style={{ marginBottom: 0 }}>
                            <LabelInput
                                label="外联目标"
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

            {selectedRowKeys.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                    <Space>
                        <Button icon={<ExportOutlined />}>
                            导出{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
                        </Button>
                        <Button icon={<DeleteOutlined />}>
                            清空{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
                        </Button>
                    </Space>
                </div>
            )}

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={getCurrentPageData()}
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
                title="外联目标详细信息"
                placement="right"
                width={960}
                onClose={() => {
                    setDrawerVisible(false);
                    setCurrentRecord(null);
                }}
                open={drawerVisible}
            >
                {currentRecord && (
                    <>
                        <Card title="基本信息">
                            <Descriptions column={2}>
                                <Descriptions.Item label="外联目标">{currentRecord.externalTarget}</Descriptions.Item>
                                <Descriptions.Item label="下一跳DNS">{currentRecord.nextHopDns}</Descriptions.Item>
                                <Descriptions.Item label="目的IP">{currentRecord.destinationIp}</Descriptions.Item>
                                <Descriptions.Item label="最近请求时间">{currentRecord.lastRequestTime}</Descriptions.Item>
                                <Descriptions.Item label="命中类型">{currentRecord.hitType}</Descriptions.Item>
                                <Descriptions.Item label="威胁等级">{currentRecord.threatLevel}</Descriptions.Item>
                                <Descriptions.Item label="请求次数">{currentRecord.requestCount}</Descriptions.Item>
                            </Descriptions>
                        </Card>

                        <Card title="请求趋势" style={{ marginTop: 24 }}>
                            <div style={{ height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f5f5f5' }}>
                                此处可放置请求趋势图表
                            </div>
                        </Card>

                        <Card title="关联资产" style={{ marginTop: 24 }}>
                            <Descriptions column={2}>
                                <Descriptions.Item label="资产名称">终端-{currentRecord.destinationIp}</Descriptions.Item>
                                <Descriptions.Item label="资产类型">终端主机</Descriptions.Item>
                                <Descriptions.Item label="操作系统">Windows 10</Descriptions.Item>
                                <Descriptions.Item label="责任人">李四</Descriptions.Item>
                            </Descriptions>
                        </Card>
                    </>
                )}
            </Drawer>
        </Card>
    );
};

export default ExternalTargetAnalysis;
