import React from "react";
import { useDispatch } from "react-redux";
import { classesActions } from "../../store/classesReducer";
import BasicModal from "../Modal/Modal";
import TimetableContainer from "./TimetableContainer";

// TODO: Use react.memo correctly, because the state changes in this component, it will re-render the whole timetable.

const TimetableModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    selectedModuleCodeLessonType: string;
}> = (props) => {
    const mclt = props.selectedModuleCodeLessonType;

    // Try not to update the redux store too many times.
    const dispatch = useDispatch();
    const handleUpdateStore = () => {
        dispatch(
            classesActions.updateMainList(props.selectedModuleCodeLessonType)
        );
    };

    const closeHandler = () => {
        handleUpdateStore();
        props.onClose();
    };

    return (
        <BasicModal
            props={{
                size: "72rem",
                opened: props.isOpen,
                onClose: closeHandler,
            }}
            title={props.selectedModuleCodeLessonType}
            closeButton="Save & close"
        >
            <TimetableContainer mclt={mclt} closeHandler={closeHandler} />
        </BasicModal>
    );
};

export default React.memo(TimetableModal);
