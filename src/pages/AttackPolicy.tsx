import React, { useState } from 'react';
import { Card, Table, Button, Space, Form, Modal, Popconfirm, message, Switch } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { TableColumnsType } from 'antd';
import { useNavigate } from 'react-router-dom';
import LabelInput from '@/components/LabelInput';
import LabelTextArea from '@/components/LabelTextArea';

interface AttackPolicy {
  id: string;
  name: string;
  remark?: string;
  createTime: string;
  updateTime: string; // 最近修改时间
  isDefault?: boolean; // 是否为默认策略
  isEnabled?: boolean; // 策略是否启用
}

const AttackPolicy: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<AttackPolicy | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // 模拟数据
  const [dataSource, setDataSource] = useState<AttackPolicy[]>([
    {
      id: '1',
      name: '保障模式',
      remark: '保障模式相对严格，适用于保障时期（默认模式，无法删除)',
      createTime: '2024-01-01 10:00:00',
      updateTime: '2024-01-01 10:00:00',
      isDefault: true,
      isEnabled: false,
    },
    {
      id: '2',
      name: '日常模式',
      remark: '日常模式相对宽松，适用于日常大多数场景(默认模式，无法删除)',
      createTime: '2024-01-01 10:00:00',
      updateTime: '2024-01-01 10:00:00',
      isDefault: true,
      isEnabled: true,
    },
    {
      id: '3',
      name: '高危攻击监测策略',
      remark: '针对高危攻击行为的专项监测策略',
      createTime: '2024-01-20 14:30:00',
      updateTime: '2024-03-15 16:45:00',
      isEnabled: false,
    },
    {
      id: '4',
      name: 'Web应用攻击策略',
      remark: '专门用于Web应用层攻击的检测策略',
      createTime: '2024-02-05 09:15:00',
      updateTime: '2024-03-10 11:20:00',
      isEnabled: false,
    },
    {
      id: '5',
      name: '数据库攻击检测策略',
      remark: '针对数据库相关攻击的监测策略',
      createTime: '2024-02-10 16:20:00',
      updateTime: '2024-02-10 16:20:00',
      isEnabled: false,
    },
  ]);

  const showModal = (policy?: AttackPolicy) => {
    setEditingPolicy(policy || null);
    if (policy) {
      form.setFieldsValue(policy);
    }
    setIsModalVisible(true);
  };

  const handleOk = () => {
    form.validateFields().then((values) => {
      const currentTime = new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(/\//g, '-');

      if (editingPolicy) {
        // 编辑
        setDataSource(dataSource.map(item =>
          item.id === editingPolicy.id
            ? { ...item, ...values, updateTime: currentTime }
            : item
        ));
        message.success('编辑成功');
      } else {
        // 新建
        const newPolicy: AttackPolicy = {
          id: String(Date.now()),
          ...values,
          createTime: currentTime,
          updateTime: currentTime,
          isDefault: false, // 新建的策略不是默认策略
          isEnabled: false, // 新建的策略默认不启用
        };
        setDataSource([...dataSource, newPolicy]);
        message.success('创建成功');
      }
      form.resetFields();
      setIsModalVisible(false);
      setEditingPolicy(null);
    });
  };

  const handleCancel = () => {
    form.resetFields();
    setIsModalVisible(false);
    setEditingPolicy(null);
  };

  const handleDelete = (record: AttackPolicy) => {
    if (record.isDefault) {
      message.warning('默认策略无法删除');
      return;
    }
    setDataSource(dataSource.filter(item => item.id !== record.id));
    message.success('删除成功');
  };

  const handleBatchDelete = () => {
    // 过滤掉默认策略，只删除非默认策略
    const itemsToDelete = dataSource.filter(item => selectedRowKeys.includes(item.id) && !item.isDefault);
    setDataSource(dataSource.filter(item => !selectedRowKeys.includes(item.id) || item.isDefault));
    setSelectedRowKeys([]);
    message.success(`成功删除 ${itemsToDelete.length} 条记录`);
  };

  const handleCopy = (record: AttackPolicy) => {
    const currentTime = new Date().toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(/\//g, '-');

    const newPolicy: AttackPolicy = {
      id: String(Date.now()),
      name: `${record.name}(副本)`,
      remark: record.remark,
      createTime: currentTime,
      updateTime: currentTime,
      isDefault: false, // 复制的策略不是默认策略
      isEnabled: false, // 复制的策略默认不启用
    };
    setDataSource([...dataSource, newPolicy]);
    message.success('复制成功');
  };

  const handleViewRules = (record: AttackPolicy) => {
    navigate(`/attack-policy/${record.id}`);
  };

  const handleStatusChange = (policyId: string, checked: boolean) => {
    if (checked) {
      setDataSource(dataSource.map(item => ({
        ...item,
        isEnabled: item.id === policyId,
      })));
      message.success('启用成功');
    }
  };

  const columns: TableColumnsType<AttackPolicy> = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_, record) => (
        <Switch
          checked={record.isEnabled}
          onChange={(checked) => handleStatusChange(record.id, checked)}
        />
      ),
    },
    {
      title: '最近修改时间',
      dataIndex: 'updateTime',
      key: 'updateTime',
      width: 180,
      sorter: (a: AttackPolicy, b: AttackPolicy) => {
        return new Date(a.updateTime).getTime() - new Date(b.updateTime).getTime();
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 180,
      sorter: (a: AttackPolicy, b: AttackPolicy) => {
        return new Date(a.createTime).getTime() - new Date(b.createTime).getTime();
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 320,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            onClick={() => handleViewRules(record)}
          >
            查看规则
          </Button>
          <Button
            type="link"
            onClick={() => showModal(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            onClick={() => handleCopy(record)}
          >
            复制
          </Button>
          {!record.isDefault && (
            <Popconfirm
              title="确定要删除这个策略吗?"
              onConfirm={() => handleDelete(record)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (selectedKeys: React.Key[]) => {
      setSelectedRowKeys(selectedKeys);
    },
    columnWidth: 50,
    getCheckboxProps: (record: AttackPolicy) => ({
      disabled: record.isDefault, // 默认策略禁用选择框
    }),
  };

  return (
    <Card>
      <Space
        style={{
          marginBottom: 16,
          width: '100%',
          justifyContent: 'space-between'
        }}
      >
        <div>
          {selectedRowKeys.length > 0 && (
            <Popconfirm
              title={`确定要删除选中的 ${selectedRowKeys.length} 条记录吗?`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
            >
              <Button danger>
                批量删除
              </Button>
            </Popconfirm>
          )}
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => showModal()}
        >
          创建策略
        </Button>
      </Space>

      <Table
        columns={columns}
        dataSource={dataSource}
        rowKey="id"
        rowSelection={rowSelection}
        pagination={{
          total: dataSource.length,
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条记录`,
        }}
      />

      <Modal
        title={editingPolicy ? "编辑策略" : "创建策略"}
        open={isModalVisible}
        onOk={handleOk}
        onCancel={handleCancel}
        okText="确定"
        cancelText="取消"
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
        >
          <Form.Item
            name="name"
            rules={[{ required: true, message: '请输入策略名称' }]}
          >
            <LabelInput
              label="策略名称"
              required
              placeholder="请输入策略名称"
            />
          </Form.Item>

          <Form.Item
            name="remark"
          >
            <LabelTextArea
              label="备注"
              placeholder="请输入备注"
              rows={4}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default AttackPolicy;
