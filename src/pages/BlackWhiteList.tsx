import React, { useState } from 'react';
import { Card, Form, Row, Col, Select, Button, Table, Space, Popconfirm, Modal, Radio, Upload, message, Progress, Typography } from 'antd';
import type { TableColumnsType, UploadProps } from 'antd';
import dayjs from 'dayjs';
import {
    SearchOutlined,
    ReloadOutlined,
    PlusOutlined,
    ImportOutlined,
    ExportOutlined,
    DeleteOutlined,
    UploadOutlined
} from '@ant-design/icons';
import LabelRangePicker from '@/components/LabelRangePicker';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelTextArea from '@/components/LabelTextArea';
import LabelInputNumber from '@/components/LabelInputNumber';
import { useTask } from '@/contexts/TaskContext';

interface IPBlacklistItem {
    key: string;
    ip: string;
    type: string;
    expireTime: string;
    createTime: string;
    remark: string;
    source: 'Web' | 'API' | 'Soar';
}

interface AddIPBlacklistFormData {
    type: 'source' | 'target';
    ip: string;
    expireValue: number;
    expireUnit: 'minute' | 'hour' | 'day' | 'month' | 'forever';
    remark: string;
}

interface IPBlacklistModalProps {
    open: boolean;
    onOk: (values: AddIPBlacklistFormData) => void;
    onCancel: () => void;
    mode: 'add' | 'edit';
    initialValues?: Partial<AddIPBlacklistFormData>;
}

const IPBlacklistModal: React.FC<IPBlacklistModalProps> = ({
    open,
    onOk,
    onCancel,
    mode,
    initialValues
}) => {
    const [form] = Form.useForm<AddIPBlacklistFormData>();
    const isEdit = mode === 'edit';

    const handleOk = () => {
        form.validateFields().then((values) => {
            onOk(values);
            form.resetFields();
        });
    };

    const handleCancel = () => {
        form.resetFields();
        onCancel();
    };

    return (
        <Modal
            title={isEdit ? "编辑IP黑名单" : "添加IP黑名单"}
            open={open}
            onOk={handleOk}
            onCancel={handleCancel}
            okText="确定"
            cancelText="取消"
            afterClose={() => form.resetFields()}
        >
            <Form
                form={form}
                layout="vertical"
                initialValues={{ type: 'source', expireUnit: 'minute', ...initialValues }}
            >
                <Form.Item
                    name="type"
                    label="类型"
                    rules={[{ required: true, message: '请选择类型' }]}
                >
                    <Radio.Group disabled={isEdit}>
                        <Radio value="source">源地址</Radio>
                        <Radio value="target">目标地址</Radio>
                    </Radio.Group>
                </Form.Item>

                <Form.Item
                    name="ip"
                    rules={[{ required: true, message: '请输入IP或IP段' }]}
                >
                    <LabelInput
                        label="IP/IP段"
                        placeholder="192.168.1.1 或 192.168.1.0/24"
                        disabled={isEdit}
                        required
                    />
                </Form.Item>

                <Form.Item>
                    <Row gutter={[16, 16]}>
                        <Col span={24}>
                            <Form.Item
                                name="expireValue"
                                rules={[{ required: true, message: '请输入过期时长' }]}
                                style={{ marginBottom: 0 }}
                            >
                                <LabelInputNumber
                                    label="过期时长"
                                    style={{ width: '100%' }}
                                    min={1}
                                    placeholder="请输入过期时长"
                                    required
                                />
                            </Form.Item>
                        </Col>
                        <Col span={24}>
                            <Form.Item
                                name="expireUnit"
                                rules={[{ required: true, message: '请选择时间单位' }]}
                                style={{ marginBottom: 0 }}
                            >
                                <Radio.Group buttonStyle="solid" style={{ width: '100%', display: 'flex' }}>
                                    <Radio.Button value="minute" style={{ flex: 1, textAlign: 'center' }}>分</Radio.Button>
                                    <Radio.Button value="hour" style={{ flex: 1, textAlign: 'center' }}>时</Radio.Button>
                                    <Radio.Button value="day" style={{ flex: 1, textAlign: 'center' }}>天</Radio.Button>
                                    <Radio.Button value="month" style={{ flex: 1, textAlign: 'center' }}>月</Radio.Button>
                                    <Radio.Button value="forever" style={{ flex: 1, textAlign: 'center' }}>永久</Radio.Button>
                                </Radio.Group>
                            </Form.Item>
                        </Col>
                    </Row>
                </Form.Item>

                <Form.Item name="remark">
                    <LabelTextArea
                        label="备注"
                        rows={4}
                        placeholder="请输入备注"
                    />
                </Form.Item>
            </Form>
        </Modal>
    );
};

