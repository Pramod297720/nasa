import React from "react";
import { Controller } from "react-hook-form";
import { Form as AntdForm } from "antd";

const FormItem = ({ label, name, control, rules, children, ...props }) => {
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field, fieldState }) => (
        <AntdForm.Item
          label={
            <span className="text-xs font-medium text-black">{label}</span>
          }
          validateStatus={fieldState.error ? "error" : ""}
          help={fieldState.error?.message}
          className={`!min-h-[62px] ${props.className ?? ""}`}
          {...props}
        >
          {React.cloneElement(children, { ...field })}
        </AntdForm.Item>
      )}
    />
  );
};

export default FormItem;
