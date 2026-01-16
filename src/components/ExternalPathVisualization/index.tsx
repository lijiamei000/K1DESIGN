import React from 'react';
import { Space, Typography, Tag, Descriptions, Tooltip } from 'antd';
import { StopOutlined, EyeOutlined } from '@ant-design/icons';
import styles from './style.module.less';

interface ExternalConnectionPathVisualProps {
  attackerInfo: {
    ip: string;
    dataExfiltration?: string;
    tags?: string[];
    intelTime?: string;
  };
  victimInfo: {
    ip: string;
    isForeign?: boolean;
    aptGroup?: string;
    survivalStatus?: string;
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
      return { icon: <StopOutlined />, color: 'cyan' };
    }
    return { icon: <EyeOutlined />, color: 'gold' };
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
          <div className={styles.infoWrapper}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="受控主机">
                <Typography.Text copyable>{attackerInfo.ip}</Typography.Text>
              </Descriptions.Item>
              {attackerInfo.dataExfiltration && (
                <Descriptions.Item label="数据外联流量">
                  {attackerInfo.dataExfiltration}
                </Descriptions.Item>
              )}
              {attackerInfo.tags && attackerInfo.tags.length > 0 && (
                <Descriptions.Item label="时间">
                  {attackerInfo.intelTime || '-'}
                </Descriptions.Item>
              )}
            </Descriptions>
          </div>
        </div>

        {/* 目的IP信息 */}
        <div className={styles.nodeSection} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <div className={`${styles.iconWrapper} ${styles.rightAlign}`}>
            <img src={iconMapping.attacker} alt="目的IP" className={styles.icon} />
          </div>
          <div className={styles.infoWrapper} style={{ width: '100%', paddingLeft: '120px' }}>
            {/* 使用 textAlign: left 覆盖可能的继承样式，并通过 flex 布局调整 Descriptions 内部对齐 */}
            <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
              <Descriptions.Item label="目的IP">
                <Typography.Text copyable>{victimInfo.ip}</Typography.Text>
              </Descriptions.Item>
              {victimInfo.aptGroup && (
                <Descriptions.Item label="APT组织">
                  {victimInfo.aptGroup}
                </Descriptions.Item>
              )}
              {victimInfo.survivalStatus && (
                <Descriptions.Item label="存活状态">
                  {victimInfo.survivalStatus}
                </Descriptions.Item>
              )}
            </Descriptions>
          </div>
        </div>
      </div>

      {/* 情报标签单独一行 */}
      {attackerInfo.tags && attackerInfo.tags.length > 0 && (
        <div style={{ marginTop: 12, padding: '0 20px' }}>
          <div style={{ marginBottom: 8 }}>
            <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px' }}>情报标签：</span>
          </div>
          <div style={{
            backgroundColor: '#fafafa',
            padding: '12px 16px',
            borderRadius: '4px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px'
          }}>
            {attackerInfo.tags.map((tag, index) => {
              const isHot = index < 3;
              return (
                <Tooltip title={isHot ? "热点标签" : "情报标签"} key={index}>
                  <Tag
                    color={isHot ? "magenta" : "geekblue"}
                    bordered={false}
                    style={{ margin: 0 }}
                  >
                    {tag}
                  </Tag>
                </Tooltip>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExternalConnectionPathVisual; 