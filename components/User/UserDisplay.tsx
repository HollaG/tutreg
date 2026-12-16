import { Group, Text } from "@mantine/core";
import { TelegramUser } from "telegram-login-button";
import UserAvatar from "./UserAvatar";

interface Props {
    children?: React.ReactNode | React.ReactNode[];
    user?: TelegramUser;
}

const UserDisplay: React.FC<Props> = ({ user, children }) => {
    return (
        <Group gap={8} wrap="nowrap">
            <UserAvatar user={user} />
            <Text>
                {user?.first_name} {children}
            </Text>
        </Group>
    );
};

export default UserDisplay;
