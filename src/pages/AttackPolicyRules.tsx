import React, { useState } from 'react';
import { Card, Table, Button, Space, Form, Drawer, Popconfirm, message, Typography, Tag, Divider, Switch, Radio, Checkbox, TimePicker, Col, Tooltip } from 'antd';
import type { TableColumnsType } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelCascader from '@/components/LabelCascader';
import { LeftOutlined, PlusOutlined, DeleteOutlined, HolderOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { DragEndEvent } from '@dnd-kit/core';

const { Title } = Typography;

interface PolicyRule {
  key: string;
  id: string;
  policyId: string;
  assetGroup?: string; // 防护资产组（仅父级有）
  ruleName?: string; // 规则名称（仅子级有）
  intelIndustry?: string[]; // 情报行业（仅子级有，支持多个）
  action?: string; // 处理动作（仅子级有）
  description?: string; // 描述（仅子级有）
  children?: PolicyRule[]; // 子规则
  isAssetGroup?: boolean; // 是否为资产组（父级）
  priority?: number; // 优先级（仅子级有）
}

interface RowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  'data-row-key': string;
}

const AttackPolicyRules: React.FC = () => {
  const navigate = useNavigate();
  const { policyId } = useParams();
  const [form] = Form.useForm();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const [editingRule, setEditingRule] = useState<PolicyRule | null>(null);
  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);

  // IP所属级联数据
  const ipRegionOptions = [
    {
      value: '世界',
      label: '世界',
      children: [
        { value: '全球', label: '全球' },
      ],
    },
    {
      value: '中国',
      label: '中国',
      children: [
        { value: '北京', label: '北京' },
        { value: '上海', label: '上海' },
        { value: '广东', label: '广东' },
        { value: '浙江', label: '浙江' },
      ],
    },
    {
      value: '国外',
      label: '国外',
      children: [
        { value: '美国', label: '美国' },
        { value: '日本', label: '日本' },
        { value: '韩国', label: '韩国' },
        { value: '俄罗斯', label: '俄罗斯' },
        { value: '英国', label: '英国' },
        { value: '德国', label: '德国' },
        { value: '法国', label: '法国' },
      ],
    },
  ];

  // 模拟树形数据
  const [dataSource, setDataSource] = useState<PolicyRule[]>([
    {
      key: '1',
      id: '1',
      policyId: policyId || '',
      assetGroup: '核心业务资产组',
      isAssetGroup: true,
      children: [
        {
          key: '1-1',
          id: '1-1',
          policyId: policyId || '',
          ruleName: 'SQL注入防护',
          intelIndustry: ['金融行业', '互联网'],
          action: '阻断',
          description: '防止SQL注入攻击',
          isAssetGroup: false,
          priority: 1,
        },
        {
          key: '1-2',
          id: '1-2',
          policyId: policyId || '',
          ruleName: 'XSS攻击防护',
          intelIndustry: ['金融行业'],
          action: '监控',
          description: '防止跨站脚本攻击',
          isAssetGroup: false,
          priority: 2,
        },
      ],
    },
    {
      key: '2',
      id: '2',
      policyId: policyId || '',
      assetGroup: '测试环境资产组',
      isAssetGroup: true,
      children: [
        {
          key: '2-1',
          id: '2-1',
          policyId: policyId || '',
          ruleName: '暴力破解防护',
          intelIndustry: ['通用'],
          action: '阻断',
          description: '防止暴力破解攻击',
          isAssetGroup: false,
          priority: 1,
        },
      ],
    },
    {
      key: '3',
      id: '3',
      policyId: policyId || '',
      assetGroup: 'DMZ区资产组',
      isAssetGroup: true,
      children: [
        {
          key: '3-1',
          id: '3-1',
          policyId: policyId || '',
          ruleName: 'DDoS防护',
          intelIndustry: ['通用', '政府机关'],
          action: '阻断',
          description: '防止DDoS攻击',
          isAssetGroup: false,
          priority: 1,
        },
        {
          key: '3-2',
          id: '3-2',
          policyId: policyId || '',
          ruleName: 'Web漏洞扫描防护',
          intelIndustry: ['互联网'],
          action: '监控',
          description: '防止Web漏洞扫描',
          isAssetGroup: false,
          priority: 2,
        },
      ],
    },
  ]);

  const showDrawer = (rule?: PolicyRule) => {
    setEditingRule(rule || null);
    if (rule && !rule.isAssetGroup) {
      form.setFieldsValue(rule);
    }
    setIsDrawerVisible(true);
  };

  const handleOk = () => {
    form.validateFields().then((values) => {

      if (editingRule && !editingRule.isAssetGroup) {
        // 编辑规则
        const updateDataSource = (data: PolicyRule[]): PolicyRule[] => {
          return data.map(item => {
            if (item.children) {
              const updatedChildren = item.children.map(child =>
                child.key === editingRule.key
                  ? { ...child, ...values }
                  : child
              );
              return { ...item, children: updatedChildren };
            }
            return item;
          });
        };
        setDataSource(updateDataSource(dataSource));
        message.success('编辑成功');
      } else {
        // 新增规则
        const parentGroup = dataSource.find(group => group.id === values.assetGroup);
        if (parentGroup) {
          const newRule: Omit<PolicyRule, 'children' | 'assetGroup'> = {
            key: `${parentGroup.id}-${Date.now()}`,
            id: `${parentGroup.id}-${Date.now()}`,
            policyId: policyId || '',
            isAssetGroup: false,
            priority: (parentGroup.children?.length || 0) + 1,
            ruleName: values.ruleName,
            description: values.description,
            intelIndustry: values.intelIndustry,
            action: values.action,
          };

          const newDataSource = dataSource.map(group => {
            if (group.id === values.assetGroup) {
              return {
                ...group,
                children: [...(group.children || []), newRule as PolicyRule],
              };
            }
            return group;
          });

          setDataSource(newDataSource);
          message.success('添加成功');
        } else {
          message.error('未找到指定的防护资产组');
        }
      }

      form.resetFields();
      setIsDrawerVisible(false);
      setEditingRule(null);
    });
  };

  const handleCancel = () => {
    form.resetFields();
    setIsDrawerVisible(false);
    setEditingRule(null);
  };

  const handleDelete = (record: PolicyRule) => {
    if (record.isAssetGroup) {
      message.warning('不能删除资产组');
      return;
    }

    const deleteFromDataSource = (data: PolicyRule[]): PolicyRule[] => {
      return data.map(item => {
        if (item.children) {
          const filteredChildren = item.children.filter(child => child.key !== record.key);
          return { ...item, children: filteredChildren };
        }
        return item;
      });
    };

    setDataSource(deleteFromDataSource(dataSource));
    message.success('删除成功');
  };

  const handleCopy = (record: PolicyRule) => {
    if (record.isAssetGroup) {
      message.warning('不能复制资产组');
      return;
    }

    const copyToDataSource = (data: PolicyRule[]): PolicyRule[] => {
      return data.map(item => {
        if (item.children) {
          const targetChild = item.children.find(child => child.key === record.key);
          if (targetChild) {
            const newRule: PolicyRule = {
              ...targetChild,
              key: `${targetChild.key}-copy-${Date.now()}`,
              id: `${targetChild.id}-copy-${Date.now()}`,
              ruleName: `${targetChild.ruleName}(副本)`,
            };
            return { ...item, children: [...item.children, newRule] };
          }
        }
        return item;
      });
    };

    setDataSource(copyToDataSource(dataSource));
    message.success('复制成功');
  };

  const handleBatchDelete = () => {
    const rulesToDelete = selectedRowKeys.filter(key => !String(key).match(/^\d+$/)); // 只删除规则，不删除资产组

    const deleteMultipleFromDataSource = (data: PolicyRule[]): PolicyRule[] => {
      return data.map(item => {
        if (item.children) {
          const filteredChildren = item.children.filter(child => !rulesToDelete.includes(child.key));
          return { ...item, children: filteredChildren };
        }
        return item;
      });
    };

    setDataSource(deleteMultipleFromDataSource(dataSource));
    setSelectedRowKeys([]);
    message.success(`成功删除 ${rulesToDelete.length} 条规则`);
  };

  // 拖拽相关
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 1,
      },
    })
  );

  const Row = (props: RowProps) => {
    const rowKey = props['data-row-key'];
    const isAssetGroupRow = /^\d+$/.test(rowKey); // Asset group keys are like '1', '2', '3'

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
      id: rowKey,
      disabled: isAssetGroupRow, // Disable dragging for asset group rows
    });

    const style: React.CSSProperties = {
      ...props.style,
      transform: CSS.Transform.toString(transform && { ...transform, scaleY: 1 }),
      transition,
      cursor: isAssetGroupRow ? 'default' : 'move',
      ...(isDragging ? { position: 'relative', zIndex: 9999 } : {}),
    };

    return <tr {...props} ref={setNodeRef} style={style} {...attributes} {...(isAssetGroupRow ? {} : listeners)} />;
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (active.id !== over?.id) {
      setDataSource((prevData) => {
        // 找到拖拽的项和目标项
        const activeKey = active.id as string;
        const overKey = over?.id as string;

        // 找到它们所属的父级
        let activeParentKey = '';
        let overParentKey = '';

        prevData.forEach((parent) => {
          if (parent.children) {
            if (parent.children.some((child) => child.key === activeKey)) {
              activeParentKey = parent.key;
            }
            if (parent.children.some((child) => child.key === overKey)) {
              overParentKey = parent.key;
            }
          }
        });

        // 如果不在同一个父级下，不允许拖拽
        if (activeParentKey !== overParentKey) {
          message.warning('不能跨资产组拖动规则');
          return prevData;
        }

        // 在同一个父级下进行排序
        return prevData.map((parent) => {
          if (parent.key === activeParentKey && parent.children) {
            const activeIndex = parent.children.findIndex((item) => item.key === activeKey);
            const overIndex = parent.children.findIndex((item) => item.key === overKey);
            const newChildren = arrayMove(parent.children, activeIndex, overIndex);

            // 更新优先级
            const updatedChildren = newChildren.map((child, index) => ({
              ...child,
              priority: index + 1,
            }));

            return { ...parent, children: updatedChildren };
          }
          return parent;
        });
      });
    }
  };

  const columns: TableColumnsType<PolicyRule> = [
    {
      title: '防护资产组',
      dataIndex: 'assetGroup',
      key: 'assetGroup',
      width: 200,
      render: (text: string, record: PolicyRule) => {
        if (record.isAssetGroup) {
          return <strong>{text}</strong>;
        }
        return null;
      },
    },
    {
      title: '优先级',
      key: 'priority',
      width: 80,
      align: 'center',
      render: (_, record: PolicyRule) => {
        if (record.isAssetGroup) {
          return null;
        }
        return <HolderOutlined style={{ cursor: 'move', color: '#999' }} />;
      },
    },
    {
      title: '规则名称',
      dataIndex: 'ruleName',
      key: 'ruleName',
      width: 200,
    },
    {
      title: '情报行业',
      dataIndex: 'intelIndustry',
      key: 'intelIndustry',
      width: 250,
      render: (industries: string[]) => {
        if (!industries) return null;
        return (
          <>
            {industries.map((industry, index) => (
              <Tag key={index} color="blue">
                {industry}
              </Tag>
            ))}
          </>
        );
      },
    },
    {
      title: '处理动作',
      dataIndex: 'action',
      key: 'action',
      width: 120,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text: string, record: PolicyRule) => {
        if (record.isAssetGroup) {
          return null;
        }
        return text;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_, record) => {
        if (record.isAssetGroup) {
          return null;
        }
        return (
          <Space>
            <Button
              type="link"
              onClick={() => showDrawer(record)}
            >
              编辑
            </Button>
            <Button
              type="link"
              onClick={() => handleCopy(record)}
            >
              复制
            </Button>
            <Popconfirm
              title="确定要删除这条规则吗?"
              onConfirm={() => handleDelete(record)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger>
                删除
              </Button>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (selectedKeys: React.Key[]) => {
      setSelectedRowKeys(selectedKeys);
    },
    columnWidth: 50,
    getCheckboxProps: (record: PolicyRule) => ({
      disabled: record.isAssetGroup, // 资产组不能选择
    }),
  };

  return (
    <Card
      title={
        <Space split={
          <span style={{
            margin: '0 8px',
            color: 'rgba(0, 0, 0, 0.45)',
            fontWeight: 'normal',
            opacity: 1,
            display: 'inline-block'
          }}>
            |
          </span>
        }
          align="center"
        >
          <Button
            type="link"
            icon={<LeftOutlined />}
            onClick={() => navigate('/attack-policy')}
            style={{
              padding: '4px 8px',
              height: 'auto',
              lineHeight: 'inherit'
            }}
          >
            返回
          </Button>
          <Title
            level={5}
            style={{
              margin: 0,
              lineHeight: 'inherit'
            }}
          >
            防护规则列表
          </Title>
        </Space>
      }
    >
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
              title={`确定要删除选中的 ${selectedRowKeys.length} 条规则吗?`}
              onConfirm={handleBatchDelete}
              okText="确定"
              cancelText="取消"
            >
              <Button danger icon={<DeleteOutlined />}>
                批量删除
              </Button>
            </Popconfirm>
          )}
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => showDrawer()}
        >
          添加规则
        </Button>
      </Space>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <SortableContext
          items={dataSource.flatMap(group => group.children?.map(child => child.key) || [])}
          strategy={verticalListSortingStrategy}
        >
          <Table
            columns={columns}
            dataSource={dataSource}
            rowKey="key"
            rowSelection={rowSelection}
            components={{
              body: {
                row: Row,
              },
            }}
            expandable={{
              expandedRowKeys,
              onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as React.Key[]),
            }}
            pagination={{
              total: dataSource.length,
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 个资产组`,
            }}
          />
        </SortableContext>
      </DndContext>

      <Drawer
        title={editingRule ? "编辑规则" : "添加规则"}
        placement="right"
        onClose={handleCancel}
        open={isDrawerVisible}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
        >
          {/* 第一组：基础信息 */}
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>基本信息</Typography.Title>

          <Form.Item
            name="ruleName"
            rules={[{ required: true, message: '请输入规则名称' }]}
          >
            <LabelInput
              label="规则名称"
              labelWidth={100}
              required
              placeholder="请输入规则名称"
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
              showSearch
              placeholder="请选择防护资产组"
              options={dataSource.map(group => ({
                label: group.assetGroup || '',
                value: group.id,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="description"
          >
            <LabelInput
              label="描述"
              labelWidth={100}
              placeholder="请输入描述"
            />
          </Form.Item>

          <Divider style={{ margin: '24px 0' }} />

          {/* 第二组：情报匹配 */}
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>情报匹配</Typography.Title>

          <Form.Item name="ipRegion">
            <LabelCascader
              label="IP所属"
              labelWidth={100}
              options={ipRegionOptions}
              placeholder="请选择区域和国家"
              changeOnSelect
              multiple
              maxTagCount="responsive"
            />
          </Form.Item>

          <Form.Item
            name="intelSource"
            rules={[{ required: true, message: '请选择情报源' }]}
          >
            <LabelSelect
              label="情报源"
              labelWidth={100}
              mode="multiple"
              required
              placeholder="请选择情报源"
              options={[
                { label: '本地情报', value: '本地情报' },
                { label: '云端情报', value: '云端情报' },
                { label: '公开情报', value: '公开情报' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="intelIndustry"
            rules={[{ required: true, message: '请选择情报行业' }]}
          >
            <LabelSelect
              label="情报行业"
              labelWidth={100}
              mode="multiple"
              required
              placeholder="请选择情报行业"
              options={[
                { label: '金融行业', value: '金融行业' },
                { label: '互联网', value: '互联网' },
                { label: '政府机关', value: '政府机关' },
                { label: '医疗卫生', value: '医疗卫生' },
                { label: '教育科研', value: '教育科研' },
                { label: '通用', value: '通用' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="intelType"
            rules={[{ required: true, message: '请选择威胁类型' }]}
          >
            <LabelSelect
              label="威胁类型"
              labelWidth={100}
              mode="multiple"
              required
              placeholder="请选择威胁类型"
              options={[
                { label: '恶意IP', value: '恶意IP' },
                { label: '僵尸网络', value: '僵尸网络' },
                { label: '扫描源', value: '扫描源' },
                { label: '攻击源', value: '攻击源' },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="assetType"
            rules={[{ required: true, message: '请选择资产类型' }]}
          >
            <LabelSelect
              label="情报资产类型"
              labelWidth={100}
              mode="multiple"
              required
              placeholder="请选择资产类型"
              options={[
                { label: '服务器', value: 'server' },
                { label: '数据库', value: 'database' },
                { label: '网络设备', value: 'network_device' },
                { label: '终端', value: 'endpoint' },
                { label: '云资产', value: 'cloud_asset' },
              ]}
            />
          </Form.Item>

          <Form.Item name="intelCollisionStrategy">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>情报碰撞策略</span>
              <Radio.Group style={{ flex: 1 }}>
                <Radio value="单IP">单IP</Radio>
                <Radio value="IP所在C段">IP所在C段</Radio>
              </Radio.Group>
            </div>
          </Form.Item>

          <Form.Item name="threatLevel">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>情报威胁等级</span>
              <Checkbox.Group style={{ flex: 1 }}>
                <Checkbox value="高危">高危</Checkbox>
                <Checkbox value="中危">中危</Checkbox>
                <Checkbox value="低危">低危</Checkbox>
              </Checkbox.Group>
            </div>
          </Form.Item>

          <Divider style={{ margin: '24px 0' }} />

          {/* 第三组：规则校准 */}
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>规则校准</Typography.Title>

          <Form.Item name="secondaryCalibration" valuePropName="checked" style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>
                二次本地校准
                <Tooltip title="开启可降低误报率，但会增加漏报率">
                  <QuestionCircleOutlined style={{ marginLeft: 4, color: 'rgba(0, 0, 0, 0.45)' }} />
                </Tooltip>
              </span>
              <Switch />
            </div>
          </Form.Item>

          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <Form.Item name="ruleCalibration" valuePropName="checked" style={{ flex: 1, marginBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ minWidth: '100px' }}>规则校准</span>
                <Switch />
              </div>
            </Form.Item>

            <Form.Item name="semanticDetection" valuePropName="checked" style={{ flex: 1, marginBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ minWidth: '100px' }}>语义检测</span>
                <Switch />
              </div>
            </Form.Item>
          </div>

          <Divider style={{ margin: '24px 0' }} />

          {/* 第四组：处置配置 */}
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>处置配置</Typography.Title>

          <Form.Item
            name="action"
            rules={[{ required: true, message: '请选择处置动作' }]}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>处置动作</span>
              <Radio.Group style={{ flex: 1 }}>
                <Radio value="阻断">阻断</Radio>
                <Radio value="监控">监控</Radio>
              </Radio.Group>
            </div>
          </Form.Item>

          <Form.Item>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>
                <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>规则生效周期
              </span>
              <div style={{ flex: 1 }}>
                <Form.Item
                  name="effectiveWeekdays"
                  noStyle
                  rules={[{ required: true, message: '请选择生效周期' }]}
                >
                  <Checkbox.Group>
                    <Row data-row-key={''}>
                      <Col span={24}>
                        <Checkbox value="1">周一</Checkbox>
                        <Checkbox value="2">周二</Checkbox>
                        <Checkbox value="3">周三</Checkbox>
                        <Checkbox value="4">周四</Checkbox>
                        <Checkbox value="5">周五</Checkbox>
                        <Checkbox value="6">周六</Checkbox>
                        <Checkbox value="7">周日</Checkbox>
                      </Col>
                    </Row>
                  </Checkbox.Group>
                </Form.Item>
                <Form.Item
                  name="effectiveTimeRange"
                  noStyle
                  rules={[{ required: true, message: '请选择时间段' }]}
                >
                  <TimePicker.RangePicker format="HH:mm" style={{ width: '100%', marginTop: '8px' }} />
                </Form.Item>
              </div>
            </div>
          </Form.Item>
        </Form>

        <div style={{ display: 'flex', gap: '8px', marginTop: '24px' }}>
          <Button
            style={{ flex: 1 }}
            onClick={handleCancel}
          >
            取消
          </Button>
          <Button
            type="primary"
            style={{ flex: 1 }}
            onClick={handleOk}
          >
            确定
          </Button>
        </div>
      </Drawer>
    </Card>
  );
};

export default AttackPolicyRules;
