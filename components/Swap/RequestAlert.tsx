import { Button, Group, Modal, Text, TextInput } from "@mantine/core";
import { useState } from "react";
import { FullInfo } from "../../types/swap";
import { ClassSwapRequest } from "../../types/types";

const RequestAlert = ({
  userRequest,
  swap,
  onClose,
  isOpen,
  onConfirm,
}: {
  userRequest: FullInfo | null;
  swap: ClassSwapRequest | null;
  onClose: () => void;
  isOpen: boolean;
  onConfirm: (comments: string) => void;
}) => {
  const [comments, setComments] = useState<string>("");
  return (
    <Modal
      opened={isOpen}
      onClose={onClose}
      size="36rem"
      title="Request swap"
      centered
      styles={{ title: { fontWeight: 700, fontSize: "1.125rem" } }}
    >
      Are you sure you want to request to swap your <br />
      <br />
      <span style={{ fontWeight: "bold" }}>
        {userRequest?.moduleCode} {userRequest?.lessonType}{" "}
        {userRequest?.classNo}
      </span>{" "}
      <br />
      for {swap?.first_name}&apos;s
      <br />
      <span style={{ fontWeight: "bold" }}>
        {swap?.moduleCode} {swap?.lessonType} {swap?.classNo}
      </span>
      ?
      <br />
      <br />
      <Text c="red" fw={700} span>
        Make sure you have clicked the right slot!
      </Text>{" "}
      You cannot un-request after requesting.
      <br />
      <br />
      By clicking Request, your Telegram username will be sent to{" "}
      {swap?.first_name} so that they can contact you.
      <br />
      <br />
      <TextInput
        label="Comments (optional)"
        description="Optional comments to include with your request."
        maxLength={1024}
        value={comments}
        onChange={(e) => setComments(e.currentTarget.value)}
      />
      <Group justify="flex-end" mt="lg" gap={12}>
        <Button variant="default" onClick={onClose} data-autofocus>
          Cancel
        </Button>
        <Button color="red" onClick={() => onConfirm(comments)}>
          Request
        </Button>
      </Group>
    </Modal>
  );
};

export default RequestAlert;