const tabList = [
    { key: 'ip-blacklist', tab: 'IP黑名单' },
    { key: 'ip-whitelist', tab: 'IP白名单' },
    { key: 'url-blacklist', tab: 'URL黑名单' },
    { key: 'url-whitelist', tab: 'URL白名单' },
    { key: 'config', tab: '黑白名单配置' },
];

const BlackWhiteList: React.FC = () => {
    const [activeTabKey, setActiveTabKey] = useState<string>('ip-blacklist');
    const [form] = Form.useForm();
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
    const [editRecord, setEditRecord] = useState<Partial<AddIPBlacklistFormData>>();
    const [isImportModalVisible, setIsImportModalVisible] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadFileName, setUploadFileName] = useState('');
    const { addTask, updateTask } = useTask();

    // 模拟数据
    const data: IPBlacklistItem[] = [
        {
            key: '1',
            ip: '192.168.1.1/24',
            type: '源地址',
            expireTime: '30天',
            createTime: '2023-12-17 12:00:00',
            remark: '测试IP',
            source: 'Web'
        },
        {
            key: '2',
            ip: '10.0.0.5',
            type: '目标地址',
            expireTime: '永久',
            createTime: '2023-12-18 09:30:00',
            remark: '恶意攻击源',
            source: 'API'
        },
        {
            key: '3',
            ip: '172.16.0.0/16',
            type: '源地址',
            expireTime: '7天',
            createTime: '2023-12-19 14:20:00',
            remark: '自动拦截IP段',
            source: 'Soar'
        },
        {
            key: '4',
            ip: '203.0.113.100',
            type: '目标地址',
            expireTime: '15天',
            createTime: '2023-12-20 16:45:00',
            remark: '可疑流量来源',
            source: 'Web'
        },
    ];

    const handleFilter = (values: any) => {
        console.log('Filter values:', values);
    };

    const handleReset = () => {
        form.resetFields();
    };

    const showAddModal = () => {
        setModalMode('add');
        setEditRecord(undefined);
        setModalVisible(true);
    };

    const showEditModal = (record: IPBlacklistItem) => {
        setModalMode('edit');
        setEditRecord({
            type: record.type === '源地址' ? 'source' : 'target',
            ip: record.ip,
            remark: record.remark
        });
        setModalVisible(true);
    };

    const handleModalOk = (values: AddIPBlacklistFormData) => {
        console.log(modalMode === 'add' ? '添加IP黑名单：' : '编辑IP黑名单：', values);
        setModalVisible(false);
    };

    const handleModalCancel = () => {
        setModalVisible(false);
    };

    const handleDelete = (record: IPBlacklistItem) => {
        console.log('Delete record:', record);
    };

    const handleImport = () => {
        setIsImportModalVisible(true);
    };

    const handleImportCancel = () => {
        setIsImportModalVisible(false);
        setIsUploading(false);
        setUploadProgress(0);
        setUploadFileName('');
    };

    const handleDownloadTemplate = () => {
        console.log('下载模板');
        message.success('模板下载成功');
    };

    const { Dragger } = Upload;

    const uploadProps: UploadProps = {
        name: 'file',
        accept: '.xlsx,.xls,.csv',
        showUploadList: false,
        maxCount: 1,
        customRequest: ({ file, onSuccess, onProgress }) => {
            // 开始上传，设置状态
            setIsUploading(true);
            setUploadFileName((file as File).name);
            setUploadProgress(0);

            // 模拟上传过程（在弹窗内显示）
            let progress = 0;
            const uploadInterval = setInterval(() => {
                progress += 10;
                setUploadProgress(progress);

                if (onProgress) {
                    onProgress({ percent: progress } as any);
                }

                if (progress >= 100) {
                    clearInterval(uploadInterval);

                    // 上传完成，关闭导入弹窗
                    setTimeout(() => {
                        if (onSuccess) {
                            onSuccess('ok');
                        }
                        setIsImportModalVisible(false);
                        setIsUploading(false);
                        setUploadProgress(0);
                        message.success('文件上传成功，开始解析');

                        // 开始解析任务（在右下角显示）
                        const taskId = addTask({
                            name: `导入IP黑名单 - ${(file as File).name}`,
                            type: 'parse',
                            status: 'processing',
                            progress: 0,
                            message: '正在解析文件...'
                        });

                        // 模拟解析过程
                        let parseProgress = 0;
                        const parseInterval = setInterval(() => {
                            parseProgress += 5;

                            updateTask(taskId, {
                                progress: parseProgress,
                                message: `解析中 ${parseProgress}%`
                            });

                            if (parseProgress >= 100) {
                                clearInterval(parseInterval);
                                updateTask(taskId, {
                                    status: 'completed',
                                    progress: 100,
                                    message: '解析完成！'
                                });
                                message.success('IP黑名单导入成功');
                            }
                        }, 500);
                    }, 500);
                }
            }, 300);
        },
    };

    const columns: TableColumnsType<IPBlacklistItem> = [
        {
            title: 'IP/IP段',
            dataIndex: 'ip',
            key: 'ip',
        },
        {
            title: '类型',
            dataIndex: 'type',
            key: 'type',
        },
        {
            title: '过期时长',
            dataIndex: 'expireTime',
            key: 'expireTime',
        },
        {
            title: '创建时间',
            dataIndex: 'createTime',
            key: 'createTime',
        },
        {
            title: '备注',
            dataIndex: 'remark',
            key: 'remark',
        },
        {
            title: '来源',
            dataIndex: 'source',
            key: 'source',
            width: 100,
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            render: (_, record) => (
                <Space>
                    <Button type="link" onClick={() => showEditModal(record)}>
                        编辑
                    </Button>
                    <Popconfirm
                        title="确定要删除吗？"
                        onConfirm={() => handleDelete(record)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button type="link" danger>
                            删除
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (newSelectedRowKeys: React.Key[]) => {
            setSelectedRowKeys(newSelectedRowKeys);
        },
        columnWidth: 50
    };

    const contentList: Record<string, React.ReactNode> = {
        'ip-blacklist': (
            <div>
                <Form
                    form={form}
                    onFinish={handleFilter}
                    style={{ marginBottom: '16px' }}
                >
                    <Row gutter={[16, 16]} align="middle">
                        <Col flex="1">
                            <Form.Item name="ip" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="IP/IP段"
                                    placeholder="请输入IP或IP段"
                                />
                            </Form.Item>
                        </Col>
                        <Col flex="1">
                            <Form.Item name="type" style={{ marginBottom: 0 }}>
                                <LabelSelect
                                    label="类型"
                                    placeholder="请选择类型"
                                    style={{ width: '100%' }}
                                >
                                    <Select.Option value="all">全部</Select.Option>
                                    <Select.Option value="source">源地址</Select.Option>
                                    <Select.Option value="target">目标地址</Select.Option>
                                </LabelSelect>
                            </Form.Item>
                        </Col>
                        <Col flex="1">
                            <Form.Item name="dateRange" style={{ marginBottom: 0 }}>
                                <LabelRangePicker
                                    label="创建时间"
                                    showTime
                                    format="YYYY-MM-DD HH:mm:ss"
                                    presets={[
                                        {
                                            label: '今日',
                                            value: [dayjs().startOf('day'), dayjs().endOf('day')]
                                        },
                                        {
                                            label: '本周',
                                            value: [dayjs().startOf('week'), dayjs().endOf('week')]
                                        },
                                        {
                                            label: '当月',
                                            value: [dayjs().startOf('month'), dayjs().endOf('month')]
                                        }
                                    ]}
                                    placeholder={['开始时间', '结束时间']}
                                />
                            </Form.Item>
                        </Col>
                        <Col flex="1">
                            <Form.Item name="remark" style={{ marginBottom: 0 }}>
                                <LabelInput
                                    label="备注"
                                    placeholder="请输入备注"
                                />
                            </Form.Item>
                        </Col>
                        <Col flex="1">
                            <Form.Item name="source" style={{ marginBottom: 0 }}>
                                <LabelSelect
                                    label="来源"
                                    placeholder="请选择来源"
                                    style={{ width: '100%' }}
                                >
                                    <Select.Option value="all">全部</Select.Option>
                                    <Select.Option value="Web">Web</Select.Option>
                                    <Select.Option value="API">API</Select.Option>
                                    <Select.Option value="Soar">Soar</Select.Option>
                                </LabelSelect>
                            </Form.Item>
                        </Col>
                        <Col>
                            <Form.Item style={{ marginBottom: 0 }}>
                                <Space>
                                    <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                                        搜索
                                    </Button>
                                    <Button icon={<ReloadOutlined />} onClick={handleReset}>
                                        重置
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row style={{ marginTop: '16px' }} justify="space-between">
                        <Col>
                            <Space>
                                {selectedRowKeys.length > 0 && (
                                    <>
                                        <Button icon={<ExportOutlined />}>
                                            导出{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
                                        </Button>
                                        <Button icon={<DeleteOutlined />} onClick={() => setSelectedRowKeys([])}>
                                            清空{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
                                        </Button>
                                    </>
                                )}
                            </Space>
                        </Col>
                        <Col>
                            <Space>
                                <Button icon={<ImportOutlined />} onClick={handleImport}>
                                    导入
                                </Button>
                                <Button type="primary" icon={<PlusOutlined />} onClick={showAddModal}>
                                    添加
                                </Button>
                            </Space>
                        </Col>
                    </Row>
                </Form>

                <Table
                    rowSelection={rowSelection}
                    columns={columns}
                    dataSource={data}
                    pagination={{
                        total: data.length,
                        pageSize: 10,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `共 ${total} 条记录`,
                    }}
                />
            </div>
        ),
        'ip-whitelist': <div>IP白名单内容</div>,
        'url-blacklist': <div>URL黑名单内容</div>,
        'url-whitelist': <div>URL白名单内容</div>,
        'config': <div>黑白名单配置内容</div>,
    };

    const onTabChange = (key: string) => {
        setActiveTabKey(key);
    };

    return (
        <div>
            <Card
                tabList={tabList}
                activeTabKey={activeTabKey}
                onTabChange={onTabChange}
                className="blacklist-card"
            >
                {contentList[activeTabKey]}
            </Card>

            <IPBlacklistModal
                open={modalVisible}
                onOk={handleModalOk}
                onCancel={handleModalCancel}
                mode={modalMode}
                initialValues={editRecord}
            />

            <Modal
                title="导入IP黑名单"
                open={isImportModalVisible}
                onCancel={handleImportCancel}
                footer={null}
            >
                {!isUploading ? (
                    <>
                        <div style={{ marginBottom: 16 }}>
                            <Dragger {...uploadProps}>
                                <p className="ant-upload-drag-icon">
                                    <UploadOutlined />
                                </p>
                                <p className="ant-upload-text">
                                    点击或拖拽文件到此区域上传
                                </p>
                                <p className="ant-upload-hint">
                                    支持 .xlsx、.xls、.csv 格式文件
                                </p>
                            </Dragger>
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
                                onClick={handleDownloadTemplate}
                                style={{ padding: 0 }}
                            >
                                下载模板
                            </Button>
                        </div>
                    </>
                ) : (
                    <div style={{ padding: '20px' }}>
                        <Space direction="vertical" style={{ width: '100%' }} size={12}>
                            <Typography.Text>
                                正在上传：{uploadFileName}
                            </Typography.Text>
                            <Progress percent={uploadProgress} status="active" />
                        </Space>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default BlackWhiteList;
