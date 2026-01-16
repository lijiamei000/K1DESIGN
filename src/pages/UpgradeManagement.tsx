import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Card, Row, Col, Space, Tag, Button, Progress, Modal, Divider, Switch, Select, TimePicker, Tooltip, Upload, message, Input, Form, Checkbox, Spin } from 'antd';
import { DeleteOutlined, PauseCircleOutlined, PlayCircleOutlined, ExclamationCircleOutlined, UploadOutlined, SettingOutlined, CheckCircleOutlined, SyncOutlined } from '@ant-design/icons';
import { useLocation } from 'react-router-dom';
import dayjs from 'dayjs';
import LabelInput from '../components/LabelInput';
import LabelSelect from '../components/LabelSelect';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';

const UpgradeManagement: React.FC = () => {
    const location = useLocation();
    const [activeTabKey, setActiveTabKey] = useState<string>('system');

    // 获取授权模拟状态
    const { selectedPermissions } = useAuthSimulation();

    // 根据权限动态生成 tabList
    const tabList = useMemo(() => {
        const tabs = [
            {
                key: 'system',
                tab: '系统升级',
            },
        ];

        // 根据权限添加规则库升级 tab
        if (selectedPermissions.includes('rule_detection')) {
            tabs.push({
                key: 'rules',
                tab: '规则库升级',
            });
        }

        return tabs;
    }, [selectedPermissions]);

    // 根据路由 state 设置初始 tab
    useEffect(() => {
        const validTabKeys = tabList.map(tab => tab.key);
        if (location.state?.activeTab && validTabKeys.includes(location.state.activeTab)) {
            setActiveTabKey(location.state.activeTab);
        } else {
            setActiveTabKey('system'); // Default to 'system' if state is invalid or not present
        }
    }, [location.state, tabList]);
    const [hasNewVersion, setHasNewVersion] = useState(false);
    const [latestVersion, setLatestVersion] = useState<string>('');
    const [isLatestVersion, setIsLatestVersion] = useState(false);
    const checkUpdateToggleRef = useRef<boolean>(true); // true表示下次显示有新版本，false表示下次显示已是最新
    const [isConfirmModalVisible, setIsConfirmModalVisible] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [downloadSpeed, setDownloadSpeed] = useState(0);
    const [_upgradeProgress, _setUpgradeProgress] = useState(0);
    const [currentStep, setCurrentStep] = useState<'download' | 'upgrade'>('download');
    const [isOnlineUpgrading, setIsOnlineUpgrading] = useState(false);
    const [isOnlineUpgradeModalVisible, setIsOnlineUpgradeModalVisible] = useState(false);
    const downloadIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const upgradeCompletedOnlineRef = useRef<boolean>(false);
    const [autoInstallAfterDownload, setAutoInstallAfterDownload] = useState(true);
    const autoInstallAfterDownloadRef = useRef<boolean>(true);

    // 本地升级相关状态
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const [isLocalUpgradeModalVisible, setIsLocalUpgradeModalVisible] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [localUpgradeProgress, setLocalUpgradeProgress] = useState(0);
    const [localCurrentStep, setLocalCurrentStep] = useState<'upload' | 'upgrade'>('upload');
    const [isUploadPaused, setIsUploadPaused] = useState(false);
    const uploadIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const upgradeCompletedRef = useRef<boolean>(false);

    // 自动升级相关状态
    const [autoUpgradeEnabled, setAutoUpgradeEnabled] = useState(false);
    const [_timeRules, _setTimeRules] = useState([
        { id: 1, weekDay: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], startTime: dayjs('02:00:00', 'HH:mm:ss'), endTime: dayjs('04:00:00', 'HH:mm:ss') }
    ]);
    const [upgradeTimeRules, setUpgradeTimeRules] = useState([
        { id: 1, weekDay: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], startTime: dayjs('02:00', 'HH:mm'), endTime: dayjs('04:00', 'HH:mm') }
    ]);
    const [timeRangeWarning, setTimeRangeWarning] = useState(false);

    // 自动升级配置弹窗
    const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
    const [tempAutoUpgradeEnabled, setTempAutoUpgradeEnabled] = useState(false);
    const [downloadSpeedLimit, setDownloadSpeedLimit] = useState<number>(0); // 0表示不限制
    const [tempDownloadSpeedLimit, setTempDownloadSpeedLimit] = useState<number>(0);

    // 自动升级进度相关状态
    const [autoUpgradeStatus, setAutoUpgradeStatus] = useState<'latest' | 'waiting' | 'downloading' | 'upgrading'>('latest');
    const [autoDownloadProgress, setAutoDownloadProgress] = useState(0);
    const [autoDownloadSpeed, setAutoDownloadSpeed] = useState(0);
    const [_autoUpgradeProgress, _setAutoUpgradeProgress] = useState(0);
    const autoStatusTimerRef = useRef<NodeJS.Timeout | null>(null);
    const autoProgressTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [isAutoUpgradeModalVisible, setIsAutoUpgradeModalVisible] = useState(false);

    // 取消操作确认弹窗状态
    const [isCancelConfirmVisible, setIsCancelConfirmVisible] = useState(false);
    const [cancelAction, setCancelAction] = useState<'download' | 'upgrade' | 'auto'>('download');



    const onTabChange = (key: string) => {
        setActiveTabKey(key);
    };

    const handleCheckUpdate = () => {
        // 如果自动升级正在执行任务（状态5、6），阻止手动检查
        if (autoUpgradeEnabled && (autoUpgradeStatus === 'downloading' || autoUpgradeStatus === 'upgrading')) {
            message.warning('自动升级任务正在执行中，请关闭自动升级功能后重试');
            return;
        }

        // 如果自动升级已开启（状态3或4），关闭自动升级，停止轮询
        if (autoUpgradeEnabled) {
            setAutoUpgradeEnabled(false);
        }

        // 模拟检查更新 - 交替返回两种结果
        const hasUpdate = checkUpdateToggleRef.current;

        if (hasUpdate) {
            // 发现新版本 - 状态2
            setHasNewVersion(true);
            setLatestVersion('V9.0.2');
            setIsLatestVersion(false);
        } else {
            // 已是最新版本 - 状态1
            setHasNewVersion(false);
            setLatestVersion('');
            setIsLatestVersion(true);
        }

        // 切换下次显示的结果
        checkUpdateToggleRef.current = !checkUpdateToggleRef.current;
    };

    const handleUpgrade = () => {
        setIsConfirmModalVisible(false);
        setIsOnlineUpgrading(true);
        setDownloadProgress(0);
        setDownloadSpeed(0);
        _setUpgradeProgress(0);
        setCurrentStep('download');
        upgradeCompletedOnlineRef.current = false;
        autoInstallAfterDownloadRef.current = autoInstallAfterDownload;

        startDownload();
    };

    const resetUpgradeState = () => {
        setHasNewVersion(false);
        setLatestVersion('');
        setIsLatestVersion(false);
        setIsOnlineUpgrading(false);
        setIsOnlineUpgradeModalVisible(false);
        setDownloadProgress(0);
        setDownloadSpeed(0);
        _setUpgradeProgress(0);
        setCurrentStep('download');
        upgradeCompletedOnlineRef.current = false;
        // 清除下载定时器
        if (downloadIntervalRef.current) {
            clearInterval(downloadIntervalRef.current);
            downloadIntervalRef.current = null;
        }
    };

    const handleStartUpgrade = () => {
        setCurrentStep('upgrade');
        _setUpgradeProgress(0);
        setIsOnlineUpgradeModalVisible(true);

        // 模拟2秒升级进度
        const upgradeInterval = setInterval(() => {
            _setUpgradeProgress((prev: number) => {
                if (prev >= 100) {
                    clearInterval(upgradeInterval);
                    if (!upgradeCompletedOnlineRef.current) {
                        upgradeCompletedOnlineRef.current = true;
                        setTimeout(() => {
                            setIsOnlineUpgradeModalVisible(false);
                            resetUpgradeState();
                        }, 1000);
                    }
                    return 100;
                }
                return prev + 10; // 每100ms增加10%，2秒完成
            });
        }, 50);
    }

    const startDownload = () => {
        // 模拟5秒下载进度
        downloadIntervalRef.current = setInterval(() => {
            setDownloadProgress(prev => {
                if (prev >= 100) {
                    if (downloadIntervalRef.current) {
                        clearInterval(downloadIntervalRef.current);
                        downloadIntervalRef.current = null;
                    }
                    setDownloadSpeed(0);
                    if (autoInstallAfterDownloadRef.current) {
                        handleStartUpgrade();
                    }
                    return 100;
                }
                setDownloadSpeed(parseFloat((Math.random() * (2.5 - 0.5) + 0.5).toFixed(2)));
                return prev + 5; // 每100ms增加5%，5秒完成
            });
        }, 100);
    };

    const handleLocalUpgrade = () => {
        setIsLocalUpgradeModalVisible(true);
        setUploadProgress(0);
        setLocalUpgradeProgress(0);
        setLocalCurrentStep('upload');
        setIsUploadPaused(false);
        upgradeCompletedRef.current = false;

        startUpload();
    };

    const startUpload = () => {
        // 模拟5秒上传进度
        uploadIntervalRef.current = setInterval(() => {
            setUploadProgress(prev => {
                if (prev >= 100) {
                    if (uploadIntervalRef.current) {
                        clearInterval(uploadIntervalRef.current);
                        uploadIntervalRef.current = null;
                    }
                    setLocalCurrentStep('upgrade');
                    setLocalUpgradeProgress(0);

                    // 模拟5秒升级进度
                    const upgradeInterval = setInterval(() => {
                        setLocalUpgradeProgress(prev => {
                            if (prev >= 100) {
                                clearInterval(upgradeInterval);
                                if (!upgradeCompletedRef.current) {
                                    upgradeCompletedRef.current = true;
                                    setTimeout(() => {
                                        setIsLocalUpgradeModalVisible(false);
                                        setUploadProgress(0);
                                        setLocalUpgradeProgress(0);
                                        setLocalCurrentStep('upload');
                                        setIsUploadPaused(false);
                                        setUploadedFile(null);
                                    }, 1000);
                                }
                                return 100;
                            }
                            return prev + 10; // 每100ms增加10%，5秒完成
                        });
                    }, 100);
                    return 100;
                }
                return prev + 5; // 每100ms增加5%，5秒完成
            });
        }, 100);
    };

    const handlePauseResumeUpload = () => {
        if (isUploadPaused) {
            // 恢复上传
            setIsUploadPaused(false);
            startUpload();
        } else {
            // 暂停上传
            setIsUploadPaused(true);
            if (uploadIntervalRef.current) {
                clearInterval(uploadIntervalRef.current);
                uploadIntervalRef.current = null;
            }
        }
    };

    const handleFileUpload = (file: File) => {
        // 检查文件类型
        const allowedTypes = ['.bin', '.tar.gz', '.zip'];

        if (!allowedTypes.some(type => file.name.toLowerCase().endsWith(type))) {
            message.error('只支持 .bin、.tar.gz、.zip 格式的升级文件');
            return false;
        }

        // 检查文件大小 (假设最大100MB)
        const maxSize = 100 * 1024 * 1024; // 100MB
        if (file.size > maxSize) {
            message.error('文件大小不能超过100MB');
            return false;
        }

        setUploadedFile(file);
        return false; // 阻止默认上传行为
    };

    const handleRemoveFile = () => {
        setUploadedFile(null);
        message.info('已移除上传的文件');
    };

    // 自动升级相关函数
    // @ts-expect-error - Kept for future use
    const _addTimeRule = () => {
        const newId = Math.max(..._timeRules.map(rule => rule.id)) + 1;
        _setTimeRules([
            ..._timeRules,
            {
                id: newId,
                weekDay: ['monday'],
                startTime: dayjs('02:00:00', 'HH:mm:ss'),
                endTime: dayjs('04:00:00', 'HH:mm:ss')
            }
        ]);
    };

    // @ts-expect-error - Kept for future use
    const _removeTimeRule = (id: number) => {
        _setTimeRules(_timeRules.filter(rule => rule.id !== id));
    };

    // @ts-expect-error - Kept for future use
    const _updateTimeRule = (_id: number, _field: 'weekDay' | 'startTime' | 'endTime', _value: any) => {
        _setTimeRules(_timeRules.map(rule =>
            rule.id === _id ? { ...rule, [_field]: _value } : rule
        ));
    };

    // @ts-expect-error - Kept for future use
    const addUpgradeTimeRule = () => {
        const newId = Math.max(...upgradeTimeRules.map(rule => rule.id)) + 1;
        setUpgradeTimeRules([
            ...upgradeTimeRules,
            {
                id: newId,
                weekDay: ['monday'],
                startTime: dayjs('02:00', 'HH:mm'),
                endTime: dayjs('04:00', 'HH:mm')
            }
        ]);
    };

    const removeUpgradeTimeRule = (id: number) => {
        const updatedRules = upgradeTimeRules.filter(rule => rule.id !== id);
        setUpgradeTimeRules(updatedRules);
        // 检查时间范围
        checkTimeRangeWarning(updatedRules);
    };

    // 检查时间范围是否小于1小时
    const checkTimeRangeWarning = (rules: typeof upgradeTimeRules) => {
        const hasShortRange = rules.some(rule => {
            if (rule.startTime && rule.endTime) {
                const diff = rule.endTime.diff(rule.startTime, 'hour', true);
                return diff < 1;
            }
            return false;
        });
        setTimeRangeWarning(hasShortRange);
    };

    const updateUpgradeTimeRule = (id: number, field: 'weekDay' | 'startTime' | 'endTime', value: any) => {
        const updatedRules = upgradeTimeRules.map(rule =>
            rule.id === id ? { ...rule, [field]: value } : rule
        );
        setUpgradeTimeRules(updatedRules);
        // 检查时间范围
        checkTimeRangeWarning(updatedRules);
    };

    // FTP升级相关状态
    const [ftpProtocol, setFtpProtocol] = useState<'SFTP' | 'FTP'>('SFTP');
    const [ftpForm] = Form.useForm();

    const handleFtpUpgrade = () => {
        ftpForm.validateFields().then(values => {
            console.log('FTP升级参数:', values);
            message.success('FTP升级功能待实现');
        }).catch(errorInfo => {
            console.log('表单验证失败:', errorInfo);
        });
    };

    const handleFtpReset = () => {
        ftpForm.resetFields();
        setFtpProtocol('SFTP');
    };

    const handleStopAutoUpgrade = () => {
        setAutoUpgradeEnabled(false);
        message.info('自动升级已停止');
    };

    // 显示取消确认弹窗
    const showCancelConfirm = (action: 'download' | 'upgrade' | 'auto') => {
        setCancelAction(action);
        setIsCancelConfirmVisible(true);
    };

    // 确认取消操作
    const handleConfirmCancel = () => {
        if (cancelAction === 'download') {
            // 取消下载
            resetUpgradeState();
            message.success('已取消下载');
        } else if (cancelAction === 'upgrade') {
            // 取消升级
            resetUpgradeState();
            message.success('已取消升级');
        } else if (cancelAction === 'auto') {
            // 取消本次自动升级
            handleStopAutoUpgrade();
        }
        setIsCancelConfirmVisible(false);
    };

    // 自动升级状态轮询
    useEffect(() => {
        if (!autoUpgradeEnabled) {
            // 清理定时器
            if (autoStatusTimerRef.current) {
                clearTimeout(autoStatusTimerRef.current);
                autoStatusTimerRef.current = null;
            }
            if (autoProgressTimerRef.current) {
                clearInterval(autoProgressTimerRef.current);
                autoProgressTimerRef.current = null;
            }
            // 重置状态
            setAutoUpgradeStatus('latest');
            setAutoDownloadProgress(0);
            setAutoDownloadSpeed(0);
            _setAutoUpgradeProgress(0);
            setIsAutoUpgradeModalVisible(false);
            return;
        }

        // 开启自动升级时，清除在线升级的检查结果
        setHasNewVersion(false);
        setLatestVersion('');
        setIsLatestVersion(false);

        // 立即设置为状态3（当前版本为最新版本）
        setAutoUpgradeStatus('latest');

        // 开启自动升级，开始状态轮询：3→4→5→6→3
        const switchToNextStatus = (currentStatus: typeof autoUpgradeStatus) => {
            switch (currentStatus) {
                case 'latest':
                    // 状态3：当前版本为最新版本，10秒后切换到 waiting
                    autoStatusTimerRef.current = setTimeout(() => {
                        setAutoUpgradeStatus('waiting');
                        switchToNextStatus('waiting');
                    }, 10000);
                    break;
                case 'waiting':
                    // 状态4：发现新版本，等待执行任务，10秒后切换到 downloading
                    autoStatusTimerRef.current = setTimeout(() => {
                        setAutoUpgradeStatus('downloading');
                        setAutoDownloadProgress(0);
                        setAutoDownloadSpeed(0);

                        // 状态5：正在下载升级包，启动下载进度条（5秒）
                        autoProgressTimerRef.current = setInterval(() => {
                            setAutoDownloadProgress(prev => {
                                if (prev >= 100) {
                                    if (autoProgressTimerRef.current) {
                                        clearInterval(autoProgressTimerRef.current);
                                        autoProgressTimerRef.current = null;
                                    }
                                    setAutoDownloadSpeed(0);
                                    // 下载完成后延迟2秒切换到 upgrading
                                    autoStatusTimerRef.current = setTimeout(() => {
                                        setAutoUpgradeStatus('upgrading');
                                        _setAutoUpgradeProgress(0);
                                        // 进入状态6，打开升级弹窗
                                        setIsAutoUpgradeModalVisible(true);

                                        // 状态6：升级中，模拟升级过程（5秒）
                                        autoProgressTimerRef.current = setInterval(() => {
                                            _setAutoUpgradeProgress((prev: number) => {
                                                if (prev >= 100) {
                                                    if (autoProgressTimerRef.current) {
                                                        clearInterval(autoProgressTimerRef.current);
                                                        autoProgressTimerRef.current = null;
                                                    }
                                                    // 升级完成后延迟2秒切换回 latest（状态3）
                                                    autoStatusTimerRef.current = setTimeout(() => {
                                                        setAutoUpgradeStatus('latest');
                                                        // 回到状态3，关闭升级弹窗
                                                        setIsAutoUpgradeModalVisible(false);
                                                        switchToNextStatus('latest');
                                                    }, 2000);
                                                    return 100;
                                                }
                                                return prev + 10;
                                            });
                                        }, 100);
                                    }, 2000);
                                    return 100;
                                }
                                setAutoDownloadSpeed(parseFloat((Math.random() * (2.5 - 0.5) + 0.5).toFixed(2)));
                                return prev + 10;
                            });
                        }, 100);
                    }, 10000);
                    break;
            }
        };

        // 开始第一次轮询，从状态3开始
        switchToNextStatus('latest');

        return () => {
            if (autoStatusTimerRef.current) {
                clearTimeout(autoStatusTimerRef.current);
            }
            if (autoProgressTimerRef.current) {
                clearInterval(autoProgressTimerRef.current);
            }
        };
    }, [autoUpgradeEnabled]);

    useEffect(() => {
        autoInstallAfterDownloadRef.current = autoInstallAfterDownload;
    }, [autoInstallAfterDownload]);

    // 清理定时器
    useEffect(() => {
        return () => {
            if (downloadIntervalRef.current) {
                clearInterval(downloadIntervalRef.current);
            }
            if (uploadIntervalRef.current) {
                clearInterval(uploadIntervalRef.current);
            }
        };
    }, []);

    const weekDayOptions = [
        { label: '周一', value: 'monday' },
        { label: '周二', value: 'tuesday' },
        { label: '周三', value: 'wednesday' },
        { label: '周四', value: 'thursday' },
        { label: '周五', value: 'friday' },
        { label: '周六', value: 'saturday' },
        { label: '周日', value: 'sunday' }
    ];



    const contentList = {
        system: (
            <div style={{ maxWidth: 1280, margin: '0 auto' }}>
                <Row gutter={24} style={{ marginBottom: 16 }}>
                    <Col span={12}>
                        <div>
                            <h3 style={{ marginBottom: 16, marginLeft: 8 }}>在线升级</h3>
                            <div style={{ paddingLeft: 8 }}>
                                <Space>
                                    <Button onClick={handleCheckUpdate}>
                                        检查更新
                                    </Button>
                                    <Button
                                        type="primary"
                                        disabled={!hasNewVersion}
                                        onClick={() => {
                                            if (hasNewVersion) {
                                                setIsConfirmModalVisible(true);
                                            }
                                        }}
                                    >
                                        升级
                                    </Button>
                                </Space>
                            </div>
                        </div>
                    </Col>
                    <Col span={12}>
                        {/* 自动升级区域 */}
                        <div>
                            <h3 style={{ marginBottom: 16, marginLeft: 8 }}>
                                自动升级
                                <Tooltip title="自动升级旨在简化日常维护成本，需要开启及配置规则后使用，自动升级过程完全静默，不需要人工参与。">
                                    <ExclamationCircleOutlined style={{ color: '#1890ff', cursor: 'pointer', marginLeft: 8, fontSize: '14px' }} />
                                </Tooltip>
                            </h3>
                            <div style={{ paddingLeft: 8 }}>
                                {/* 配置按钮 */}
                                <Button
                                    icon={<SettingOutlined />}
                                    onClick={() => {
                                        // 打开弹窗时，初始化临时状态为实际状态
                                        setTempAutoUpgradeEnabled(autoUpgradeEnabled);
                                        setTempDownloadSpeedLimit(downloadSpeedLimit);
                                        // 检查当前时间范围
                                        checkTimeRangeWarning(upgradeTimeRules);
                                        setIsConfigModalOpen(true);
                                    }}
                                >
                                    自动升级配置
                                </Button>
                            </div>
                        </div>
                    </Col>
                </Row>

                {/* 统一状态显示区域 - 只显示一个最新状态 */}
                {(hasNewVersion || isLatestVersion || autoUpgradeEnabled || isOnlineUpgrading) && (
                    <div style={{ paddingLeft: 8 }}>
                        <Card
                            size="small"
                            style={{ marginBottom: 16, background: '#fafafa' }}
                        >
                            {/* 自动升级开启时显示状态3-6，关闭时显示状态1-2，两组状态完全独立 */}
                            {autoUpgradeEnabled ? (
                                // 自动升级已开启：显示状态3、4、5、6
                                autoUpgradeStatus === 'downloading' ? (
                                    // 状态5：正在下载（一行显示：文字 + 进度条 + 按钮）
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)', whiteSpace: 'nowrap' }}>
                                            自动升级：正在下载升级包...
                                        </span>
                                        <Progress
                                            percent={autoDownloadProgress}
                                            style={{ flex: 1, margin: 0 }}
                                            format={(percent) => (
                                                <>
                                                    <span style={{ color: '#1890ff' }}>{percent}%</span>
                                                    {autoDownloadProgress < 100 && autoDownloadSpeed > 0 && (
                                                        <span>{`\u00A0\u00A0\u00A0${autoDownloadSpeed.toFixed(2)} MB/s`}</span>
                                                    )}
                                                </>
                                            )}
                                        />
                                        <Button size="small" onClick={() => showCancelConfirm('auto')}>
                                            取消本次升级
                                        </Button>
                                    </div>
                                ) : autoUpgradeStatus === 'upgrading' ? (
                                    // 状态6：正在升级
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <SyncOutlined spin style={{ fontSize: '16px', color: '#1890ff' }} />
                                        <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>
                                            自动升级：正在升级系统...
                                        </span>
                                    </div>
                                ) : autoUpgradeStatus === 'waiting' ? (
                                    // 状态4：等待执行
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'space-between' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <SyncOutlined spin style={{ fontSize: '16px', color: '#1890ff' }} />
                                            <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>
                                                自动升级：发现新版本，等待执行任务
                                            </span>
                                        </div>
                                        <Button size="small" onClick={() => showCancelConfirm('auto')}>
                                            取消本次升级
                                        </Button>
                                    </div>
                                ) : (
                                    // 状态3：当前版本为最新版本
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <CheckCircleOutlined style={{ fontSize: '16px', color: '#1890ff' }} />
                                        <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>
                                            自动升级：当前版本为最新版本
                                        </span>
                                    </div>
                                )
                            ) : (
                                // 自动升级未开启：显示状态1、2，或在线升级的下载/升级进度
                                isOnlineUpgrading ? (
                                    currentStep === 'download' ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                                            <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)', whiteSpace: 'nowrap' }}>
                                                在线升级：正在下载升级包...
                                            </span>
                                            <Progress
                                                percent={downloadProgress}
                                                style={{ flex: 1, margin: 0 }}
                                                format={(percent) => (
                                                    <>
                                                        <span style={{ color: '#1890ff' }}>{percent}%</span>
                                                        {downloadProgress < 100 && downloadSpeed > 0 && (
                                                            <span>{`\u00A0\u00A0\u00A0${downloadSpeed.toFixed(2)} MB/s`}</span>
                                                        )}
                                                    </>
                                                )}
                                            />
                                            {downloadProgress < 100 ? (
                                                <>
                                                    <Checkbox
                                                        checked={autoInstallAfterDownload}
                                                        onChange={(e) => setAutoInstallAfterDownload(e.target.checked)}
                                                        style={{ whiteSpace: 'nowrap' }}
                                                    >
                                                        下载完成后自动安装
                                                    </Checkbox>
                                                    <Button size="small" onClick={() => showCancelConfirm('download')}>
                                                        取消下载
                                                    </Button>
                                                </>
                                            ) : (
                                                <>
                                                    <Button size="small" type="primary" onClick={handleStartUpgrade}>
                                                        开始升级
                                                    </Button>
                                                    <Button size="small" onClick={() => showCancelConfirm('upgrade')}>
                                                        取消升级
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    ) : currentStep === 'upgrade' ? (
                                        // 在线升级：正在升级
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <SyncOutlined spin style={{ fontSize: '16px', color: '#1890ff' }} />
                                            <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>
                                                在线升级：正在升级系统...
                                            </span>
                                        </div>
                                    ) : null
                                )
                                    : hasNewVersion ? (
                                        // 状态2：发现新版本
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>在线升级：发现新版本</span>
                                            <Tag color="blue">{latestVersion}</Tag>
                                        </div>
                                    ) : isLatestVersion ? (
                                        // 状态1：当前版本为最新版本
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <CheckCircleOutlined style={{ fontSize: '16px', color: '#1890ff' }} />
                                            <span style={{ fontSize: '14px', color: 'rgba(0, 0, 0, 0.85)' }}>在线升级：当前系统版本为最新版本</span>
                                        </div>
                                    ) : null
                            )}
                        </Card>
                    </div>
                )}

                <Divider style={{ marginTop: 24 }} />

                {/* 本地升级区域 */}
                <div>
                    <h3 style={{ marginBottom: 16, marginLeft: 8 }}>本地升级</h3>
                    <div style={{ paddingLeft: 8 }}>
                        <Space style={{ width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Space>
                                <Upload
                                    beforeUpload={handleFileUpload}
                                    showUploadList={false}
                                    accept=".bin,.tar.gz,.zip"
                                >
                                    <Button icon={<UploadOutlined />}>
                                        上传文件
                                    </Button>
                                </Upload>
                                <Button
                                    type="primary"
                                    disabled={!uploadedFile}
                                    onClick={() => {
                                        if (uploadedFile) {
                                            handleLocalUpgrade();
                                        }
                                    }}
                                >
                                    升级
                                </Button>
                            </Space>
                            <div></div>
                        </Space>

                        {uploadedFile && (
                            <div style={{ marginTop: 16 }}>
                                <Card size="small" style={{ background: '#fafafa' }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>已选择文件：</span>
                                            <Tag color="blue">{uploadedFile.name}</Tag>
                                            <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '12px' }}>
                                                ({(uploadedFile.size / 1024 / 1024).toFixed(2)} MB)
                                            </span>
                                        </div>
                                        <Button
                                            type="text"
                                            size="small"
                                            onClick={handleRemoveFile}
                                            style={{ color: '#ff4d4f' }}
                                        >
                                            移除
                                        </Button>
                                    </div>
                                </Card>
                            </div>
                        )}

                        <div style={{
                            background: '#e6f4ff',
                            padding: '12px',
                            borderRadius: '6px',
                            border: '1px solid #91caff',
                            lineHeight: '1.6',
                            fontSize: '14px',
                            marginTop: '16px',
                            maxWidth: '100%'
                        }}>
                            <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)', wordBreak: 'break-word' }}>
                                注意：请确保系统升级文件有效，并来自官方渠道。系统升级文件格式为 ***.img。升级过程中，请勿刷新或退出当前页面。
                            </p>
                        </div>
                    </div>
                </div>

                <Divider />

                {/* 通过FTP服务器升级区域 */}
                <div>
                    <h3 style={{ marginBottom: 16, marginLeft: 8 }}>通过FTP服务器升级</h3>
                    <div style={{ paddingLeft: 8 }}>
                        <Form
                            form={ftpForm}
                            layout="vertical"
                            style={{ maxWidth: 600 }}
                            initialValues={{
                                protocol: 'SFTP',
                                path: '',
                                username: '',
                                password: ''
                            }}
                        >
                            <Form.Item
                                name="protocol"
                                rules={[{ required: true, message: '请选择协议类型' }]}
                            >
                                <LabelSelect
                                    label="协议类型"
                                    required
                                    labelWidth={90}
                                    value={ftpProtocol}
                                    onChange={(value) => setFtpProtocol(value as 'SFTP' | 'FTP')}
                                    options={[
                                        { label: 'SFTP', value: 'SFTP' },
                                        { label: 'FTP', value: 'FTP' }
                                    ]}
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>

                            <Form.Item
                                name="path"
                                rules={[
                                    { required: true, message: '请输入升级包路径' },
                                    { pattern: /^[\/\w\-\.]+$/, message: '请输入有效的路径格式' }
                                ]}
                            >
                                <LabelInput
                                    label="升级包路径"
                                    required
                                    labelWidth={90}
                                    placeholder="请输入升级包在服务器上的完整路径，如：/upgrade/package.bin"
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>

                            <Form.Item
                                name="username"
                                rules={[
                                    { required: true, message: '请输入登录名' },
                                    { min: 1, max: 50, message: '登录名长度应在1-50个字符之间' }
                                ]}
                            >
                                <LabelInput
                                    label="登录名"
                                    required
                                    labelWidth={90}
                                    placeholder="请输入FTP服务器登录名"
                                    style={{ width: '100%' }}
                                />
                            </Form.Item>

                            <Form.Item
                                name="password"
                                rules={[
                                    { required: true, message: '请输入登录密码' },
                                    { min: 6, message: '密码长度至少6个字符' }
                                ]}
                            >
                                <Input.Password
                                    placeholder="请输入FTP服务器登录密码"
                                    style={{ width: '100%', paddingLeft: 8 }}
                                    prefix={
                                        <span style={{
                                            display: 'inline-block',
                                            width: '86px',
                                            marginRight: 17,
                                            color: 'rgba(0, 0, 0, 0.45)'
                                        }}>
                                            <span style={{
                                                color: '#ff4d4f',
                                                marginRight: 4,
                                                fontFamily: 'SimSun, sans-serif'
                                            }}>*</span>
                                            登录密码
                                        </span>
                                    }
                                />
                            </Form.Item>

                            <Form.Item>
                                <Space>
                                    <Button type="primary" onClick={handleFtpUpgrade}>
                                        升级
                                    </Button>
                                    <Button onClick={handleFtpReset}>
                                        重置
                                    </Button>
                                </Space>
                            </Form.Item>
                        </Form>

                        {/* FTP升级说明 */}
                        <div style={{
                            background: '#e6f4ff',
                            padding: '12px',
                            borderRadius: '6px',
                            border: '1px solid #91caff',
                            lineHeight: '1.6',
                            fontSize: '14px',
                            marginTop: '16px',
                            maxWidth: '100%'
                        }}>
                            <p style={{ margin: 0, color: 'rgba(0, 0, 0, 0.65)', wordBreak: 'break-word' }}>
                                注意事项：1.请在外部设置好SFTP/FTP服务器，并将升级包放在相应的目录下。2.请正确填写用户名和密码。
                            </p>
                        </div>
                    </div>
                </div>

                {/* 自动升级配置弹窗 */}
                <Modal
                    title="自动升级配置"
                    open={isConfigModalOpen}
                    onCancel={() => {
                        setIsConfigModalOpen(false);
                        // 取消时恢复临时状态为实际状态
                        setTempAutoUpgradeEnabled(autoUpgradeEnabled);
                        setTempDownloadSpeedLimit(downloadSpeedLimit);
                        // 重置警告状态
                        setTimeRangeWarning(false);
                    }}
                    onOk={() => {
                        // 保存时将临时状态同步到实际状态
                        setAutoUpgradeEnabled(tempAutoUpgradeEnabled);
                        setDownloadSpeedLimit(tempDownloadSpeedLimit);
                        message.success('配置已保存');
                        setIsConfigModalOpen(false);
                        // 重置警告状态
                        setTimeRangeWarning(false);
                    }}
                    width={900}
                    okText="保存"
                    cancelText="取消"
                >
                    <div>
                        {/* 总开关 */}
                        <div style={{ marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #f0f0f0' }}>
                            <Space>
                                <span style={{ fontSize: '14px', fontWeight: 500 }}>自动升级</span>
                                <Switch
                                    checked={tempAutoUpgradeEnabled}
                                    onChange={(checked) => setTempAutoUpgradeEnabled(checked)}
                                />
                            </Space>
                        </div>

                        {/* 允许升级时间配置 */}
                        <div style={{ marginBottom: 24 }}>
                            <div style={{ marginBottom: 16 }}>
                                <Space>
                                    <span>允许升级时间</span>
                                    <Tooltip title="设置升级系统的时间范围，建议时间预留1小时以上，以保证升级可以正常执行完成。">
                                        <ExclamationCircleOutlined style={{ color: '#1890ff', cursor: 'pointer' }} />
                                    </Tooltip>
                                </Space>
                            </div>

                            {/* 允许升级时间规则 */}
                            <div>
                                <div>
                                    {upgradeTimeRules.map((rule, index) => (
                                        <div key={rule.id} style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '16px',
                                            marginBottom: '12px',
                                            padding: '12px',
                                            background: '#fafafa',
                                            borderRadius: '6px',
                                            opacity: tempAutoUpgradeEnabled ? 1 : 0.5,
                                            flexWrap: 'wrap'
                                        }}>
                                            <span style={{ minWidth: '60px', whiteSpace: 'nowrap' }}>升级时间范围 </span>
                                            <Select
                                                value={rule.weekDay}
                                                onChange={(value) => updateUpgradeTimeRule(rule.id, 'weekDay', value)}
                                                style={{ minWidth: 200, flex: '1 1 auto', maxWidth: 460 }}
                                                options={weekDayOptions}
                                                mode="multiple"
                                                placeholder="选择星期"
                                                maxTagCount="responsive"
                                                disabled={!tempAutoUpgradeEnabled}
                                            />
                                            <span style={{ whiteSpace: 'nowrap' }}>从</span>
                                            <TimePicker
                                                value={rule.startTime}
                                                onChange={(time) => updateUpgradeTimeRule(rule.id, 'startTime', time)}
                                                format="HH:mm"
                                                placeholder="开始时间"
                                                disabled={!tempAutoUpgradeEnabled}
                                            />
                                            <span style={{ whiteSpace: 'nowrap' }}>到</span>
                                            <TimePicker
                                                value={rule.endTime}
                                                onChange={(time) => updateUpgradeTimeRule(rule.id, 'endTime', time)}
                                                format="HH:mm"
                                                placeholder="结束时间"
                                                disabled={!tempAutoUpgradeEnabled}
                                            />
                                            {index > 0 && (
                                                <Button
                                                    type="text"
                                                    icon={<DeleteOutlined />}
                                                    onClick={() => removeUpgradeTimeRule(rule.id)}
                                                    style={{ color: 'rgba(0, 0, 0, 0.25)' }}
                                                    disabled={!tempAutoUpgradeEnabled}
                                                />
                                            )}
                                        </div>
                                    ))}

                                </div>
                            </div>

                            {/* 时间范围警告提示 */}
                            {timeRangeWarning && (
                                <div style={{
                                    marginTop: '12px',
                                    padding: '12px',
                                    background: '#fff7e6',
                                    border: '1px solid #ffd591',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}>
                                    <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: '14px' }} />
                                    <span style={{ color: 'rgba(0, 0, 0, 0.65)', fontSize: '14px' }}>
                                        建议时间预留1小时以上，以保证升级可以正常执行完成。
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* 下载速度限制配置 */}
                        <div style={{ marginBottom: 24 }}>
                            <div style={{ marginBottom: 16 }}>
                                <span>下载速度限制</span>
                            </div>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px',
                                padding: '12px',
                                background: '#fafafa',
                                borderRadius: '6px',
                                opacity: tempAutoUpgradeEnabled ? 1 : 0.5
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <LabelInput
                                        label="速度限制"
                                        labelWidth={70}
                                        type="number"
                                        min={0}
                                        value={tempDownloadSpeedLimit}
                                        onChange={(e) => setTempDownloadSpeedLimit(Number(e.target.value))}
                                        placeholder="请输入速度限制"
                                        suffix="KB/s"
                                        disabled={!tempAutoUpgradeEnabled}
                                        style={{ width: '280px' }}
                                    />
                                    <span style={{ color: 'rgba(0, 0, 0, 0.45)', fontSize: '14px', whiteSpace: 'nowrap' }}>
                                        (0表示不限制)
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </Modal>
            </div>
        ),

        rules: (
            <div>
                {/* 规则库升级内容 */}
            </div>
        ),
    };

    return (
        <div>
            <style>{`
                .upgrade-card-content {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .upgrade-card-content h3 {
                    margin: 0;
                    white-space: nowrap;
                }

                .upgrade-card-data-group {
                    display: flex;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .upgrade-card-data-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-shrink: 0;
                    white-space: nowrap;
                }

                /* 容器查询：当卡片容器宽度 > 489px 时，所有内容横向排列 */
                @container (min-width: 489px) {
                    .upgrade-card-content {
                        flex-direction: row;
                        gap: 16px; /* Added gap */
                        align-items: center;
                    }

                    .upgrade-card-data-group {
                        flex-wrap: nowrap;
                    }
                }

                /* 容器查询：当卡片容器宽度在 397px ~ 488px 之间时，标题一行，数据一行 */
                @container (min-width: 397px) and (max-width: 488px) {
                    .upgrade-card-data-group {
                        flex-wrap: nowrap;
                    }
                }

                /* 容器查询：当卡片容器宽度 ≤ 396px 时，标题、数据1、数据2 各占一行 */
                @container (max-width: 396px) {
                    .upgrade-card-data-group {
                        flex-direction: column;
                        width: 100%;
                    }

                    .upgrade-card-data-item {
                        width: 100%;
                    }
                }

                /* 为 Card 添加容器查询支持 */
                .upgrade-card-wrapper {
                    container-type: inline-size;
                }
            `}</style>
            {/* 上部分区域 - 根据权限动态调整布局 */}
            <Row gutter={24} style={{ marginBottom: '24px' }}>
                <Col span={selectedPermissions.includes('rule_detection') ? 12 : 24}>
                    <Card className="upgrade-card-wrapper">
                        <div className="upgrade-card-content">
                            <h3>系统版本</h3>
                            <div className="upgrade-card-data-group">
                                <div className="upgrade-card-data-item">
                                    <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>系统版本号：</span>
                                    <Tag color="blue">V9.0.1-R1</Tag>
                                </div>
                                <div className="upgrade-card-data-item">
                                    <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>自动升级：</span>
                                    <Tag color="success">已启用</Tag>
                                </div>
                            </div>
                        </div>
                    </Card>
                </Col>
                {/* 规则库版本卡片 - 根据权限控制 */}
                {selectedPermissions.includes('rule_detection') && (
                    <Col span={12}>
                        <Card className="upgrade-card-wrapper">
                            <div className="upgrade-card-content">
                                <h3>规则库版本</h3>
                                <div className="upgrade-card-data-group">
                                    <div className="upgrade-card-data-item">
                                        <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>规则库版本号：</span>
                                        <Tag color="blue">9.270</Tag>
                                    </div>
                                    <div className="upgrade-card-data-item">
                                        <span style={{ color: 'rgba(0, 0, 0, 0.65)' }}>自动升级：</span>
                                        <Tag color="error">未启用</Tag>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </Col>
                )}
            </Row>

            {/* 下部分Tab卡片区域 */}
            <Card
                tabList={tabList}
                activeTabKey={activeTabKey}
                onTabChange={onTabChange}
                tabProps={{
                    size: 'large',
                }}
            >
                {contentList[activeTabKey as keyof typeof contentList]}
            </Card>

            {/* 本地升级进度模态对话框 */}
            <Modal
                open={isLocalUpgradeModalVisible}
                footer={null}
                closable={false}
                maskClosable={false}
                width={500}
            >
                <div style={{ padding: '20px 0' }}>
                    {localCurrentStep === 'upload' && (
                        <div>
                            <div style={{ marginBottom: 16 }}>
                                <h4>正在上传升级文件...</h4>
                                <p style={{ color: 'rgba(0, 0, 0, 0.65)', margin: 0 }}>
                                    正在上传文件 {uploadedFile?.name}
                                </p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <Progress
                                    percent={uploadProgress}
                                    status={uploadProgress === 100 ? 'success' : 'active'}
                                    style={{ flex: 1 }}
                                />
                                <Button
                                    type="text"
                                    icon={isUploadPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
                                    onClick={handlePauseResumeUpload}
                                    disabled={uploadProgress === 100}
                                    style={{
                                        color: isUploadPaused ? '#52c41a' : '#1890ff',
                                        fontSize: '16px'
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {localCurrentStep === 'upgrade' && (
                        <div>
                            <div style={{ marginBottom: 16 }}>
                                <h4>正在升级系统...</h4>
                                <p style={{ color: 'rgba(0, 0, 0, 0.65)', margin: 0 }}>
                                    正在安装本地升级文件，请勿关闭系统
                                </p>
                            </div>
                            <Progress
                                percent={localUpgradeProgress}
                                status={localUpgradeProgress === 100 ? 'success' : 'active'}
                            />
                        </div>
                    )}
                </div>
            </Modal>

            {/* 升级确认弹窗 */}
            <Modal
                title="升级确认"
                open={isConfirmModalVisible}
                onOk={handleUpgrade}
                onCancel={() => setIsConfirmModalVisible(false)}
                okText="确定"
                cancelText="取消"
                width={800}
            >
                <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '24px' }}>
                    <div style={{ marginBottom: 16 }}>
                        <h4 style={{ margin: '0 0 12px 0' }}>更新内容：</h4>
                        <div style={{
                            background: '#e6f7ff',
                            padding: '12px',
                            borderRadius: '6px',
                            border: '1px solid #91d5ff',
                            lineHeight: '1.6',
                            fontSize: '14px'
                        }}>
                            <p style={{ margin: '0 0 8px 0' }}>1. 新增UDP阻断功能，作为TCP阻断的补充，进一步完善网络安全防护体系。</p>
                            <p style={{ margin: '0 0 8px 0' }}>2. 优化应用隐身时间戳检验机制，将时间窗口从3分钟缩短至30秒，有效防止重放攻击。</p>
                            <p style={{ margin: '0 0 8px 0' }}>3. KCM支持设备位置变更监控，当K01位置发生变化时，可通过配置邮箱接收通知。</p>
                            <p style={{ margin: '0 0 8px 0' }}>4. 支持磁盘挂载功能，针对双硬盘设备，当日志存储量过大时，可通过SSH命令进行磁盘挂载以扩展存储容量。</p>
                        </div>
                    </div>
                    <div>
                        <h4 style={{ margin: '0 0 12px 0' }}>升级须知：</h4>
                        <div style={{
                            background: '#fff1f0',
                            padding: '12px',
                            borderRadius: '6px',
                            border: '1px solid #ffccc7',
                            lineHeight: '1.6',
                            fontSize: '14px'
                        }}>
                            <p style={{ margin: 0, color: '#cf1322' }}>1. 升级过程中会重启设备，串联模式需要提前断开设备。</p>
                        </div>
                    </div>
                </div>
                <Checkbox
                    checked={autoInstallAfterDownload}
                    onChange={(e) => setAutoInstallAfterDownload(e.target.checked)}
                >
                    下载完成后自动安装
                </Checkbox>
            </Modal>

            {/* 自动升级进度模态对话框 */}
            <Modal
                open={isAutoUpgradeModalVisible}
                footer={null}
                closable={false}
                maskClosable={false}
                width={500}
            >
                <div>
                    <div style={{ marginBottom: 16 }}>
                        <h4>正在升级系统...</h4>
                        <p style={{ color: 'rgba(0, 0, 0, 0.65)', margin: 0 }}>
                            正在自动升级系统，请勿关闭浏览器和设备
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <Spin tip="正在升级系统..." size="large" />
                    </div>
                </div>
            </Modal>

            {/* 在线升级进度模态对话框 */}
            <Modal
                open={isOnlineUpgradeModalVisible}
                footer={null}
                closable={false}
                maskClosable={false}
                width={500}
            >
                <div>
                    <div style={{ marginBottom: 16 }}>
                        <h4>正在升级系统...</h4>
                        <p style={{ color: 'rgba(0, 0, 0, 0.65)', margin: 0 }}>
                            正在升级系统，请勿关闭浏览器和设备
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <Spin tip="正在升级系统..." size="large" />
                    </div>
                </div>
            </Modal>

            {/* 取消操作确认弹窗 */}
            <Modal
                title="确认取消"
                open={isCancelConfirmVisible}
                onOk={handleConfirmCancel}
                onCancel={() => setIsCancelConfirmVisible(false)}
                okText="确定"
                cancelText="取消"
                width={400}
            >
                <div style={{ padding: '8px 0' }}>
                    <ExclamationCircleOutlined style={{ color: '#faad14', fontSize: '22px', marginRight: '12px' }} />
                    <span style={{ fontSize: '14px' }}>
                        {cancelAction === 'download' && '确定要取消下载吗？'}
                        {cancelAction === 'upgrade' && '确定要取消升级吗？'}
                        {cancelAction === 'auto' && '确定要取消本次自动升级吗？'}
                    </span>
                </div>
            </Modal>

        </div>
    );
};

export default UpgradeManagement; 