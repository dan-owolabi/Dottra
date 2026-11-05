import { Fragment, type ReactNode } from 'react';
import { SliderField } from '../ui/fields/SliderField';
import { NumberField } from '../ui/fields/NumberField';
import { ToggleField } from '../ui/fields/ToggleField';
import { SegmentedField } from '../ui/fields/SegmentedField';
import { DropdownField } from '../ui/fields/DropdownField';
import { ColorField } from '../ui/fields/ColorField';
import { Field } from '../ui/layout/Field';
import { MarkTypeDropdown } from '../ui/complex/IconPicker';
import { EasingDropdown } from '../ui/complex/EasingDropdown';

export type FieldType = 
  | 'slider' 
  | 'number' 
  | 'slider-number' 
  | 'toggle' 
  | 'segmented' 
  | 'dropdown' 
  | 'color'
  | 'icon-picker'
  | 'easing-picker'
  | 'custom';

export interface FieldSchema {
  id: string;
  type: FieldType;
  label: string;
  icon?: ReactNode;
  description?: string;
  action?: ReactNode;
  
  // Type-specific configs
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  options?: any[];
  variant?: 'default' | 'accent';
  
  // Value overrides for complex state mapping
  value?: (store: any) => any;
  onChange?: (store: any) => (val: any) => void;
  
  // For slider-number (paired inputs)
  suffix2?: string;
  
  // Custom render
  render?: (props: any) => ReactNode;
  
  // Layout
  labelWidth?: string;
}

interface FieldRendererProps {
  schema: FieldSchema[];
  store: any; // Zustand store hook output
}

export function FieldRenderer({ schema, store }: FieldRendererProps) {
  return (
    <>
      {schema.map((field) => {
        const { id, type, label, icon, description, ...config } = field;
        // Capitalize ID for setter (e.g. 'rowGap' -> 'setRowGap')
        const setterName = `set${id.charAt(0).toUpperCase()}${id.slice(1)}`;
        
        const value = config.value ? config.value(store) : store[id];
        const onChange = config.onChange ? config.onChange(store) : store[setterName];

        switch (type) {
          case 'slider':
            return (
              <SliderField 
                key={id} label={label} icon={icon} description={description}
                value={value} onChange={onChange}
                min={config.min ?? 0} max={config.max ?? 100} step={config.step} suffix={config.suffix}
              />
            );
          case 'number':
            return (
              <NumberField 
                key={id} label={label} icon={icon} description={description}
                value={value} onChange={onChange}
                min={config.min} max={config.max} step={config.step} suffix={config.suffix}
              />
            );
          case 'toggle':
            return (
              <ToggleField 
                key={id} label={label} icon={icon} description={description}
                checked={value} onChange={onChange} action={config.action}
              />
            );
          case 'segmented':
            return (
              <SegmentedField 
                key={id} label={label} icon={icon} description={description}
                value={value} onChange={onChange} options={config.options || []}
                variant={config.variant} labelWidth={config.labelWidth}
              />
            );
          case 'dropdown':
            return (
              <DropdownField 
                key={id} label={label} icon={icon} description={description}
                value={value} onChange={onChange} options={config.options || []}
              />
            );
          case 'color':
            return (
              <ColorField 
                key={id} label={label} icon={icon} description={description}
                color={value} onChange={onChange}
              />
            );
          case 'icon-picker':
            return (
              <Field key={id} label={label} icon={icon} description={description}>
                <MarkTypeDropdown className="w-full" value={value} onChange={onChange} />
              </Field>
            );
          case 'easing-picker':
            return (
              <Field key={id} label={label} icon={icon} description={description}>
                <EasingDropdown className="w-full" value={value} onChange={onChange} />
              </Field>
            );
          case 'custom':
            return config.render ? (
              <Fragment key={id}>
                {config.render({ value, onChange, label, icon, description, store })}
              </Fragment>
            ) : null;
          default:
            return (
              <Field key={id} label={label} icon={icon} description={description}>
                <div className="text-red-500 text-xs">Unsupported field type: {type}</div>
              </Field>
            );
        }
      })}
    </>
  );
}
