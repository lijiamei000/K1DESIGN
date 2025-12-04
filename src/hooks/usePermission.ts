/**
 * 权限检查 Hook
 * 用于在组件中检查当前模拟的角色和权限
 */
import { useAuthSimulation, RoleType, PermissionType } from '@/contexts/AuthSimulationContext';

export const usePermission = () => {
  const { selectedRole, selectedPermissions } = useAuthSimulation();

  /**
   * 检查是否有指定角色
   */
  const hasRole = (role: RoleType): boolean => {
    return selectedRole === role;
  };

  /**
   * 检查是否有指定权限
   */
  const hasPermission = (permission: PermissionType): boolean => {
    return selectedPermissions.includes(permission);
  };

  /**
   * 检查是否有任一权限
   */
  const hasAnyPermission = (permissions: PermissionType[]): boolean => {
    return permissions.some(permission => selectedPermissions.includes(permission));
  };

  /**
   * 检查是否有所有权限
   */
  const hasAllPermissions = (permissions: PermissionType[]): boolean => {
    return permissions.every(permission => selectedPermissions.includes(permission));
  };

  /**
   * 检查是否是管理员
   */
  const isAdmin = (): boolean => {
    return selectedRole === 'admin';
  };

  return {
    selectedRole,
    selectedPermissions,
    hasRole,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin
  };
};
