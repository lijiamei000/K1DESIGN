import React from 'react';
import { Space, Typography, Tag } from 'antd';
import styles from './style.module.less';

interface ExternalConnectionPathVisualProps {
  attackerInfo: {
    ip: string;
  };
  victimInfo: {
    ip: string;
    isForeign?: boolean;
  };
  protocol: string;
  url: string;
  method?: string;
  statusCode?: number;
  onDownloadPcap?: () => void;
  intelHitSource?: string; // 情报命中来源：本地命中 或 云端命中
  externalDomain?: string; // 外联域名/URL
}

const ExternalConnectionPathVisual: React.FC<ExternalConnectionPathVisualProps> = ({
  attackerInfo,
  victimInfo,
  protocol,
  url,
  method,
  statusCode,
  onDownloadPcap,
  intelHitSource,
  externalDomain
}) => {
  const getProtocolColor = (protocol: string) => {
    const colors: Record<string, string> = {
      'HTTP': 'blue',
      'HTTPS': 'green',
      'DNS': 'purple',
      'TLS': 'orange',
      'TCP': 'default',
      'UDP': 'default'
    };
    return colors[protocol.toUpperCase()] || 'default';
  };

  const iconMapping = {
    attacker: '/images/attack.png',
    device: '/images/device.png',
    victim: '/images/victim.png'
  };

  const isTransportLayer = (protocol: string) => {
    return ['TCP', 'UDP'].includes(protocol.toUpperCase());
  };

  return (
    <div className={styles.pathWrapper}>
      <div className={styles.pathContainer}>
        <div className={styles.lineLayer}>
          <div className={styles.redLine} />
          <div className={styles.protocolInfo}>
            {intelHitSource && (
              <Tag
                bordered={false}
                color={intelHitSource === '本地命中' ? 'lime' : 'geekblue'}
                style={{ position: 'absolute', top: -44, left: '50%', transform: 'translateX(-50%) translateX(-4px)' }}
              >
                {intelHitSource}
              </Tag>
            )}
            <Tag
              color={getProtocolColor(protocol)}
              className={styles.protocolTag}
            >
              {protocol.toUpperCase()}
            </Tag>
            {!isTransportLayer(protocol) && (
              <div className={styles.urlSection}>
                {!['DNS', 'TCP', 'UDP'].includes(protocol.toUpperCase()) && method && (
                  <Tag color="cyan">
                    {method}
                  </Tag>
                )}
                <Typography.Text
                  copyable={{ tooltips: false }}
                  className={styles.urlText}
                  style={{ margin: '0 4px' }}
                >
                  {url || '-'}
                </Typography.Text>
                {!['DNS', 'TCP', 'UDP'].includes(protocol.toUpperCase()) && statusCode && (
                  <Tag
                    color={
                      statusCode < 300 ? 'success' :
                        statusCode < 400 ? 'warning' :
                          'error'
                    }
                  >
                    {statusCode}
                  </Tag>
                )}
              </div>
            )}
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

        {/* 中间下载按钮 */}
        {!isTransportLayer(protocol) && (
          <div className={styles.centerSection}>
            <Typography.Link
              className={styles.downloadLink}
              onClick={onDownloadPcap}
            >
              下载PCAP包
            </Typography.Link>
          </div>
        )}

        {/* 目的IP信息 */}
        <div className={`${styles.nodeSection} ${styles.rightAlign}`}>
          <div className={`${styles.iconWrapper} ${styles.rightAlign}`}>
            <img src={iconMapping.attacker} alt="目的IP" className={styles.icon} />
          </div>
          <div>
            <Space>
              <Typography.Text type="secondary">
                {protocol.toUpperCase() === 'UDP' ? '外联域名/URL：' : '目的IP：'}
              </Typography.Text>
              <Typography.Text copyable style={{ fontSize: '14px' }}>
                {protocol.toUpperCase() === 'UDP' && externalDomain ? externalDomain : victimInfo.ip}
              </Typography.Text>
            </Space>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExternalConnectionPathVisual; 