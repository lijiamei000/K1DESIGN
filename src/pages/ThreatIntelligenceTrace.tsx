import React, { useState } from 'react';
import { Input, Button, message, Tag, Row, Col } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const ThreatIntelligenceTrace: React.FC = () => {
    const navigate = useNavigate();
    const [inputValue, setInputValue] = useState('');

    const handleSearch = () => {
        const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,6}$/;
        const urlRegex = /^https?:\/\/(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)*[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?::[0-9]+)?(?:\/[^\s]*)?$/;

        if (!inputValue.trim()) {
            message.error('请输入查询内容');
            return;
        }

        const isIp = ipRegex.test(inputValue);
        const isDomain = domainRegex.test(inputValue);
        const isUrl = urlRegex.test(inputValue);

        if (!isIp && !isDomain && !isUrl) {
            message.error('请输入有效的IP、域名或URL');
            return;
        }

        let inputType: string;
        let type: string;

        if (isIp) {
            inputType = 'ip';
            type = 'attack';
        } else if (isUrl) {
            inputType = 'url';
            type = 'external';
        } else {
            inputType = 'domain';
            type = 'external';
        }

        navigate(`/threat-intelligence-detail?type=${type}&query=${inputValue}&inputType=${inputType}`);
    };

    const handleExampleClick = (example: string) => {
        setInputValue(example);
    };

    return (
        <div style={{
            height: '100%',
            backgroundImage: 'url(/images/bg.png)',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
        }}>
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                position: 'relative',
                paddingTop: '60px',
            }}>
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                }}>
                    <div style={{
                        position: 'relative',
                        padding: '20px',
                    }}>
                        <div style={{
                            position: 'absolute',
                            bottom: '20px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '50px',
                            height: '10px',
                            background: 'rgba(0, 0, 0, 0.06)',
                            filter: 'blur(2px)',
                            borderRadius: '50%',
                        }} />
                        <img
                            src="/images/logo2.png"
                            alt="威胁情报溯源"
                            style={{
                                width: '64px',
                                height: '64px',
                                marginBottom: '24px',
                                objectFit: 'contain',
                                position: 'relative',
                            }}
                        />
                    </div>
                    <h1 style={{
                        marginTop: '12px',
                        color: 'rgba(0, 0, 0, 0.75)',
                        marginBottom: '48px',
                    }}>网盾K01 威胁情报溯源</h1>
                    <div style={{
                        width: '100%',
                        maxWidth: '900px',
                        display: 'flex',
                        gap: '16px',
                        alignItems: 'center',
                    }}>
                        <Input
                            size="large"
                            placeholder="请输入IP、域名或URL进行情报查询"
                            style={{ flex: 1 }}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onPressEnter={handleSearch}
                        />
                        <Button
                            type="primary"
                            size="large"
                            icon={<SearchOutlined />}
                            onClick={handleSearch}
                        >
                            情报查询
                        </Button>
                    </div>


                </div>
                <div style={{
                    textAlign: 'center',
                    color: 'rgba(0, 0, 0, 0.3)',
                    fontSize: '14px',
                    position: 'absolute',
                    bottom: '24px',
                    left: 0,
                    right: 0,
                }}>
                    公安部第一研究所
                </div>
            </div>
        </div >
    );
};

export default ThreatIntelligenceTrace;