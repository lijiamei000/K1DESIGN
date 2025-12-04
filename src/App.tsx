import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import { router } from './router'; // Import the new router
import { AuthSimulationProvider } from './contexts/AuthSimulationContext';

// Set dayjs locale
dayjs.locale('zh-cn');

const App: React.FC = () => {
  return (
    <ConfigProvider locale={zhCN}>
      <AuthSimulationProvider>
        <RouterProvider router={router} />
      </AuthSimulationProvider>
    </ConfigProvider>
  );
};

export default App;