import React, { useState, useMemo } from 'react';
import { Card, Table, Button, Space, Form, Drawer, Popconfirm, message, Typography, Tag, Divider, Switch, Radio, Checkbox, TimePicker, Row, Col, Tooltip, Select } from 'antd';
import type { TableColumnsType } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import LabelInput from '@/components/LabelInput';
import LabelSelect from '@/components/LabelSelect';
import LabelCascader from '@/components/LabelCascader';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';
import { LeftOutlined, PlusOutlined, DeleteOutlined, SwapRightOutlined, QuestionCircleOutlined } from '@ant-design/icons';

const { Title } = Typography;

interface PolicyRule {
  key: string;
  id: string;
  policyId: string;
  assetGroup: string; // 防护资产组
  ruleName: string; // 规则名称
  intelIndustry?: string[]; // 情报行业（支持多个）
  action: string; // 处理动作
  description?: string; // 描述
  priority?: number; // 优先级
}

const AttackPolicyRules: React.FC = () => {
  const navigate = useNavigate();
  const { policyId } = useParams();
  const [form] = Form.useForm();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const [editingRule, setEditingRule] = useState<PolicyRule | null>(null);

  // 获取授权模拟状态
  const { selectedPermissions } = useAuthSimulation();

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

  // 资产组选项
  const assetGroupOptions = [
    { label: '核心业务资产组', value: '核心业务资产组' },
    { label: '测试环境资产组', value: '测试环境资产组' },
    { label: 'DMZ区资产组', value: 'DMZ区资产组' },
  ];

  // 扁平化数据
  const [dataSource, setDataSource] = useState<PolicyRule[]>([
    {
      key: '1',
      id: '1',
      policyId: policyId || '',
      assetGroup: '核心业务资产组',
      ruleName: 'SQL注入防护',
      intelIndustry: ['金融行业', '互联网'],
      action: '阻断',
      description: '防止SQL注入攻击',
      priority: 1,
    },
    {
      key: '2',
      id: '2',
      policyId: policyId || '',
      assetGroup: '核心业务资产组',
      ruleName: 'XSS攻击防护',
      intelIndustry: ['金融行业'],
      action: '监控',
      description: '防止跨站脚本攻击',
      priority: 2,
    },
    {
      key: '3',
      id: '3',
      policyId: policyId || '',
      assetGroup: '测试环境资产组',
      ruleName: '暴力破解防护',
      intelIndustry: ['通用'],
      action: '阻断',
      description: '防止暴力破解攻击',
      priority: 1,
    },
    {
      key: '4',
      id: '4',
      policyId: policyId || '',
      assetGroup: 'DMZ区资产组',
      ruleName: 'DDoS防护',
      intelIndustry: ['通用', '政府机关'],
      action: '阻断',
      description: '防止DDoS攻击',
      priority: 1,
    },
    {
      key: '5',
      id: '5',
      policyId: policyId || '',
      assetGroup: 'DMZ区资产组',
      ruleName: 'Web漏洞扫描防护',
      intelIndustry: ['互联网'],
      action: '监控',
      description: '防止Web漏洞扫描',
      priority: 2,
    },
  ]);

  const showDrawer = (rule?: PolicyRule) => {
    if (rule) {
      // 从 dataSource 中获取最新的数据
      const latestRule = dataSource.find(item => item.key === rule.key);
      setEditingRule(latestRule || rule);
      form.setFieldsValue(latestRule || rule);
    } else {
      setEditingRule(null);
      form.resetFields();
    }
    setIsDrawerVisible(true);
  };

  const handleOk = () => {
    form.validateFields().then((values) => {
      if (editingRule) {
        // 编辑规则
        const newDataSource = dataSource.map(item =>
          item.key === editingRule.key
            ? { ...item, ...values }
            : item
        );
        setDataSource(newDataSource);
        message.success('编辑成功');
      } else {
        // 新增规则
        // 计算同一资产组内的优先级
        const rulesInSameGroup = dataSource.filter(item => item.assetGroup === values.assetGroup);
        const newPriority = rulesInSameGroup.length + 1;

        const newRule: PolicyRule = {
          key: `${Date.now()}`,
          id: `${Date.now()}`,
          policyId: policyId || '',
          priority: newPriority,
          ...values,
        };

        setDataSource([...dataSource, newRule]);
        message.success('添加成功');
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
    const newDataSource = dataSource.filter(item => item.key !== record.key);
    setDataSource(newDataSource);
    message.success('删除成功');
  };

  const handleCopy = (record: PolicyRule) => {
    const newRule: PolicyRule = {
      ...record,
      key: `${record.key}-copy-${Date.now()}`,
      id: `${record.id}-copy-${Date.now()}`,
      ruleName: `${record.ruleName}(副本)`,
    };
    setDataSource([...dataSource, newRule]);
    message.success('复制成功');
  };

  // 上移规则
  const handleMoveUp = (record: PolicyRule) => {
    setDataSource((prevData) => {
      // 按资产组和优先级排序数据
      const sortedData = [...prevData].sort((a, b) => {
        if (a.assetGroup !== b.assetGroup) {
          return a.assetGroup.localeCompare(b.assetGroup);
        }
        return (a.priority || 0) - (b.priority || 0);
      });

      // 找出同一资产组内的所有规则
      const sameGroupRules = sortedData.filter(item => item.assetGroup === record.assetGroup);
      const currentIndex = sameGroupRules.findIndex((item) => item.key === record.key);

      // 如果找到了该规则且不是第一个
      if (currentIndex > 0) {
        // 交换当前项和上一项
        [sameGroupRules[currentIndex - 1], sameGroupRules[currentIndex]] =
          [sameGroupRules[currentIndex], sameGroupRules[currentIndex - 1]];

        // 重新分配优先级
        sameGroupRules.forEach((rule, index) => {
          rule.priority = index + 1;
        });

        // 合并回完整数据
        const otherGroupRules = sortedData.filter(item => item.assetGroup !== record.assetGroup);
        return [...otherGroupRules, ...sameGroupRules].sort((a, b) => {
          if (a.assetGroup !== b.assetGroup) {
            return a.assetGroup.localeCompare(b.assetGroup);
          }
          return (a.priority || 0) - (b.priority || 0);
        });
      }
      return prevData;
    });
  };

  // 下移规则
  const handleMoveDown = (record: PolicyRule) => {
    setDataSource((prevData) => {
      // 按资产组和优先级排序数据
      const sortedData = [...prevData].sort((a, b) => {
        if (a.assetGroup !== b.assetGroup) {
          return a.assetGroup.localeCompare(b.assetGroup);
        }
        return (a.priority || 0) - (b.priority || 0);
      });

      // 找出同一资产组内的所有规则
      const sameGroupRules = sortedData.filter(item => item.assetGroup === record.assetGroup);
      const currentIndex = sameGroupRules.findIndex((item) => item.key === record.key);

      // 如果找到了该规则且不是最后一个
      if (currentIndex !== -1 && currentIndex < sameGroupRules.length - 1) {
        // 交换当前项和下一项
        [sameGroupRules[currentIndex], sameGroupRules[currentIndex + 1]] =
          [sameGroupRules[currentIndex + 1], sameGroupRules[currentIndex]];

        // 重新分配优先级
        sameGroupRules.forEach((rule, index) => {
          rule.priority = index + 1;
        });

        // 合并回完整数据
        const otherGroupRules = sortedData.filter(item => item.assetGroup !== record.assetGroup);
        return [...otherGroupRules, ...sameGroupRules].sort((a, b) => {
          if (a.assetGroup !== b.assetGroup) {
            return a.assetGroup.localeCompare(b.assetGroup);
          }
          return (a.priority || 0) - (b.priority || 0);
        });
      }
      return prevData;
    });
  };

  // 计算排序后的数据：先按资产组排序，再按优先级排序
  const sortedDataSource = useMemo(() => {
    return [...dataSource].sort((a, b) => {
      if (a.assetGroup !== b.assetGroup) {
        return a.assetGroup.localeCompare(b.assetGroup);
      }
      return (a.priority || 0) - (b.priority || 0);
    });
  }, [dataSource]);

  const columns: TableColumnsType<PolicyRule> = [
    {
      title: '防护资产组',
      dataIndex: 'assetGroup',
      key: 'assetGroup',
      width: 200,
    },
    {
      title: '优先级',
      key: 'priority',
      width: 100,
      render: (_, record: PolicyRule) => {
        // 找出同一资产组内的所有规则（已排序）
        const sameGroupRules = sortedDataSource.filter(item => item.assetGroup === record.assetGroup);
        const currentIndex = sameGroupRules.findIndex(c => c.key === record.key);
        const isFirst = currentIndex === 0;
        const isLast = currentIndex === sameGroupRules.length - 1;

        return (
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0px' }}>
            <SwapRightOutlined
              style={{
                fontSize: '16px',
                color: '#1890ff',
                cursor: isFirst ? 'not-allowed' : 'pointer',
                opacity: isFirst ? 0.4 : 1,
                transform: 'rotate(-90deg)',
                marginRight: '-3px',
              }}
              onClick={() => !isFirst && handleMoveUp(record)}
            />
            <SwapRightOutlined
              style={{
                fontSize: '16px',
                color: '#1890ff',
                cursor: isLast ? 'not-allowed' : 'pointer',
                opacity: isLast ? 0.4 : 1,
                transform: 'rotate(90deg)',
                marginLeft: '-3px',
              }}
              onClick={() => !isLast && handleMoveDown(record)}
            />
          </div>
        );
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
      render: (action: string, record: PolicyRule) => {
        const handleActionChange = (value: string) => {
          setDataSource(prevData =>
            prevData.map(item =>
              item.key === record.key ? { ...item, action: value } : item
            )
          );
          message.success('处理动作已更新');
        };

        // 根据权限决定可选项
        const options = selectedPermissions.includes('policy_control')
          ? [
              { label: '阻断', value: '阻断' },
              { label: '监控', value: '监控' },
            ]
          : [
              { label: '监控', value: '监控' },
            ];

        return (
          <Select
            value={action}
            onChange={handleActionChange}
            options={options}
            size="small"
            style={{ width: 90 }}
            onClick={(e) => e.stopPropagation()}
          />
        );
      },
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'action',
      width: 240,
      render: (_, record) => (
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
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (selectedKeys: React.Key[]) => {
      setSelectedRowKeys(selectedKeys);
    },
    columnWidth: 50,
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
            <Button icon={<DeleteOutlined />} onClick={() => setSelectedRowKeys([])}>
              清空{selectedRowKeys.length > 0 ? `(${selectedRowKeys.length})` : ''}
            </Button>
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

      <Table
        columns={columns}
        dataSource={sortedDataSource}
        rowKey="key"
        rowSelection={rowSelection}
        pagination={{
          total: sortedDataSource.length,
          pageSize: 10,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条规则`,
        }}
      />

      <Drawer
        title={editingRule ? "编辑规则" : "添加规则"}
        placement="right"
        onClose={handleCancel}
        open={isDrawerVisible}
        width={600}
        footer={
          <div style={{ textAlign: 'right' }}>
            <Space>
              <Button onClick={handleCancel}>取消</Button>
              <Button type="primary" onClick={handleOk}>确定</Button>
            </Space>
          </div>
        }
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
              options={assetGroupOptions}
            />
          </Form.Item>

          <Form.Item
            name="description"
          >
            <LabelInput
              label="描述"
              labelWidth={100}
              placeholder="请输入描述信息"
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

          <Form.Item name="intelCollisionStrategy" rules={[{ required: true, message: '请选择情报碰撞策略' }]}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>
                <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>
                情报碰撞策略
              </span>
              <Radio.Group style={{ flex: 1 }}>
                <Radio value="单IP">单IP</Radio>
                <Radio value="IP所在C段">IP所在C段</Radio>
              </Radio.Group>
            </div>
          </Form.Item>

          <Form.Item name="threatLevel" rules={[{ required: true, message: '请选择情报威胁等级' }]}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ minWidth: '100px' }}>
                <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>
                情报威胁等级
              </span>
              <Checkbox.Group style={{ flex: 1 }}>
                <Checkbox value="高危">高危</Checkbox>
                <Checkbox value="中危">中危</Checkbox>
                <Checkbox value="低危">低危</Checkbox>
              </Checkbox.Group>
            </div>
          </Form.Item>

          <Divider style={{ margin: '24px 0' }} />

          {/* 第三组：二次本地校准 */}
          <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
            二次本地校准
            <Tooltip title="开启可降低误报率，但会增加漏报率">
              <QuestionCircleOutlined style={{ marginLeft: 8, color: 'rgba(0, 0, 0, 0.45)' }} />
            </Tooltip>
          </Typography.Title>

          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            {/* 规则校准 - 根据权限控制 */}
            {selectedPermissions.includes('rule_detection') && (
              <Form.Item name="ruleCalibration" valuePropName="checked" style={{ flex: 1, marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span style={{ minWidth: '100px' }}>规则校准</span>
                  <Switch />
                </div>
              </Form.Item>
            )}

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
              <span style={{ minWidth: '100px' }}>
                <span style={{ color: '#ff4d4f', marginRight: '4px', fontFamily: 'SimSun, sans-serif' }}>*</span>
                处置动作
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
      </Drawer>
    </Card>
  );
};

export default AttackPolicyRules;
