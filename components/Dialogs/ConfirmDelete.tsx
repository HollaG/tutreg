import ConfirmDialog, { ConfirmDialogProps } from "./ConfirmDialog";

const ConfirmDelete: React.FC<ConfirmDialogProps> = (props) => (
    <ConfirmDialog {...props} title="Delete" confirmLabel="Delete" confirmColor="red" />
);

export default ConfirmDelete;
