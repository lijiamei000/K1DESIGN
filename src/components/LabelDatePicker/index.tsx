import React from 'react';
import { DatePicker } from 'antd';
import type { DatePickerProps } from 'antd/es/date-picker';
import styles from './index.module.css';

interface LabelDatePickerProps extends Omit<DatePickerProps, 'onChange'> {
    label?: string;
    required?: boolean;
    value?: any;
    onChange?: (date: any, dateString: string | string[]) => void;
    disabled?: boolean;
}

const LabelDatePicker: React.FC<LabelDatePickerProps> = ({
    label,
    required,
    value,
    onChange,
    className,
    disabled,
    ...rest
}) => {
    return (
        <div className={`${styles.labelDatePickerWrapper} ${disabled ? styles.disabled : ''}`}>
            {label && (
                <span className={styles.label}>
                    {required && <span className={styles.required}>*</span>}
                    {label}
                </span>
            )}
            <DatePicker
                {...rest}
                disabled={disabled}
                value={value}
                onChange={onChange}
                className={`${styles.picker} ${className || ''}`}
                variant="borderless"
            />
        </div>
    );
};

export default LabelDatePicker;
