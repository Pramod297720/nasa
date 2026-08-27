// ModalForm.jsx
import React from "react";
import { Modal, Form as AntForm } from "antd";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormItem from "../../components/FormItem/FormItem";
import Input from "../../components/Input/Input"; // You can map more types later

const FIELD_COMPONENTS = {
  text: Input,
  password: (props) => <Input type="password" {...props} />,
  // Add more: textarea, select, checkbox, etc.
};

const ModalForm = ({
  okText = "Submit",
  cancelText = "Cancel",
  title = "",
  open,
  onSubmit, // receives final form data
  onCancel,
  width = 600,
  className,
  formSchema,
  defaultValues = {},
  fields = [], // [{ label, name, type, placeholder, colSpan }]
  gridCols = "lg:grid-cols-2 grid-cols-1",
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const handleFormSubmit = (data) => {
    onSubmit?.(data);
  };

  return (
    <Modal
      title={title}
      open={open}
      onOk={handleSubmit(handleFormSubmit)}
      onCancel={onCancel}
      okText={okText}
      cancelText={cancelText}
      width={width}
      centered
      className={className}
    >
      <AntForm layout="vertical">
        <div className={`grid ${gridCols} gap-4 py-4 gap-x-8`}>
          {fields.map(
            ({ label, name, type = "text", placeholder, colSpan, ...rest }) => {
              const Component = FIELD_COMPONENTS[type] || Input;

              return (
                <div key={name} className={colSpan || ""}>
                  <FormItem label={label} name={name} control={control}>
                    <Component placeholder={placeholder} {...rest} />
                  </FormItem>
                </div>
              );
            }
          )}
        </div>
      </AntForm>
    </Modal>
  );
};

export default ModalForm;
