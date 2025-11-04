import React from 'react';
import { Cascader, Tooltip } from 'antd';
import type { CascaderProps, DefaultOptionType } from 'antd/es/cascader';
import { QuestionCircleOutlined } from '@ant-design/icons';
import styles from './style.module.less';

interface LabelCascaderProps extends Omit<CascaderProps<DefaultOptionType, string, false>, 'label'> {
    label: string;
    required?: boolean;
    tooltip?: string;
    labelWidth?: number | string;
}

const LabelCascader: React.FC<LabelCascaderProps> = ({
    label,
    required,
    tooltip,
    labelWidth,
    className,
    ...props
}) => {
    return (
        <div className={`${styles.labelCascaderWrapper} ${className || ''}`}>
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
            <Cascader {...props} className={styles.cascader} />
        </div>
    );
};

export default LabelCascader; 