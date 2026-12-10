import { Button, Group, Modal, ModalProps } from "@mantine/core";
import React, { memo } from "react";

export type BasicModalProps = Pick<ModalProps, "opened" | "onClose" | "size">;

const BasicModal: React.FC<{
  props: BasicModalProps;
  title: string;
  closeButton?: string;
  children: React.ReactNode;
}> = ({ props, title, children, closeButton = "Close" }) => {
  return (
    <Modal
      {...props}
      title={title}
      lockScroll={false}
      trapFocus={false}
      returnFocus={false}
      styles={{ title: { fontWeight: 700, fontSize: "1.25rem" } }}
    >
      {children}
      <Group justify="flex-end" mt="md">
        <Button onClick={props.onClose}>{closeButton}</Button>
      </Group>
    </Modal>
  );
};

export default memo(BasicModal);
