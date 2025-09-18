import React from 'react';
import { Card, Form, Button, Space } from 'antd';
import LabelInput from '@/components/LabelInput';
import { SaveOutlined, UndoOutlined, ApiOutlined } from '@ant-design/icons';

const V01Config: React.FC = () => {
    const [form] = Form.useForm();

    const handleSave = (values: any) => {
        console.log('Form values:', values);
    };

    const handleReset = () => {
        form.resetFields();
    };

    const handleTest = () => {
        // Test logic here
        console.log('Test clicked');
    };

    return (
        <div>
            <Card>
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSave}
                    style={{ width: '40%', minWidth: '400px', margin: '0 auto' }}
                >
                    <Form.Item
                        name="v01Address"
                        rules={[{ required: true, message: '请输入V01访问地址' }]}
                    >
                        <LabelInput
                            label="V01访问地址"
                            placeholder="请输入V01访问地址"
                            required
                        />
                    </Form.Item>

                    <Form.Item
                        name="appKey"
                        rules={[{ required: true, message: '请输入APPKEY' }]}
                    >
                        <LabelInput
                            label="APPKEY"
                            placeholder="请输入APPKEY"
                            required
                        />
                    </Form.Item>

                    <Form.Item
                        name="appSecret"
                        rules={[{ required: true, message: '请输入APPSECRET' }]}
                    >
                        <LabelInput
                            label="APPSECRET"
                            placeholder="请输入APPSECRET"
                            required
                        />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                                保存
                            </Button>
                            <Button onClick={handleReset} icon={<UndoOutlined />}>
                                重置
                            </Button>
                            <Button onClick={handleTest} icon={<ApiOutlined />}>
                                测试KV联动通道
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Card>
        </div>
    );
};

export default V01Config;
