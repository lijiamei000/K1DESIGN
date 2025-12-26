import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

// 角色类型定义
export type RoleType = 'admin' | 'account' | 'api' | 'audit';

// 型号类型定义
export type ModelType = 'standard' | 'sangfor';

// 权限类型定义
export type PermissionType =
  | 'app_stealth'          // 应用隐身
  | 'weak_password_alert'  // 弱口令登录告警
  | 'ip_access_control'    // IP访问控制
  | 'anti_mapping'         // 反测绘
  | 'rule_detection'       // 规则检测
  | 'pacp_retention'       // PACP留存
  | 'kv_linkage'           // KV联动
  | 'policy_control';      // 策略控制

// 异常模拟类型定义
export type ExceptionType =
  | 'hardware_auth'        // 硬件授权
  | 'software_auth';       // 软件授权

// 授权模拟状态接口
interface AuthSimulationState {
  isDrawerOpen: boolean;
  selectedModel: ModelType;
  selectedRole: RoleType;
  selectedPermissions: PermissionType[];
  selectedExceptions: ExceptionType[];
}

// 上下文类型定义
interface AuthSimulationContextType extends AuthSimulationState {
  openDrawer: () => void;
  closeDrawer: () => void;
  setModel: (model: ModelType) => void;
  setRole: (role: RoleType) => void;
  togglePermission: (permission: PermissionType) => void;
  setPermissions: (permissions: PermissionType[]) => void;
  toggleException: (exception: ExceptionType) => void;
  setExceptions: (exceptions: ExceptionType[]) => void;
  resetToDefault: () => void;
}

// 型号对应的权限配置
export const MODEL_PERMISSIONS: Record<ModelType, PermissionType[]> = {
  standard: [
    'app_stealth',
    'weak_password_alert',
    'ip_access_control',
    'rule_detection',
    'kv_linkage',
    'policy_control'
  ],
  sangfor: []
};

// 默认状态
const DEFAULT_STATE: AuthSimulationState = {
  isDrawerOpen: false,
  selectedModel: 'standard',
  selectedRole: 'admin',
  selectedPermissions: [
    'app_stealth',
    'weak_password_alert',
    'ip_access_control',
    'anti_mapping',
    'rule_detection',
    'pacp_retention',
    'kv_linkage',
    'policy_control'
  ],
  selectedExceptions: []
};

// 创建上下文
const AuthSimulationContext = createContext<AuthSimulationContextType | null>(null);

// Provider Props
interface AuthSimulationProviderProps {
  children: ReactNode;
}

// Provider 组件
export const AuthSimulationProvider: React.FC<AuthSimulationProviderProps> = ({ children }) => {
  // 从 sessionStorage 读取初始状态
  const getInitialState = (): AuthSimulationState => {
    try {
      const savedState = sessionStorage.getItem('authSimulation');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        return {
          isDrawerOpen: false, // 抽屉状态不持久化
          selectedModel: parsed.selectedModel || DEFAULT_STATE.selectedModel,
          selectedRole: parsed.selectedRole || DEFAULT_STATE.selectedRole,
          selectedPermissions: parsed.selectedPermissions || DEFAULT_STATE.selectedPermissions,
          selectedExceptions: parsed.selectedExceptions || DEFAULT_STATE.selectedExceptions
        };
      }
    } catch (error) {
      console.error('Failed to load auth simulation state:', error);
    }
    return DEFAULT_STATE;
  };

  const [state, setState] = useState<AuthSimulationState>(getInitialState);

  // 保存状态到 sessionStorage
  const saveState = useCallback((newState: AuthSimulationState) => {
    try {
      sessionStorage.setItem('authSimulation', JSON.stringify({
        selectedModel: newState.selectedModel,
        selectedRole: newState.selectedRole,
        selectedPermissions: newState.selectedPermissions,
        selectedExceptions: newState.selectedExceptions
      }));
    } catch (error) {
      console.error('Failed to save auth simulation state:', error);
    }
  }, []);

  // 打开抽屉
  const openDrawer = useCallback(() => {
    setState(prev => ({ ...prev, isDrawerOpen: true }));
  }, []);

  // 关闭抽屉
  const closeDrawer = useCallback(() => {
    setState(prev => ({ ...prev, isDrawerOpen: false }));
  }, []);

  // 设置型号
  const setModel = useCallback((model: ModelType) => {
    setState(prev => {
      const newPermissions = MODEL_PERMISSIONS[model];
      const newState = {
        ...prev,
        selectedModel: model,
        selectedPermissions: newPermissions
      };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 设置角色
  const setRole = useCallback((role: RoleType) => {
    setState(prev => {
      const newState = { ...prev, selectedRole: role };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 切换单个权限
  const togglePermission = useCallback((permission: PermissionType) => {
    setState(prev => {
      const newPermissions = prev.selectedPermissions.includes(permission)
        ? prev.selectedPermissions.filter(p => p !== permission)
        : [...prev.selectedPermissions, permission];

      const newState = { ...prev, selectedPermissions: newPermissions };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 设置权限列表
  const setPermissions = useCallback((permissions: PermissionType[]) => {
    setState(prev => {
      const newState = { ...prev, selectedPermissions: permissions };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 切换单个异常
  const toggleException = useCallback((exception: ExceptionType) => {
    setState(prev => {
      const newExceptions = prev.selectedExceptions.includes(exception)
        ? prev.selectedExceptions.filter(e => e !== exception)
        : [...prev.selectedExceptions, exception];

      const newState = { ...prev, selectedExceptions: newExceptions };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 设置异常列表
  const setExceptions = useCallback((exceptions: ExceptionType[]) => {
    setState(prev => {
      const newState = { ...prev, selectedExceptions: exceptions };
      saveState(newState);
      return newState;
    });
  }, [saveState]);

  // 重置为默认状态
  const resetToDefault = useCallback(() => {
    setState(DEFAULT_STATE);
    saveState(DEFAULT_STATE);
  }, [saveState]);

  const value: AuthSimulationContextType = {
    ...state,
    openDrawer,
    closeDrawer,
    setModel,
    setRole,
    togglePermission,
    setPermissions,
    toggleException,
    setExceptions,
    resetToDefault
  };

  return (
    <AuthSimulationContext.Provider value={value}>
      {children}
    </AuthSimulationContext.Provider>
  );
};

// 自定义 Hook
export const useAuthSimulation = (): AuthSimulationContextType => {
  const context = useContext(AuthSimulationContext);
  if (!context) {
    throw new Error('useAuthSimulation must be used within AuthSimulationProvider');
  }
  return context;
};

// 导出类型和常量供其他组件使用
export const MODEL_LABELS: Record<ModelType, string> = {
  standard: '标品（千兆万兆）',
  sangfor: '深信服版（K01-S-1000）'
};

export const ROLE_LABELS: Record<RoleType, string> = {
  admin: 'admin',
  account: 'account',
  api: 'api',
  audit: 'audit'
};

export const PERMISSION_LABELS: Record<PermissionType, string> = {
  app_stealth: '应用隐身',
  weak_password_alert: '弱口令登录告警',
  ip_access_control: 'IP访问控制',
  anti_mapping: '反测绘监测告警',
  rule_detection: '规则检测',
  pacp_retention: 'PACP留存',
  kv_linkage: 'KV联动',
  policy_control: '策略控制'
};

export const EXCEPTION_LABELS: Record<ExceptionType, string> = {
  hardware_auth: '硬件授权',
  software_auth: '软件授权'
};
