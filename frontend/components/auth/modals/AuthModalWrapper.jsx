import React from "react";
import { Modal } from "antd";
import { useAuth } from "../useAuth";

const AuthModalWrapper = ({
  isOpen: modalOpen,
  onClose,
  content: Content,
  ...contentprops
}) => {
  const { user } = useAuth();
  if (user) {
    // If the user is already logged in, close the modal
    onClose();
    return null;
  }
  return (
    <Modal
      open={modalOpen}
      onCancel={onClose}
      destroyOnClose
      footer={null}
      width={444}
      centered
    >
      <div className="p-2 pt-4">{Content && <Content {...contentprops} />}</div>
    </Modal>
  );
};

export default AuthModalWrapper;
