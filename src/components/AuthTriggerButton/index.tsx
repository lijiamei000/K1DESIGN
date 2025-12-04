import React from 'react';
import { SettingOutlined } from '@ant-design/icons';
import { useAuthSimulation } from '@/contexts/AuthSimulationContext';
import styles from './index.module.less';

const AuthTriggerButton: React.FC = () => {
  const { openDrawer } = useAuthSimulation();

  return (
    <div className={styles.triggerButton} onClick={openDrawer}>
      <SettingOutlined className={styles.icon} />
    </div>
  );
};

export default AuthTriggerButton;
