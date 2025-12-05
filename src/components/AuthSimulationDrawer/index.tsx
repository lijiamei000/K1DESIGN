import React from 'react';
import { Drawer, Radio, Checkbox, Space, Divider, Button } from 'antd';
import { useAuthSimulation, MODEL_LABELS, ROLE_LABELS, PERMISSION_LABELS, ModelType, RoleType, PermissionType } from '@/contexts/AuthSimulationContext';
import styles from './index.module.less';

const AuthSimulationDrawer: React.FC = () => {
  const {
    isDrawerOpen,
    closeDrawer,
    selectedModel,
    selectedRole,
    selectedPermissions,
    setModel,
    setRole,
    togglePermission,
    resetToDefault
  } = useAuthSimulation();

  // 型号选项
  const modelOptions = Object.entries(MODEL_LABELS).map(([value, label]) => ({
    label,
    value: value as ModelType
  }));

  // 角色选项
  const roleOptions = Object.entries(ROLE_LABELS).map(([value, label]) => ({
    label,
    value: value as RoleType
  }));

  // 权限选项
  const permissionOptions = Object.entries(PERMISSION_LABELS).map(([value, label]) => ({
    label,
    value: value as PermissionType
  }));

  return (
    <Drawer
      title="授权模拟"
      placement="right"
      width={360}
      onClose={closeDrawer}
      open={isDrawerOpen}
      className={styles.authDrawer}
      styles={{
        body: {
          padding: '24px'
        }
      }}
      extra={
        <Button type="link" size="small" onClick={resetToDefault}>
          重置默认
        </Button>
      }
    >
      <div className={styles.drawerContent}>
        {/* 快捷型号模拟部分 */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>快捷型号模拟</div>
          <Radio.Group
            value={selectedModel}
            onChange={(e) => setModel(e.target.value)}
            className={styles.modelGroup}
          >
            <Space direction="vertical" size={12}>
              {modelOptions.map(option => (
                <Radio key={option.value} value={option.value}>
                  {option.label}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        </div>

        <Divider />

        {/* 角色模拟部分 */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>角色模拟</div>
          <Radio.Group
            value={selectedRole}
            onChange={(e) => setRole(e.target.value)}
            className={styles.roleGroup}
          >
            <Space direction="vertical" size={12}>
              {roleOptions.map(option => (
                <Radio key={option.value} value={option.value}>
                  {option.label}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
        </div>

        <Divider />

        {/* 权限控制部分 */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>权限控制</div>
          <Checkbox.Group
            value={selectedPermissions}
            className={styles.permissionGroup}
          >
            <Space direction="vertical" size={12}>
              {permissionOptions.map(option => (
                <Checkbox
                  key={option.value}
                  value={option.value}
                  onChange={() => togglePermission(option.value)}
                >
                  {option.label}
                </Checkbox>
              ))}
            </Space>
          </Checkbox.Group>
        </div>

        {/* 当前配置预览 */}
        <Divider />
        <div className={styles.preview}>
          <div className={styles.previewTitle}>当前配置</div>
          <div className={styles.previewContent}>
            <div className={styles.previewItem}>
              <span className={styles.previewLabel}>型号:</span>
              <span className={styles.previewValue}>{MODEL_LABELS[selectedModel]}</span>
            </div>
            <div className={styles.previewItem}>
              <span className={styles.previewLabel}>角色:</span>
              <span className={styles.previewValue}>{ROLE_LABELS[selectedRole]}</span>
            </div>
            <div className={styles.previewItem}>
              <span className={styles.previewLabel}>权限:</span>
              <span className={styles.previewValue}>
                {selectedPermissions.length === 0
                  ? '无'
                  : `${selectedPermissions.length}项已启用`}
              </span>
            </div>
          </div>
          <div className={styles.notice}>
            该页面非K01功能，属于原型的控制模拟配置。
          </div>
        </div>
      </div>
    </Drawer>
  );
};

export default AuthSimulationDrawer;
