import React, { useState } from 'react';

interface AttackPortraitGraphProps {
    ipAddress: string;
    data: {
        target: Array<{ id: string; name: string; count: number }>;
        method: Array<{ id: string; name: string; count: number }>;
        industry: Array<{ id: string; name: string; count: number }>;
        port: Array<{ id: string; name: string; count: number }>;
    };
}

const AttackPortraitGraph: React.FC<AttackPortraitGraphProps> = ({ ipAddress, data }) => {
    const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

    const nodeConfigs = [
        {
            id: 'target',
            label: '攻击目标',
            icon: '/images/mubiao.png',
            color: '#0D75D6',
            borderColor: '#0D75D6',
            bgColor: '#E0F4FB',
            data: data.target,
        },
        {
            id: 'method',
            label: '攻击手法',
            icon: '/images/shoufa.png',
            color: '#2DA172',
            borderColor: '#2DA172',
            bgColor: '#DFF6E6',
            data: data.method,
        },
        {
            id: 'industry',
            label: '攻击行业',
            icon: '/images/hangye.png',
            color: '#F08422',
            borderColor: '#F08422',
            bgColor: '#FBF0DE',
            data: data.industry,
        },
        {
            id: 'port',
            label: '攻击端口',
            icon: '/images/duankou.png',
            color: '#C54041',
            borderColor: '#C54041',
            bgColor: '#FCDEDC',
            data: data.port,
        },
    ];

    const toggleNode = (nodeId: string) => {
        setExpandedNodes((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(nodeId)) {
                newSet.delete(nodeId);
            } else {
                newSet.add(nodeId);
            }
            return newSet;
        });
    };

    return (
        <div
            style={{
                width: '100%',
                height: '600px',
                background: '#fafafa',
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'auto',
                padding: '40px 20px',
            }}
        >
            {/* IP 节点 */}
            <div
                style={{
                    width: '280px',
                    padding: '20px',
                    backgroundColor: '#fff',
                    border: '2px solid #d9d9d9',
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    marginBottom: '60px',
                    textAlign: 'center',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '12px' }}>
                    <img src="/images/eyi.png" alt="" style={{ width: '32px', height: '32px' }} />
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{ipAddress}</div>
                </div>
                <div style={{ fontSize: '12px', color: '#ff4d4f', fontWeight: 500 }}>威胁等级: 高危</div>
            </div>

            {/* 连接线区域 */}
            <svg
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                    zIndex: 0,
                }}
            >
                {/* IP 到四个主节点的连接线 */}
                {nodeConfigs.map((_, index) => (
                    <line
                        key={`line-ip-${index}`}
                        x1="50%"
                        y1="140"
                        x2={`${20 + index * 22}%`}
                        y2="240"
                        stroke="#ccc"
                        strokeWidth="2"
                        strokeDasharray="5,5"
                    />
                ))}
            </svg>

            {/* 四个主节点 */}
            <div
                style={{
                    display: 'flex',
                    gap: '60px',
                    alignItems: 'flex-start',
                    marginBottom: expandedNodes.size > 0 ? '80px' : '0',
                    position: 'relative',
                    zIndex: 1,
                }}
            >
                {nodeConfigs.map((config) => (
                    <div
                        key={config.id}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '40px',
                        }}
                    >
                        {/* 主节点 */}
                        <div
                            onClick={() => toggleNode(config.id)}
                            style={{
                                width: '160px',
                                padding: '20px 16px',
                                backgroundColor: '#fff',
                                border: '1px solid #d9d9d9',
                                borderRadius: '8px',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '8px',
                                transition: 'all 0.3s',
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                                e.currentTarget.style.transform = 'translateY(-2px)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.08)';
                                e.currentTarget.style.transform = 'translateY(0)';
                            }}
                        >
                            <div
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    backgroundColor: config.bgColor,
                                    border: `2px solid ${config.borderColor}`,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <img src={config.icon} alt="" style={{ width: '22px', height: '22px' }} />
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: config.color }}>
                                {config.label}
                            </div>
                            <div style={{ fontSize: '12px', color: '#999' }}>
                                {expandedNodes.has(config.id) ? '▲ 收起' : '▼ 展开'}
                            </div>
                        </div>

                        {/* 子节点 */}
                        {expandedNodes.has(config.id) && (
                            <div
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px',
                                    alignItems: 'center',
                                }}
                            >
                                {config.data.map((item) => (
                                    <div
                                        key={item.id}
                                        style={{
                                            width: '140px',
                                            padding: '12px 16px',
                                            backgroundColor: '#f5f5f5',
                                            border: '1px solid #e0e0e0',
                                            borderRadius: '6px',
                                            textAlign: 'center',
                                        }}
                                    >
                                        <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                                            {item.name}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#666' }}>{item.count} 次</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AttackPortraitGraph;
