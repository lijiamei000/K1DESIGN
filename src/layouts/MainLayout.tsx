import { Layout, Menu, theme, Dropdown, Space, Breadcrumb, Switch, Tooltip, Badge, Button, Divider } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useMemo } from 'react';
import {
    DashboardOutlined,
    HomeOutlined,
    AlertOutlined,
    GlobalOutlined,
    KeyOutlined,
    EyeInvisibleOutlined,
    SettingOutlined,
    FileOutlined,
    ToolOutlined,
    UserOutlined,
    LogoutOutlined,
    LockOutlined,
    InfoCircleOutlined,
    BellOutlined,
    DeleteOutlined,
    CloudUploadOutlined,
    BugOutlined,
    RadarChartOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import LabelRangePicker from '@/components/LabelRangePicker';
import AuthSimulationDrawer from '@/components/AuthSimulationDrawer';
import AuthTriggerButton from '@/components/AuthTriggerButton';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';

const { Header, Sider } = Layout;

const MainLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [collapsed, setCollapsed] = useState(false);
    const [openKeys, setOpenKeys] = useState<string[]>([]);
    const {
        token: { colorBgContainer },
    } = theme.useToken();
    const [autoRefresh, setAutoRefresh] = useState(false);
    const { selectedPermissions, selectedExceptions } = useAuthSimulation();

    // 消息通知相关状态
    const [_hasNotification, setHasNotification] = useState(true);
    const [notifications, setNotifications] = useState([
        {
            id: '1',
            type: 'system',
            version: 'V9.0.2',
            title: '新系统版本',
            content: '检测到新的系统版本（V9.0.2），建议您及时更新以获得更好的体验。',
            time: '5分钟前',
            avatar: <CloudUploadOutlined style={{ fontSize: '20px' }} />
        },

        {
            id: '3',
            type: 'patch',
            version: 'V9.0.1.SP5',
            title: '升级成功！',
            content: '已成功升级到V9.0.2.SP5版本。',
            time: '2小时前',
            avatar: <BugOutlined style={{ fontSize: '20px' }} />
        }
    ]);

    // 删除单条消息
    const handleDeleteNotification = (id: string) => {
        const newNotifications = notifications.filter(n => n.id !== id);
        setNotifications(newNotifications);
        if (newNotifications.length === 0) {
            setHasNotification(false);
        }
    };

    // 清空所有消息
    const handleClearAllNotifications = () => {
        setNotifications([]);
        setHasNotification(false);
    };

    // 通知下拉框内容
    const notificationDropdownContent = (
        <div style={{
            width: 360,
            maxHeight: 480,
            overflow: 'hidden',
            backgroundColor: '#fff',
            borderRadius: '8px',
            boxShadow: '0 3px 6px -4px rgba(0, 0, 0, 0.12), 0 6px 16px 0 rgba(0, 0, 0, 0.08), 0 9px 28px 8px rgba(0, 0, 0, 0.05)'
        }}>
            {/* 头部 */}
            <div style={{
                padding: '12px 20px',
                borderBottom: '1px solid #f0f0f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#fff'
            }}>
                <span style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(0, 0, 0, 0.85)' }}>通知中心</span>
                {notifications.length > 0 && (
                    <Button
                        type="link"
                        size="small"
                        style={{ padding: 0, fontSize: '13px', color: '#1677ff' }}
                        onClick={handleClearAllNotifications}
                    >
                        清空全部
                    </Button>
                )}
            </div>

            {/* 消息列表 */}
            <div style={{ maxHeight: 428, overflow: 'auto', backgroundColor: '#fff' }}>
                {notifications.length > 0 ? (
                    notifications.map((item, index) => (
                        <div key={item.id}>
                            <div
                                style={{
                                    padding: '16px 20px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s',
                                    backgroundColor: '#fff',
                                    position: 'relative'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = '#fafafa';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = '#fff';
                                }}
                            >
                                {/* 标题 */}
                                <div style={{
                                    marginBottom: '8px'
                                }}>
                                    <span style={{
                                        fontSize: '14px',
                                        fontWeight: 500,
                                        color: 'rgba(0, 0, 0, 0.85)',
                                        lineHeight: '22px'
                                    }}>
                                        {item.title}
                                    </span>
                                </div>

                                {/* 内容描述 */}
                                <div style={{
                                    fontSize: '13px',
                                    color: 'rgba(0, 0, 0, 0.55)',
                                    lineHeight: '1.6',
                                    marginBottom: '10px'
                                }}>
                                    {item.content}
                                </div>

                                {/* 底部操作栏 */}
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <span style={{
                                        fontSize: '12px',
                                        color: 'rgba(0, 0, 0, 0.35)'
                                    }}>
                                        {item.time}
                                    </span>
                                    <Space size={8}>
                                        <Button
                                            type="link"
                                            size="small"
                                            style={{
                                                padding: 0,
                                                height: 'auto',
                                                fontSize: '13px',
                                                color: '#1677ff'
                                            }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (item.type === 'system') {
                                                    handleViewSystemUpgrade();
                                                } else {
                                                    handleViewPatchUpgrade();
                                                }
                                            }}
                                        >
                                            查看详情
                                        </Button>
                                        <Button
                                            type="text"
                                            size="small"
                                            icon={<DeleteOutlined />}
                                            style={{
                                                padding: '0 4px',
                                                height: 'auto',
                                                color: 'rgba(0, 0, 0, 0.35)'
                                            }}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteNotification(item.id);
                                            }}
                                        />
                                    </Space>
                                </div>
                            </div>
                            {index < notifications.length - 1 && (
                                <Divider style={{ margin: 0 }} />
                            )}
                        </div>
                    ))
                ) : (
                    <div style={{
                        textAlign: 'center',
                        padding: '40px 0',
                        color: 'rgba(0, 0, 0, 0.25)',
                        backgroundColor: '#fff'
                    }}>
                        <BellOutlined style={{ fontSize: 40, marginBottom: 8, opacity: 0.25 }} />
                        <div style={{ fontSize: '14px' }}>暂无通知</div>
                    </div>
                )}
            </div>
        </div>
    );

    const handleNotificationClick = () => {
        setHasNotification(false);
    };

    const handleViewSystemUpgrade = () => {
        navigate('/upgrade-management', { state: { activeTab: 'system' } });
        setHasNotification(false);
    };

    const handleViewPatchUpgrade = () => {
        navigate('/upgrade-management', { state: { activeTab: 'patch' } });
        setHasNotification(false);
    };

    // 使用 useMemo 根据权限动态生成菜单
    const menuItems = useMemo(() => {
        // 硬件授权优先级最高，只显示系统管理菜单
        if (selectedExceptions.includes('hardware_auth')) {
            return [
                {
                    key: 'system',
                    icon: <ToolOutlined />,
                    label: '系统管理',
                    children: [
                        {
                            key: 'asset-management',
                            label: '防护资产管理',
                        },
                        {
                            key: 'system-config',
                            label: '系统配置',
                        },
                        {
                            key: 'system-status',
                            label: '系统状态',
                        },
                        {
                            key: 'network-config',
                            label: '网络配置',
                        },
                        {
                            key: 'v01-config',
                            label: '联动配置',
                        },
                        {
                            key: 'license',
                            label: '许可授权',
                        },
                        {
                            key: 'syslog-config',
                            label: '日志外发配置',
                        },
                        {
                            key: 'upgrade-management',
                            label: '升级管理',
                        },
                        {
                            key: 'backup',
                            label: '备份及回退',
                        },
                        {
                            key: 'system-operation',
                            label: '系统操作',
                        },
                        {
                            key: 'maintenance-tools',
                            label: '运维工具',
                        },
                        {
                            key: 'central-management',
                            label: '集中管理配置',
                        },
                        {
                            key: 'about',
                            label: '关于我们',
                        },
                    ],
                },
            ];
        }

        const allItems = [
            {
                key: 'home',
                icon: <HomeOutlined />,
                label: '首页',
            },
            {
                key: 'dashboard',
                icon: <DashboardOutlined />,
                label: '仪表盘',
            },
            {
                key: 'attack-monitor',
                icon: <AlertOutlined />,
                label: '攻击监测告警',
                children: [
                    {
                        key: 'attack-logs',
                        label: '攻击监测日志',
                    },
                    {
                        key: 'attack-ip-analysis',
                        label: '攻击IP分析',
                    },
                    {
                        key: 'attacked-ip-analysis',
                        label: '被攻击IP分析',
                    },
                    // {
                    //     key: 'attack-clues',
                    //     label: '线索事件',
                    // },
                ],
            },
            {
                key: 'external-monitor',
                icon: <GlobalOutlined />,
                label: '外联检测告警',
                children: [
                    {
                        key: 'external-logs',
                        label: '外联检测日志',
                    },
                    {
                        key: 'controlled-host',
                        label: '受控主机分析',
                    },
                    {
                        key: 'external-target-analysis',
                        label: '外联目标分析',
                    },
                    // {
                    //     key: 'external-clues',
                    //     label: '线索事件',
                    // },
                ],
            },
            {
                key: 'threat-intelligence',
                icon: <InfoCircleOutlined />,
                label: '威胁情报',
                children: [
                    {
                        key: 'threat-intelligence-trace',
                        label: '威胁情报溯源',
                    },
                    {
                        key: 'public-intelligence',
                        label: '公有情报源管理',
                    },
                    {
                        key: 'private-intelligence',
                        label: '私有情报源管理',
                    },
                    // {
                    //     key: 'cloud-intelligence-config',
                    //     label: '云端情报订阅',
                    // },
                    {
                        key: 'false-positive',
                        label: '误报反馈',
                    },
                ],
            },
            // 弱口令登录告警 - 根据权限控制
            ...(selectedPermissions.includes('weak_password_alert') ? [{
                key: 'weak-password',
                icon: <KeyOutlined />,
                label: '弱口令登录告警',
            }] : []),
            // 反测绘监测告警 - 根据权限控制
            ...(selectedPermissions.includes('anti_mapping') ? [{
                key: 'anti-mapping',
                icon: <RadarChartOutlined />,
                label: '反测绘监测告警',
                children: [
                    {
                        key: 'anti-mapping-logs',
                        label: '反测绘日志',
                    },
                    {
                        key: 'anti-mapping-sources',
                        label: '测绘源分析',
                    },
                    {
                        key: 'anti-mapping-assets',
                        label: '测绘资产分析',
                    },
                ],
            }] : []),
            // 应用隐身 - 根据权限控制
            ...(selectedPermissions.includes('app_stealth') ? [{
                key: 'app-stealth',
                icon: <EyeInvisibleOutlined />,
                label: '应用隐身',
                children: [
                    {
                        key: 'app-stealth-logs',
                        label: '应用隐身日志',
                    },
                    {
                        key: 'app-stealth-config',
                        label: '应用隐身配置',
                    },
                    {
                        key: 'pass-list',
                        label: '通过列表',
                    },
                ],
            }] : []),
            {
                key: 'policy',
                icon: <SettingOutlined />,
                label: '策略配置',
                children: [
                    {
                        key: 'attack-policy',
                        label: '攻击监测策略',
                    },
                    {
                        key: 'external-policy',
                        label: '外联检测策略',
                    },
                    // 弱口令登录策略 - 根据权限控制
                    ...(selectedPermissions.includes('weak_password_alert') ? [{
                        key: 'password-policy',
                        label: '弱口令登录策略',
                    }] : []),
                    // IP访问控制 - 根据权限控制
                    ...(selectedPermissions.includes('ip_access_control') ? [{
                        key: 'ip-access-control',
                        label: 'IP访问控制',
                    }] : []),
                    {
                        key: 'black-white-list',
                        label: '黑白名单',
                    },
                    // 反测绘策略 - 根据权限控制
                    ...(selectedPermissions.includes('anti_mapping') ? [{
                        key: 'anti-mapping-strategy',
                        label: '反测绘监测策略',
                    }] : []),
                ],
            },
            {
                key: 'reports',
                icon: <FileOutlined />,
                label: '报表导出',
            },
            {
                key: 'audit-logs',
                icon: <InfoCircleOutlined />,
                label: '审计日志',
            },
            {
                key: 'system',
                icon: <ToolOutlined />,
                label: '系统管理',
                children: [
                    {
                        key: 'asset-management',
                        label: '防护资产管理',
                    },
                    {
                        key: 'system-config',
                        label: '系统配置',
                    },
                    {
                        key: 'system-status',
                        label: '系统状态',
                    },
                    {
                        key: 'network-config',
                        label: '网络配置',
                    },
                    // 联动配置 - 根据权限控制
                    ...(selectedPermissions.includes('kv_linkage') ? [{
                        key: 'v01-config',
                        label: '联动配置',
                    }] : []),
                    {
                        key: 'license',
                        label: '许可授权',
                    },
                    {
                        key: 'syslog-config',
                        label: '日志外发配置',
                    },
                    {
                        key: 'upgrade-management',
                        label: '升级管理',
                    },
                    {
                        key: 'backup',
                        label: '备份及回退',
                    },
                    {
                        key: 'system-operation',
                        label: '系统操作',
                    },
                    {
                        key: 'maintenance-tools',
                        label: '运维工具',
                    },
                    {
                        key: 'central-management',
                        label: '集中管理配置',
                    },
                    {
                        key: 'about',
                        label: '关于我们',
                    },
                ],
            },
        ];

        return allItems;
    }, [selectedPermissions, selectedExceptions]);

    const userMenuItems = [
        {
            key: 'change-password',
            icon: <LockOutlined />,
            label: '修改密码',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: '退出登录',
        },
    ];

    const handleMenuClick = (key: string) => {
        navigate(`/${key}`);
    };

    const handleUserMenuClick = ({ key }: { key: string }) => {
        if (key === 'logout') {
            sessionStorage.removeItem('isLoggedIn');
            navigate('/login');
        } else if (key === 'change-password') {
            navigate('/password-policy');
        }
    };

    const currentPath = location.pathname;

    const getSelectedKeys = () => {
        if (currentPath.startsWith('/asset-management/')) {
            return ['asset-management'];
        }
        if (currentPath.startsWith('/threat-intelligence-trace/')) {
            return ['threat-intelligence-trace'];
        }
        if (currentPath.startsWith('/v01-config/rules/')) {
            return ['v01-config'];
        }
        if (currentPath.startsWith('/attack-policy/')) {
            return ['attack-policy'];
        }
        return [currentPath.substring(1)];
    };

    const getOpenKeys = (pathname: string) => {
        if (currentPath.startsWith('/asset-management/')) {
            return ['system'];
        }
        if (currentPath.startsWith('/threat-intelligence-trace/')) {
            return ['threat-intelligence'];
        }
        if (currentPath.startsWith('/v01-config/rules/')) {
            return ['system'];
        }
        if (currentPath.startsWith('/attack-policy/')) {
            return ['policy'];
        }
        const parentKey = menuItems.find(item =>
            item.children?.some(child => child.key === pathname)
        )?.key;

        return parentKey ? [parentKey] : [];
    };

    useEffect(() => {
        const pathname = location.pathname.substring(1);
        if (!collapsed) {
            setOpenKeys(getOpenKeys(pathname));
        }
    }, [location.pathname, collapsed]);

    const handleOpenChange = (keys: string[]) => {
        setOpenKeys(keys);
    };

    const breadcrumbItems = useMemo(() => {
        const pathname = location.pathname.substring(1);

        if (pathname === 'threat-intelligence-trace/detail') {
            return [
                { title: '威胁情报' },
                {
                    title: '威胁情报溯源',
                    onClick: () => navigate('/threat-intelligence-trace')
                }
            ];
        }

        if (pathname.startsWith('asset-management/')) {
            return [
                { title: '系统管理' },
                {
                    title: '防护资产管理',
                    onClick: () => navigate('/asset-management')
                },
                { title: '资产列表' }
            ];
        }

        if (pathname.startsWith('attack-policy/')) {
            return [
                { title: '策略配置' },
                {
                    title: '攻击监测策略',
                    onClick: () => navigate('/attack-policy')
                },
                { title: '防护规则列表' }
            ];
        }

        const findMenuItem = (items: any[], path: string): any[] => {
            for (const item of items) {
                if (item.key === path) {
                    return [{ title: item.label }];
                }
                if (item.children) {
                    const found = findMenuItem(item.children, path);
                    if (found.length > 0) {
                        return [{ title: item.label }, ...found];
                    }
                }
            }
            return [];
        };

        const pathParts = pathname.split('/');
        const mainPath = pathParts[0];
        const items = findMenuItem(menuItems, mainPath);

        return items;
    }, [location.pathname, location.state, menuItems, navigate]);

    //仪表盘页面中面包屑显示最近更新时间
    const renderUpdateTime = () => {
        const pathname = location.pathname.substring(1);
        if (pathname === 'dashboard') {
            return (
                <div style={{
                    fontSize: '14px',
                    color: '#666',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginLeft: '16px'
                }}>
                    <span style={{
                        width: '6px',
                        height: '6px',
                        background: '#52c41a',
                        borderRadius: '50%',
                        display: 'inline-block'
                    }} />
                    最近更新: 10分钟前
                </div>
            );
        }
        return null;
    };

    //面包屑显示时间选择器
    const renderAntiMappingControls = () => {
        const pathname = location.pathname.substring(1);
        const antiMappingPages = [
            'attack-logs',
            'attack-clues',
            'attack-events',
            'attack-ip-analysis',
            'attacked-ip-analysis',
            'external-monitor',
            'external-logs',
            'external-clues',
            'external-events',
            'controlled-host',
            'external-target-analysis',
            'anti-mapping-logs',
            'anti-mapping-sources',
            'anti-mapping-assets',
            'outbound-logs',
        ];

        // 只按天选择的页面（不显示时分秒）
        const dayOnlyPages = ['attack-logs', 'external-logs'];
        const isDayOnly = dayOnlyPages.includes(pathname);

        if (antiMappingPages.includes(pathname)) {
            return (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    marginLeft: '16px'
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        whiteSpace: 'nowrap'
                    }}>
                        <span>自动刷新</span>
                        <Tooltip title="开启自动刷新后每隔两分钟刷新一次数据，数据受到右侧时间筛选器的影响">
                            <InfoCircleOutlined style={{ color: '#999', fontSize: '14px' }} />
                        </Tooltip>
                        <Switch
                            checked={autoRefresh}
                            onChange={(checked) => {
                                setAutoRefresh(checked);
                            }}
                        />
                    </div>
                    <LabelRangePicker
                        label={isDayOnly ? "日期范围" : "时间范围"}
                        placeholder={isDayOnly ? ['开始日期', '结束日期'] : ['开始时间', '结束时间']}
                        presets={[
                            {
                                label: '今日',
                                value: [dayjs().startOf('day'), dayjs().endOf('day')]
                            },
                            {
                                label: '本周',
                                value: [dayjs().startOf('week'), dayjs().endOf('week')]
                            },
                            {
                                label: '当月',
                                value: [dayjs().startOf('month'), dayjs().endOf('month')]
                            }
                        ]}
                        showTime={!isDayOnly}
                        format={isDayOnly ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:ss"}
                    />
                </div>
            );
        }
        return null;
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Header style={{
                display: 'flex',
                alignItems: 'center',
                padding: '0 24px',
                backgroundColor: 'rgba(0, 80, 173, 1)',
                justifyContent: 'space-between',
                position: 'fixed',
                width: '100%',
                zIndex: 1000,
            }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <img
                        src="/images/logo.png"
                        alt="logo"
                        style={{
                            height: '32px',
                            marginRight: '16px'
                        }}
                    />
                    <div style={{ color: '#fff', fontSize: '16px' }}>
                        网盾K01 | 网络威胁联防阻断系统
                    </div>
                </div>

                <Space size="middle">
                    {/* 消息通知按钮 */}
                    <Dropdown
                        dropdownRender={() => notificationDropdownContent}
                        trigger={['click']}
                        onOpenChange={handleNotificationClick}
                        placement="bottomRight"
                    >
                        <Badge count={notifications.length} offset={[-2, 2]} size="small">
                            <Button
                                type="text"
                                icon={<BellOutlined style={{ fontSize: '18px' }} />}
                                style={{
                                    color: notifications.length > 0 ? '#fff' : 'rgba(255, 255, 255, 0.65)',
                                }}
                            />
                        </Badge>
                    </Dropdown>

                    {/* 用户下拉菜单 */}
                    <Dropdown
                        menu={{
                            items: userMenuItems,
                            onClick: handleUserMenuClick,
                        }}
                        placement="bottomRight"
                    >
                        <Space style={{
                            color: '#fff',
                            cursor: 'pointer',
                            fontSize: '14px'
                        }}>
                            <UserOutlined />
                            <span>Admin</span>
                        </Space>
                    </Dropdown>
                </Space>
            </Header>

            <Layout style={{ marginTop: 64 }}>
                <Sider
                    width={200}
                    style={{
                        position: 'fixed',
                        left: 0,
                        top: 64,
                        bottom: 0,
                        padding: 0,
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                    collapsible
                    collapsed={collapsed}
                    onCollapse={(value) => setCollapsed(value)}
                >
                    <div style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        height: 'calc(100vh - 64px)',
                    }}>
                        <Menu
                            theme="dark"
                            mode="inline"
                            selectedKeys={getSelectedKeys()}
                            openKeys={collapsed ? [] : openKeys}
                            onOpenChange={handleOpenChange}
                            style={{
                                height: '100%',
                                overflowY: 'auto',
                                overflowX: 'hidden',
                            }}
                            items={menuItems}
                            onClick={({ key }) => handleMenuClick(key)}
                            motion={{
                                motionName: '',
                                motionAppear: false,
                                motionEnter: false,
                                motionLeave: false
                            }}
                        />
                    </div>
                </Sider>

                <Layout style={{
                    marginLeft: collapsed ? 80 : 200,
                    transition: 'margin-left 0.2s',
                }}>
                    <div style={{
                        padding: '16px 24px',
                        background: colorBgContainer,
                        position: 'sticky',
                        top: 64,
                        zIndex: 2,
                        borderBottom: '1px solid #f0f0f0'
                    }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}>
                            <Breadcrumb items={breadcrumbItems} />
                            <div style={{
                                display: 'flex',
                                alignItems: 'center'
                            }}>
                                {renderUpdateTime()}
                                {renderAntiMappingControls()}
                            </div>
                        </div>
                    </div>
                    <div style={{
                        padding: '24px',
                        flex: 1,
                        minHeight: 'calc(100% - 55px)',
                    }}>
                        <Outlet />
                    </div>
                </Layout>
            </Layout>
            {/* 全局授权模拟组件 */}
            <AuthTriggerButton />
            <AuthSimulationDrawer />
        </Layout >
    );
};

export default MainLayout; 
