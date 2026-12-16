import { Button, Group, Modal, Text } from "@mantine/core";

export type ConfirmDialogProps = {
    opened: boolean;
    onClose: () => void;
    cb: () => void;
};

/** A small "Are you sure?" dialog. */
const ConfirmDialog: React.FC<
    ConfirmDialogProps & { title: string; confirmLabel: string; confirmColor: string }
> = ({ opened, onClose, cb, title, confirmLabel, confirmColor }) => {
    const confirm = () => {
        cb();
        onClose();
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={title}
            centered
            styles={{ title: { fontWeight: 700, fontSize: "1.125rem" } }}
        >
            <Text>Are you sure? You can&apos;t undo this action afterwards.</Text>
            <Group justify="flex-end" mt="lg" gap={12}>
                <Button variant="default" onClick={onClose} data-autofocus>
                    Cancel
                </Button>
                <Button color={confirmColor} onClick={confirm}>
                    {confirmLabel}
                </Button>
            </Group>
        </Modal>
    );
};

export default ConfirmDialog;
