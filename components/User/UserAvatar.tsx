import { Avatar } from "@mantine/core";
import { TelegramUser } from "telegram-login-button";

const UserAvatar: React.FC<{
    user: TelegramUser | null | undefined;
    size?: "sm" | "md" | "lg" | "xl";
}> = ({ user, size = "sm" }) => {
    return (
        <Avatar
            size={size}
            radius="xl"
            // photo_url is disabled for now; show initials when logged in
            src={user ? undefined : "/Telegram.svg"}
            name={user?.first_name}
            color="initials"
        />
    );
};

export default UserAvatar;
