import React from 'react';
import { Select, Tooltip } from 'antd';
import type { SelectProps } from 'antd/es/select';
import { QuestionCircleOutlined } from '@ant-design/icons';
import styles from './style.module.less';

interface LabelSelectProps extends SelectProps {
    label: string;
    required?: boolean;
    tooltip?: string;
    labelWidth?: number | string;
}

const LabelSelect: React.FC<LabelSelectProps> = ({
    label,
    required,
    tooltip,
    labelWidth,
    className,
    ...restProps
}) => {
    return (
        <Select
            className={`${styles.labelSelect} ${className || ''}`}
            prefix={
                <span
                    className={styles.label}
                    style={labelWidth ? {
                        display: 'inline-block',
                        width: typeof labelWidth === 'number' ? `${labelWidth}px` : labelWidth
                    } : undefined}
                >
                    {required && <span className={styles.required}>*</span>}
                    {label}
                    {tooltip && (
                        <Tooltip title={tooltip}>
                            <QuestionCircleOutlined style={{ marginLeft: 4, color: 'rgba(0, 0, 0, 0.45)' }} />
                        </Tooltip>
                    )}
                </span>
            }
            {...restProps}
        />
    );
};

export default LabelSelect; 