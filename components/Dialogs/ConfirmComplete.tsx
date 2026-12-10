import ConfirmDialog, { ConfirmDialogProps } from "./ConfirmDialog";

const ConfirmComplete: React.FC<ConfirmDialogProps> = (props) => (
    <ConfirmDialog
        {...props}
        title="Complete swap"
        confirmLabel="Complete"
        confirmColor="blue"
    />
);

export default ConfirmComplete;
