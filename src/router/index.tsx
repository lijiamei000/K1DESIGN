import React, { Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Login from '../pages/Login';

// Helper for lazy loading with a fallback
const lazyLoad = (Component: React.LazyExoticComponent<React.FC<{}>>) => (
  <Suspense fallback={<div>Loading...</div>}>
    <Component />
  </Suspense>
);

// Dynamically import all pages from the pages directory
const About = React.lazy(() => import('../pages/About'));
const AntiMappingAssets = React.lazy(() => import('../pages/AntiMappingAssets'));
const AntiMappingLogs = React.lazy(() => import('../pages/AntiMappingLogs'));
const AntiMappingSources = React.lazy(() => import('../pages/AntiMappingSources'));
const AntiMappingStrategy = React.lazy(() => import('../pages/AntiMappingStrategy'));
const AppStealthLogs = React.lazy(() => import('../pages/AppStealthLogs'));
const AssetList = React.lazy(() => import('../pages/AssetList'));
const AssetManagement = React.lazy(() => import('../pages/AssetManagement'));
const AttackedIpAnalysis = React.lazy(() => import('../pages/AttackedIpAnalysis'));
const AttackClues = React.lazy(() => import('../pages/AttackClues'));
const ExternalClues = React.lazy(() => import('../pages/ExternalClues'));
const ControlledHostAnalysis = React.lazy(() => import('../pages/ControlledHostAnalysis'));
const ExternalTargetAnalysis = React.lazy(() => import('../pages/ExternalTargetAnalysis'));
const AttackIpAnalysis = React.lazy(() => import('../pages/AttackIpAnalysis'));
const AttackLogs = React.lazy(() => import('../pages/AttackLogs'));
const AttackPolicy = React.lazy(() => import('../pages/AttackPolicy'));
const AttackPolicyRules = React.lazy(() => import('../pages/AttackPolicyRules'));
const Backup = React.lazy(() => import('../pages/Backup'));
const BlackWhiteList = React.lazy(() => import('../pages/BlackWhiteList'));
const CloudIntelligenceConfig = React.lazy(() => import('../pages/CloudIntelligenceConfig'));
const Dashboard = React.lazy(() => import('../pages/Dashboard'));
const ExternalLogs = React.lazy(() => import('../pages/ExternalLogs'));
const ExternalPolicy = React.lazy(() => import('../pages/ExternalPolicy'));
const FalsePositive = React.lazy(() => import('../pages/FalsePositive'));
const ForensicsRules = React.lazy(() => import('../pages/ForensicsRules'));
const License = React.lazy(() => import('../pages/License'));
const MaintenanceTools = React.lazy(() => import('../pages/MaintenanceTools'));
const OutboundLogs = React.lazy(() => import('../pages/OutboundLogs'));
const OutboundTrafficConfig = React.lazy(() => import('../pages/OutboundTrafficConfig'));
const PasswordPolicy = React.lazy(() => import('../pages/PasswordPolicy'));
const PublicIntelligence = React.lazy(() => import('../pages/PublicIntelligence'));
const Reports = React.lazy(() => import('../pages/Reports'));
const SyslogConfig = React.lazy(() => import('../pages/SyslogConfig'));
const ThreatIntelligenceDetail = React.lazy(() => import('../pages/ThreatIntelligenceDetail'));
const ThreatIntelligenceDetailNoData = React.lazy(() => import('../pages/ThreatIntelligenceDetailNoData'));
const ThreatIntelligenceDetailV2 = React.lazy(() => import('../pages/ThreatIntelligenceDetailV2'));
const ThreatIntelligenceTrace = React.lazy(() => import('../pages/ThreatIntelligenceTrace'));
const UnderDevelopment = React.lazy(() => import('../pages/UnderDevelopment'));
const UpgradeManagement = React.lazy(() => import('../pages/UpgradeManagement'));
const V01Config = React.lazy(() => import('../pages/V01Config'));

// Private Route component to protect routes
const PrivateRoute: React.FC = () => {
  const isLoggedIn = sessionStorage.getItem('isLoggedIn') === 'true';
  return isLoggedIn ? <MainLayout /> : <Navigate to="/login" replace />;
};

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: <PrivateRoute />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'about', element: lazyLoad(About) },
      { path: 'anti-mapping-assets', element: lazyLoad(AntiMappingAssets) },
      { path: 'anti-mapping-logs', element: lazyLoad(AntiMappingLogs) },
      { path: 'anti-mapping-sources', element: lazyLoad(AntiMappingSources) },
      { path: 'anti-mapping-strategy', element: lazyLoad(AntiMappingStrategy) },
      { path: 'app-stealth-logs', element: lazyLoad(AppStealthLogs) },
      { path: 'asset-management/:groupId', element: lazyLoad(AssetList) },
      { path: 'asset-management', element: lazyLoad(AssetManagement) },
      { path: 'attacked-ip-analysis', element: lazyLoad(AttackedIpAnalysis) },
      { path: 'attack-ip-analysis', element: lazyLoad(AttackIpAnalysis) },
      { path: 'attack-clues', element: lazyLoad(AttackClues) },
      { path: 'external-clues', element: lazyLoad(ExternalClues) },
      { path: 'attack-logs', element: lazyLoad(AttackLogs) },
      { path: 'attack-policy', element: lazyLoad(AttackPolicy) },
      { path: 'attack-policy/:policyId', element: lazyLoad(AttackPolicyRules) },
      { path: 'backup', element: lazyLoad(Backup) },
      { path: 'black-white-list', element: lazyLoad(BlackWhiteList) },
      { path: 'cloud-intelligence-config', element: lazyLoad(CloudIntelligenceConfig) },
      { path: 'dashboard', element: lazyLoad(Dashboard) },
      { path: 'external-logs', element: lazyLoad(ExternalLogs) },
      { path: 'controlled-host', element: lazyLoad(ControlledHostAnalysis) },
      { path: 'external-target-analysis', element: lazyLoad(ExternalTargetAnalysis) },
      { path: 'external-policy', element: lazyLoad(ExternalPolicy) },
      { path: 'false-positive', element: lazyLoad(FalsePositive) },
      { path: 'license', element: lazyLoad(License) },
      { path: 'maintenance-tools', element: lazyLoad(MaintenanceTools) },
      { path: 'outbound-logs', element: lazyLoad(OutboundLogs) },
      { path: 'outbound-traffic-config', element: lazyLoad(OutboundTrafficConfig) },
      { path: 'password-policy', element: lazyLoad(PasswordPolicy) },
      { path: 'public-intelligence', element: lazyLoad(PublicIntelligence) },
      { path: 'reports', element: lazyLoad(Reports) },
      { path: 'syslog-config', element: lazyLoad(SyslogConfig) },
      { path: 'threat-intelligence-detail', element: lazyLoad(ThreatIntelligenceDetail) },
      { path: 'threat-intelligence-detail-nodata', element: lazyLoad(ThreatIntelligenceDetailNoData) },
      { path: 'threat-intelligence-detail-v2', element: lazyLoad(ThreatIntelligenceDetailV2) },
      { path: 'threat-intelligence-trace', element: lazyLoad(ThreatIntelligenceTrace) },
      { path: 'under-development', element: lazyLoad(UnderDevelopment) },
      { path: 'upgrade-management', element: lazyLoad(UpgradeManagement) },
      { path: 'v01-config', element: lazyLoad(V01Config) },
      { path: 'v01-config/rules/:configId', element: lazyLoad(ForensicsRules) },
      { path: '*', element: <Navigate to="/dashboard" replace /> } // Fallback for unknown routes
    ],
  },
]);
