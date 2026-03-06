import React from 'react';
import { Space, Typography, Tag, Descriptions, Tooltip } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import styles from './style.module.less';
import { US, CN, GB, FR, DE } from 'country-flag-icons/react/3x2';
import { RiAedFill, RiFocus2Line, RiProhibited2Line, RiQuestionLine } from '@remixicon/react';

interface ExternalPathVisualizationProps {
    controlledHostInfo: {
        ip: string;
        assetGroup?: string;
        dataExfiltration?: string;
        lastExternalTime?: string;
        firstExternalTime?: string;
    };
    threatInfo: {
        threatType: string;
        alertLevel?: '线索' | '事件';
        alertGrade?: '高' | '中' | '低';
        hitType?: string;
        successCount?: number;
        attemptCount?: number;
    };
    externalTargetInfo: {
        target: string;
        survivalStatus?: string;
        location?: string;
        action?: string;
        aptGroup?: string;
    };
    tags?: string[];
    variant?: 'default' | 'localAlert';
}

const ExternalPathVisualization: React.FC<ExternalPathVisualizationProps> = ({
    controlledHostInfo,
    threatInfo,
    externalTargetInfo,
    tags,
    variant = 'default'
}) => {
    const iconMapping = {
        attacker: '/images/attack.png',
        device: '/images/device.png',
        victim: '/images/victim.png'
    };

    const getFlagComponent = (location?: string) => {
        if (!location) return null;
        const country = location.split('|')[0].trim();
        const componentMap: { [key: string]: any } = {
            '美国': US,
            '中国': CN,
            '英国': GB,
            '法国': FR,
            '德国': DE,
        };
        return componentMap[country];
    };

    const levelConfig = {
        '高': { color: '#f5222d', label: '高' },
        '中': { color: '#faad14', label: '中' },
        '低': { color: '#52c41a', label: '低' },
    };

    const isLocalAlert = variant === 'localAlert';

    return (
        <div className={styles.externalPathWrapper}>
            <div className={styles.pathContainer}>
                {/* 连线层 */}
                <div className={styles.lineLayer}>
                    {/* 第一段连线 */}
                    <div className={styles.blueLine} />
                    {/* 第二段连线 */}
                    <div className={styles.redLine} />
                </div>

                {/* 第一列：受控主机信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.victim} alt="受控主机" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper}>
                        <Descriptions column={1} size="small">
                            <Descriptions.Item label="受控主机">
                                <Typography.Text copyable>{controlledHostInfo.ip}</Typography.Text>
                            </Descriptions.Item>
                            {controlledHostInfo.assetGroup && (
                                <Descriptions.Item label="防护资产组">
                                    {controlledHostInfo.assetGroup}
                                </Descriptions.Item>
                            )}
                            {controlledHostInfo.dataExfiltration && (
                                <Descriptions.Item label="数据外联流量">
                                    {controlledHostInfo.dataExfiltration}
                                </Descriptions.Item>
                            )}
                            {controlledHostInfo.firstExternalTime && (
                                <Descriptions.Item label={isLocalAlert ? '外联时间' : '首次外联时间'}>
                                    {controlledHostInfo.firstExternalTime}
                                </Descriptions.Item>
                            )}
                        </Descriptions>
                    </div>
                </div>

                {/* 第二列：威胁信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.device} alt="威胁信息" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper} style={{ marginLeft: '10px' }}>
                        <Descriptions column={1} size="small">
                            {threatInfo.alertGrade && (
                                <Descriptions.Item label={isLocalAlert ? '威胁等级' : '风险级别'}>
                                    {(() => {
                                        if (isLocalAlert) {
                                            const tagConfig: Record<string, { color: string; label: string }> = {
                                                '高': { color: 'red', label: '高危' },
                                                '中': { color: 'orange', label: '中危' },
                                                '低': { color: 'green', label: '低危' },
                                            };
                                            const config = tagConfig[threatInfo.alertGrade] || tagConfig['低'];
                                            return <Tag color={config.color} bordered={false}>{config.label}</Tag>;
                                        }
                                        const config = levelConfig[threatInfo.alertGrade as keyof typeof levelConfig] || levelConfig['低'];
                                        return (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <RiAedFill size={20} color={config.color} />
                                                <span style={{ color: config.color }}>{config.label}</span>
                                            </div>
                                        );
                                    })()}
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="外联结果">
                                {(() => {
                                    if (threatInfo.alertGrade === '高') {
                                        return (
                                            <Tag color="magenta" bordered={false} icon={<RiFocus2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                失陷
                                            </Tag>
                                        );
                                    } else if (threatInfo.alertGrade === '中') {
                                        return (
                                            <Tag color="cyan" bordered={false} icon={<RiProhibited2Line size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                尝试
                                            </Tag>
                                        );
                                    } else {
                                        return (
                                            <Tag color="default" bordered={false} icon={<RiQuestionLine size={14} style={{ verticalAlign: 'middle', marginRight: 4, marginTop: -1 }} />}>
                                                未知
                                            </Tag>
                                        );
                                    }
                                })()}
                            </Descriptions.Item>
                            {isLocalAlert ? (
                                <>
                                    {externalTargetInfo.action && (
                                        <Descriptions.Item label="处理动作">
                                            {externalTargetInfo.action}
                                        </Descriptions.Item>
                                    )}
                                    {threatInfo.hitType && (
                                        <Descriptions.Item label="命中类型">
                                            {threatInfo.hitType}
                                        </Descriptions.Item>
                                    )}
                                </>
                            ) : (
                                <>
                                    {threatInfo.hitType && (
                                        <Descriptions.Item label="命中类型">
                                            {threatInfo.hitType}
                                        </Descriptions.Item>
                                    )}
                                    {controlledHostInfo.lastExternalTime && (
                                        <Descriptions.Item label="最近外联时间">
                                            {controlledHostInfo.lastExternalTime}
                                        </Descriptions.Item>
                                    )}
                                </>
                            )}
                        </Descriptions>
                    </div>
                </div>

                {/* 第三列：外联目标信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.attacker} alt="外联目标" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper}>
                        <Descriptions column={1} size="small">
                            <Descriptions.Item label="外联目标">
                                <Space>
                                    <Typography.Text copyable>{externalTargetInfo.target}</Typography.Text>
                                    <Tooltip title="对外联目标进行溯源">
                                        <SearchOutlined style={{ color: '#1890ff', fontSize: '14px', cursor: 'pointer' }} />
                                    </Tooltip>
                                </Space>
                            </Descriptions.Item>
                            {externalTargetInfo.survivalStatus && (
                                <Descriptions.Item label="存活状态">
                                    {externalTargetInfo.survivalStatus}
                                </Descriptions.Item>
                            )}
                            {externalTargetInfo.location && (
                                <Descriptions.Item label="归属地">
                                    <Space>
                                        {(() => {
                                            const FlagComponent = getFlagComponent(externalTargetInfo.location);
                                            return FlagComponent && <FlagComponent style={{ width: 16 }} />;
                                        })()}
                                        {externalTargetInfo.location}
                                    </Space>
                                </Descriptions.Item>
                            )}
                            {externalTargetInfo.aptGroup && (
                                <Descriptions.Item label="APT组织">
                                    {externalTargetInfo.aptGroup}
                                </Descriptions.Item>
                            )}
                        </Descriptions>
                    </div>
                </div>
            </div>

            {/* 命中厂商单独一行 */}
            <div style={{ marginTop: 12, padding: '0 20px' }}>
                <div style={{ marginBottom: 8 }}>
                    <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px' }}>命中厂商：</span>
                </div>
                <div style={{
                    backgroundColor: '#fafafa',
                    padding: '12px 16px',
                    borderRadius: '4px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px'
                }}>
                    {/* SVG 渐变定义 */}
                    <svg width="0" height="0" style={{ position: 'absolute' }}>
                        <defs>
                            <linearGradient id="fireGradientPath" x1="0%" y1="100%" x2="0%" y2="0%">
                                <stop offset="0%" stopColor="#FF4500" />
                                <stop offset="50%" stopColor="#FF6347" />
                                <stop offset="100%" stopColor="#FFD700" />
                            </linearGradient>
                        </defs>
                    </svg>
                    {['奇安信', '腾讯', '360', '阿里云', '华为', '绿盟', '知道创宇'].map((vendor, index) => (
                        <Tag
                            key={index}
                            bordered={false}
                            style={{ margin: 0, backgroundColor: '#f5f5f5' }}
                        >
                            <span style={{ verticalAlign: 'middle' }}>{vendor}</span>
                        </Tag>
                    ))}
                </div>
            </div>

            {/* 情报标签单独一行 */}
            {tags && tags.length > 0 && (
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
                        {tags.map((tag, index) => (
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

            {!isLocalAlert && (
                <div style={{ marginTop: 14, padding: '0 20px' }}>
                    <div style={{ marginBottom: 8 }}>
                        <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px' }}>告警分析：</span>
                    </div>
                    <div style={{
                        padding: '12px 16px',
                        background: '#fafafa',
                        borderRadius: '4px'
                    }}>
                        <Typography.Paragraph style={{ marginBottom: '8px' }}>
                            <Typography.Text strong>{externalTargetInfo.target}</Typography.Text> 根据情报显示，近期有多家如<Typography.Text strong> 中***团、华***司 </Typography.Text>等单位组织对该目标发生过外联行为，常见的外联类型包括但不限于<Typography.Text strong> 远控木马、勒索软件 </Typography.Text>等，此外联目标偏好的行业包括<Typography.Text strong> 金融、能源 </Typography.Text>等，历史上关联过<Typography.Text strong> {externalTargetInfo.aptGroup || '摩诃草'} </Typography.Text>组织。
                        </Typography.Paragraph>
                        <Typography.Paragraph style={{ marginBottom: '8px' }}>
                            在本次外联链路中，共计外联<Typography.Text strong> 143次</Typography.Text> ，其中尝试行为<Typography.Text strong> 34次 </Typography.Text>，未知行为<Typography.Text strong> 76次 </Typography.Text>，失陷外联<Typography.Text strong> 33次 </Typography.Text>。
                        </Typography.Paragraph>
                        <Typography.Paragraph style={{ marginBottom: 0 }}>
                            我方资产共计对此目标外联<Typography.Text strong style={{ color: '#ff4d4f' }}> 156 </Typography.Text>次，其外联类型包括<Typography.Text strong> 僵尸网络、矿池 </Typography.Text>等。均被<Typography.Text strong style={{ color: '#ff4d4f' }}> K01发现并证实 </Typography.Text>，且提供相关的证据链信息。
                        </Typography.Paragraph>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExternalPathVisualization;
