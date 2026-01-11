import React from 'react';
import { Space, Typography, Tag } from 'antd';
import { StopOutlined, EyeOutlined } from '@ant-design/icons';
import styles from './style.module.less';

interface ExternalConnectionPathVisualProps {
  attackerInfo: {
    ip: string;
  };
  victimInfo: {
    ip: string;
    isForeign?: boolean;
  };
  action?: string;
}

const ExternalConnectionPathVisual: React.FC<ExternalConnectionPathVisualProps> = ({
  attackerInfo,
  victimInfo,
  action
}) => {
  const iconMapping = {
    attacker: '/images/attack.png',
    device: '/images/device.png',
    victim: '/images/victim.png'
  };

  const getActionConfig = (act?: string) => {
    if (act === '阻断') {
      return { icon: <StopOutlined />, color: 'red' };
    }
    return { icon: <EyeOutlined />, color: 'orange' };
  };

  const { icon, color } = getActionConfig(action);

  return (
    <div className={styles.pathWrapper}>
      <div className={styles.pathContainer}>
        <div className={styles.lineLayer}>
          <div className={styles.redLine} />
          <div className={styles.protocolInfo}>
            <Tag color={color}>
              <Space>
                {icon}
                {action || '监控'}
              </Space>
            </Tag>
          </div>
        </div>

        {/* 受控主机信息 */}
        <div className={styles.nodeSection}>
          <div className={styles.iconWrapper}>
            <img src={iconMapping.victim} alt="受控主机" className={styles.icon} />
          </div>
          <div>
            <Space>
              <Typography.Text type="secondary">受控主机：</Typography.Text>
              <Typography.Text copyable style={{ fontSize: '14px' }}>
                {attackerInfo.ip}
              </Typography.Text>
            </Space>
          </div>
        </div>

        {/* 目的IP信息 */}
        <div className={`${styles.nodeSection} ${styles.rightAlign}`}>
          <div className={`${styles.iconWrapper} ${styles.rightAlign}`}>
            <img src={iconMapping.attacker} alt="目的IP" className={styles.icon} />
          </div>
          <div>
            <Space>
              <Typography.Text type="secondary">目的IP：</Typography.Text>
              <Typography.Text copyable style={{ fontSize: '14px' }}>
                {victimInfo.ip}
              </Typography.Text>
            </Space>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExternalConnectionPathVisual; 