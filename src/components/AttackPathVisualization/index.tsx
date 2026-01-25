import React from 'react';
import { Space, Typography, Tag, Descriptions, Tooltip } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import styles from './style.module.less';
import { US, CN, GB, FR, DE } from 'country-flag-icons/react/3x2';
import { RiAedFill } from '@remixicon/react';

interface AttackPathVisualProps {
    attackerInfo: {
        ip: string;
        location: string;
        firstAttackTime?: string;
    };
    deviceInfo: {
        intelType: string;
        intelSource: string;
        lastAttackTime?: string;
        localCalibration?: {
            status: string;
            result: string;
            time: string;
        };
    };
    victimInfo: {
        ip: string;
        assetGroup: string;
    };
    threatLevel: string;
    action: string;
    alertLevel?: string;
    onAddToBlacklist?: (ip: string) => void;
    onAddToWhitelist?: (ip: string) => void;
}

const AttackPathVisual: React.FC<AttackPathVisualProps> = ({
    attackerInfo,
    deviceInfo,
    victimInfo,
    threatLevel,
    action,
    alertLevel,
    onAddToBlacklist,
    onAddToWhitelist
}) => {
    const getThreatLevelColor = (level: string) => {
        if (level.includes('高')) return 'red';
        if (level.includes('中')) return 'orange';
        if (level.includes('低')) return 'green';
        return 'blue';
    };

    const iconMapping = {
        attacker: '/images/attack.png',
        device: '/images/device.png',
        victim: '/images/victim.png'
    };

    const getFlagComponent = (location: string) => {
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
        '高危': { color: '#f5222d', label: '高' },
        '中危': { color: '#faad14', label: '中' },
        '低危': { color: '#52c41a', label: '低' },
    };

    return (
        <div className={styles.attackPathWrapper}>
            <div className={styles.pathContainer}>
                {/* 连线层 */}
                <div className={styles.lineLayer}>
                    {/* 第一段连线 */}
                    <div className={styles.blueLine} />
                    {/* 第二段连线 */}
                    <div className={styles.redLine} />
                </div>

                {/* 攻击者信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.attacker} alt="攻击者" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper}>
                        <Descriptions column={1} size="small">
                            <Descriptions.Item label="攻击IP">
                                <Space>
                                    <Typography.Text copyable>{attackerInfo.ip}</Typography.Text>
                                    <Typography.Link
                                        onClick={() => onAddToBlacklist?.(attackerInfo.ip)}
                                        style={{ fontSize: '14px' }}
                                    >
                                        加黑
                                    </Typography.Link>
                                    <Typography.Link
                                        onClick={() => onAddToWhitelist?.(attackerInfo.ip)}
                                        style={{ fontSize: '14px' }}
                                    >
                                        加白
                                    </Typography.Link>
                                    <Tooltip title="对攻击IP进行溯源">
                                        <SearchOutlined style={{ color: '#1890ff', fontSize: '14px', cursor: 'pointer' }} />
                                    </Tooltip>
                                </Space>
                            </Descriptions.Item>
                            <Descriptions.Item label="威胁等级">
                                <Tag bordered={false} color={getThreatLevelColor(threatLevel)}>{threatLevel}</Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="归属地">
                                <Space>
                                    {(() => {
                                        const FlagComponent = getFlagComponent(attackerInfo.location);
                                        return FlagComponent && <FlagComponent style={{ width: 16 }} />;
                                    })()}
                                    {attackerInfo.location}
                                </Space>
                            </Descriptions.Item>
                            {attackerInfo.firstAttackTime && (
                                <Descriptions.Item label="首次攻击时间">
                                    {attackerInfo.firstAttackTime}
                                </Descriptions.Item>
                            )}
                        </Descriptions>
                    </div>
                </div>

                {/* 设备信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.device} alt="设备" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper} style={{ marginLeft: 20 }}>
                        <Descriptions column={1} size="small">
                            <Descriptions.Item label="威胁类型">{deviceInfo.intelType}</Descriptions.Item>
                            <Descriptions.Item label="处理动作">{action}</Descriptions.Item>
                            <Descriptions.Item label="命中情报源">{deviceInfo.intelSource}</Descriptions.Item>
                            {deviceInfo.lastAttackTime && (
                                <Descriptions.Item label="最近攻击时间">
                                    {deviceInfo.lastAttackTime}
                                </Descriptions.Item>
                            )}
                            {deviceInfo.localCalibration && (
                                <>
                                    <Descriptions.Item label="二次本地校准状态">
                                        <Tag color={deviceInfo.localCalibration.status === '已完成' ? 'success' : 'processing'}>
                                            {deviceInfo.localCalibration.status}
                                        </Tag>
                                    </Descriptions.Item>
                                    <Descriptions.Item label="校准结果">
                                        <Tag color={deviceInfo.localCalibration.result === '确认为威胁' ? 'error' : 'success'}>
                                            {deviceInfo.localCalibration.result}
                                        </Tag>
                                    </Descriptions.Item>
                                    <Descriptions.Item label="校准时间">
                                        {deviceInfo.localCalibration.time}
                                    </Descriptions.Item>
                                </>
                            )}
                        </Descriptions>
                    </div>
                </div>

                {/* 被攻击者信息 */}
                <div className={styles.nodeSection}>
                    <div className={styles.iconWrapper}>
                        <img src={iconMapping.victim} alt="被攻击者" className={styles.icon} />
                    </div>
                    <div className={styles.infoWrapper} style={{ marginLeft: 20 }}>
                        <Descriptions column={1} size="small">
                            <Descriptions.Item label="被攻击IP">
                                <Typography.Text copyable>{victimInfo.ip}</Typography.Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="所属资产组">{victimInfo.assetGroup}</Descriptions.Item>
                            <Descriptions.Item label="告警分类">
                                <Tag color="geekblue" bordered={false}>{alertLevel || '未知'}</Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="告警分级">
                                {(() => {
                                    const config = levelConfig[threatLevel as keyof typeof levelConfig] || levelConfig['低危'];
                                    return (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <RiAedFill size={20} color={config.color} />
                                            <span style={{ color: config.color }}>{config.label}</span>
                                        </div>
                                    );
                                })()}
                            </Descriptions.Item>
                        </Descriptions>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AttackPathVisual; 