import React from 'react';
import { Input, InputProps, Tooltip } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import styles from './style.module.less';

interface LabelInputProps extends InputProps {
    label: string;
    required?: boolean;
    tooltip?: string | React.ReactNode;
    labelWidth?: number | string;
}

const LabelInput: React.FC<LabelInputProps> = ({
    label,
    required,
    tooltip,
    labelWidth,
    className,
    ...restProps
}) => {
    return (
        <div className={styles.labelInputWrapper}>
            <Input
                className={`${styles.input} ${className || ''}`}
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
        </div>
    );
};

export default LabelInput; 