import { Card, Typography } from 'antd';

const { Title, Paragraph } = Typography;

const About = () => {
    return (
        <Card>
            <div style={{
                maxWidth: '800px',
                margin: '0 auto',
            }}>
                {/* 主标题 - 居中 */}
                <Title level={2} style={{
                    textAlign: 'center',
                    marginBottom: '24px',
                    marginTop: '16px',
                    fontSize: '32px',
                    fontWeight: 600,
                    color: 'rgba(0, 0, 0, 0.85)'
                }}>
                    产品介绍
                </Title>

                {/* 产品定位 */}
                <div style={{ marginBottom: '40px' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            width: '4px',
                            height: '18px',
                            background: '#003893',
                            marginRight: '8px'
                        }} />
                        <Title level={4} style={{
                            margin: 0,
                            fontSize: '16px',
                            fontWeight: 600,
                            color: 'rgba(0, 0, 0, 0.85)'
                        }}>
                            产品定位:
                        </Title>
                    </div>
                    <Paragraph style={{
                        fontSize: '14px',
                        lineHeight: '2',
                        color: 'rgba(0, 0, 0, 0.65)',
                        marginBottom: 0,
                        textAlign: 'justify'
                    }}>
                        立足联防联控需要，提升互联网边界及重要行业单位内网防护能力，通过在云端及重要行业总部集中搭建智能化“威胁情报共享平台”、在重要行业单位互联网出口或者内网核心交换节点、二三级分支机构接入边界等关键位置分布式旁路部署流量检测“硬探针”，实时识别、汇聚、分析和共享攻击和外联情报数据，利用旁路阻断、点对点可信认证、畸形数据包检测、多维度攻击画像以及网络访问控制等核心技术，发挥云端专家及行业总部的监测分析优势，实现威胁情报的“一点监测、全网阻断”，全面提升我国重要行业单位精准防护、联防联控、纵深防御和应急响应能力，有效落实网络安全防护“关口前移，防患于未然”的要求。 </Paragraph>
                </div>

                {/* 产品特点 */}
                <div style={{ marginBottom: '40px' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            width: '4px',
                            height: '18px',
                            background: '#003893',
                            marginRight: '8px'
                        }} />
                        <Title level={4} style={{
                            margin: 0,
                            fontSize: '16px',
                            fontWeight: 600,
                            color: 'rgba(0, 0, 0, 0.85)'
                        }}>
                            产品特点:
                        </Title>
                    </div>
                    <div style={{
                        fontSize: '14px',
                        lineHeight: '2',
                        color: 'rgba(0, 0, 0, 0.65)'
                    }}>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span><strong>多模式攻击检测：</strong>内置IPS引擎进行本地化检测，联动情报共享中心进行远程匹配检测，检测“敌在攻我”、“敌已控我”类攻击。</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span><strong>两种阻断模式：</strong>支持旁路与串联两种攻击阻断模式，保证业务连续性。</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span><strong>攻击画像丰富：</strong>就每一个攻击源，都能够画像其历史攻击行为、攻击特征。</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span><strong>情报联动实时性：</strong>一分钟内完成全国K01硬件设备、情报中心的联动。</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span><strong>情报量大：</strong>实时、鲜活的情报400W+。</span>
                        </div>
                    </div>
                </div>

                {/* 部署位置 */}
                <div>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            width: '4px',
                            height: '18px',
                            background: '#003893',
                            marginRight: '8px'
                        }} />
                        <Title level={4} style={{
                            margin: 0,
                            fontSize: '16px',
                            fontWeight: 600,
                            color: 'rgba(0, 0, 0, 0.85)'
                        }}>
                            部署位置:
                        </Title>
                    </div>
                    <div style={{
                        fontSize: '14px',
                        lineHeight: '2',
                        color: 'rgba(0, 0, 0, 0.65)',
                        marginBottom: '24px'
                    }}>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span>部署在数据中心、办公网等互联网出入口。</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{ marginRight: '8px' }}>▪</span>
                            <span>自行集中搭建情报中心，硬件分布式部署在内网区域边界。</span>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
};

export default About;
