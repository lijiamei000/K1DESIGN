import React from 'react';
import { Form, Input, Button, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import CryptoJS from 'crypto-js';

const USERNAME = 'admin';
const PASSWORD_HASH = '1dbfdf7df63193499933ab1852a2c734cda70b6bcd8b2d7d4a78fd8b8d4d1998'; // SHA256 for "WebRAY@123"

const Login: React.FC = () => {
  const navigate = useNavigate();

  const onFinish = (values: any) => {
    const { username, password } = values;
    const hashedPassword = CryptoJS.SHA256(password).toString(CryptoJS.enc.Hex);

    if (username === USERNAME && hashedPassword === PASSWORD_HASH) {
      message.success('登录成功!');
      sessionStorage.setItem('isLoggedIn', 'true');
      navigate('/');
    } else {
      message.error('用户名或密码错误!');
    }
  };

  // CSS extracted and adapted from Ant Design Pro
  const antProLoginStyles = `
    .ant-pro-login-container {
      display: flex;
      flex-direction: column;
      height: 100vh;
      overflow: auto;
      background: #f0f2f5;
      background-image: url('https://gw.alipayobjects.com/zos/rmsportal/TVYTbAXWheQpRcWDaDMu.svg');
      background-repeat: no-repeat;
      background-position: center 110px;
      background-size: 100%;
    }
    .ant-pro-login-content {
      padding: 32px 0;
      flex: 1;
    }
    .ant-pro-login-top {
      text-align: center;
    }
    .ant-pro-login-header {
      height: 44px;
      line-height: 44px;
    }
    .ant-pro-login-logo {
      height: 44px;
      vertical-align: top;
      margin-right: 16px;
    }
    .ant-pro-login-title {
      font-size: 33px;
      color: rgba(0, 0, 0, .85);
      font-family: 'Myriad Pro', 'Helvetica Neue', Arial, Helvetica, sans-serif;
      font-weight: 600;
      position: relative;
      top: 2px;
    }
    .ant-pro-login-desc {
      font-size: 14px;
      color: rgba(0, 0, 0, .45);
      margin-top: 12px;
      margin-bottom: 40px;
    }
    .ant-pro-login-main {
      width: 368px;
      margin: 0 auto;
    }
    .ant-pro-login-main .ant-form-item {
      margin-bottom: 24px;
    }
    .ant-pro-login-main .ant-input-affix-wrapper {
       font-size: 16px;
       padding: 8px 11px;
    }
    .ant-pro-login-main .ant-input-affix-wrapper .ant-input {
        font-size: 16px;
    }
    .ant-pro-login-main button {
        height: 42px;
        font-size: 16px;
    }
    .ant-pro-login-footer {
      position: absolute;
      width: 100%;
      bottom: 0;
      padding: 0 16px;
      margin: 48px 0 24px 0;
      text-align: center;
      color: rgba(0, 0, 0, .45);
      font-size: 14px;
    }
  `;

  return (
    <>
      <style>{antProLoginStyles}</style>
      <div className="ant-pro-login-container">
        <div className="ant-pro-login-content">
          <div className="ant-pro-login-top">
            <div className="ant-pro-login-header">
              <span className="ant-pro-login-title">原型设计-使用无痕方式访问</span>

            </div>
            <div className="ant-pro-login-desc"></div>
          </div>
          <div className="ant-pro-login-main">
            <Form name="login" onFinish={onFinish} autoComplete="off">
              <Form.Item name="username" rules={[{ required: true, message: '请输入用户名!' }]}>
                <Input prefix={<UserOutlined />} placeholder="用户名" />
              </Form.Item>
              <Form.Item name="password" rules={[{ required: true, message: '请输入密码!' }]}>
                <Input.Password prefix={<LockOutlined />} placeholder="密码" />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" style={{ width: '100%' }}>
                  登 录
                </Button>
              </Form.Item>
            </Form>
          </div>
        </div>
        <div className="ant-pro-login-footer">
          Copyright © 2026 DESIGN. All Rights Reserved.
        </div>
      </div>
    </>
  );
};

export default Login;