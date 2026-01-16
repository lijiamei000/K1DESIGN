import React from 'react';
import { Typography, Tag, Descriptions } from 'antd';
import styles from './style.module.less';

interface ExternalConnectionPathVisualProps {
  attackerInfo: {
    ip: string;
    dataExfiltration?: string;
    tags?: string[];
    intelTime?: string;
    threatLevel?: '高危' | '中危' | '低危';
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

  const getThreatLevelColor = (level?: string) => {
    if (level === '高危') return 'red';
    if (level === '中危') return 'orange';
    if (level === '低危') return 'green';
    return 'blue';
  };

  return (
    <div className={styles.pathWrapper}>
      <div className={styles.pathContainer}>
        <div className={styles.lineLayer}>
          <div className={styles.redLine} />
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
              <Descriptions.Item label="威胁等级">
                <Tag color={getThreatLevelColor(attackerInfo.threatLevel)}>
                  {attackerInfo.threatLevel || '中危'}
                </Tag>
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
            <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
              <Descriptions.Item label="目的IP">
                <Typography.Text copyable>{victimInfo.ip}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="处理动作">{action || '监控'}</Descriptions.Item>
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
            {attackerInfo.tags.map((tag, index) => (
              <Tag
                key={index}
                color="geekblue"
                bordered={false}
                style={{ margin: 0 }}
              >
                {tag}
              </Tag>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExternalConnectionPathVisual; 