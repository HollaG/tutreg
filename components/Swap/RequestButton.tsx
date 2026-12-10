import { Button, Menu, MantineSize } from "@mantine/core";
import { TbChevronDown } from "react-icons/tb";
import { keepAndCapFirstThree } from "../../lib/functions";
import { FullInfo } from "../../types/swap";

type RequestButtonProps = {
    onClick: (option: FullInfo) => void;
    options: FullInfo[];
    size: MantineSize;
};

const RequestButton = ({ options, onClick, size }: RequestButtonProps) => {
    return (
        <Menu>
            <Menu.Target>
                <Button
                    rightSection={<TbChevronDown />}
                    size={size}
                    onClick={(e) => {
                        // may sit inside a link (SwapCard); don't navigate
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                >
                    Request
                </Button>
            </Menu.Target>
            <Menu.Dropdown>
                <Menu.Label>What class do you have?</Menu.Label>
                {options.map((option, i) => (
                    <Menu.Item
                        key={i}
                        onClick={(e) => {
                            e.stopPropagation();
                            onClick(option);
                        }}
                    >
                        {option.moduleCode}{" "}
                        {keepAndCapFirstThree(option.lessonType)}{" "}
                        {option.classNo}
                    </Menu.Item>
                ))}
            </Menu.Dropdown>
        </Menu>
    );
};

export default RequestButton;
