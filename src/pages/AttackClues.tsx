import React, { useState } from 'react';
import { Card, Table, Typography, Button, Space, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';

interface AttackClueRecord {
    key: string;
    lastAttackTime: string;
    clueName: string;
    attackIp: string;
    targetIp: string;
    attackCount: number;
}

const AttackClues: React.FC = () => {
    // 模拟数据
    const mockData: AttackClueRecord[] = Array.from({ length: 10 }, (_, index) => ({
        key: String(index + 1),
        lastAttackTime: dayjs().subtract(index * 2, 'hour').format('YYYY-MM-DD HH:mm:ss'),
        clueName: [
            '针对核心数据库的SQL注入尝试',
            '异常大流量外传行为',
            '探测到已知僵尸网络C2通信',
            '暴力破解管理后台',
            'WebShell后门通信检测',
            'Struts2漏洞利用尝试'
        ][index % 6],
        attackIp: `192.168.10.${100 + index}`,
        targetIp: `10.0.1.${200 + index}`,
        attackCount: Math.floor(Math.random() * 500) + 1,
    }));

    const columns: ColumnsType<AttackClueRecord> = [
        {
            title: '最近攻击时间',
            dataIndex: 'lastAttackTime',
            key: 'lastAttackTime',
            width: 180,
        },
        {
            title: '攻击线索',
            dataIndex: 'clueName',
            key: 'clueName',
            ellipsis: true,
            render: (text) => (
                <Tag color="red" bordered={false}>
                    {text}
                </Tag>
            ),
        },
        {
            title: '攻击IP',
            dataIndex: 'attackIp',
            key: 'attackIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 20) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '被攻击IP',
            dataIndex: 'targetIp',
            key: 'targetIp',
            render: (ip) => (
                <Typography.Text>
                    {ip}(共{Math.floor(Math.random() * 5) + 1}个)
                </Typography.Text>
            ),
        },
        {
            title: '攻击次数',
            dataIndex: 'attackCount',
            key: 'attackCount',
            width: 120,
            sorter: (a, b) => a.attackCount - b.attackCount,
            render: (count) => (
                <Typography.Text>
                    {count.toLocaleString()}
                </Typography.Text>
            ),
        },
        {
            title: '操作',
            key: 'operation',
            fixed: 'right',
            width: 100,
            render: () => (
                <Button type="link" size="small">
                    详情
                </Button>
            ),
        },
    ];

    return (
        <Card bordered={false}>
            <Table
                columns={columns}
                dataSource={mockData}
                pagination={{
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条线索`,
                }}
            />
        </Card>
    );
};

export default AttackClues;