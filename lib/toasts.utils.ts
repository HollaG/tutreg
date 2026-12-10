import { notifications } from "@mantine/notifications";
import type { ReactNode } from "react";

export type ToastStatus = "success" | "error" | "warning" | "info";

export type ToastOptions = {
  title?: ReactNode;
  description?: ReactNode;
  status?: ToastStatus;
  /** ms before the toast closes */
  duration?: number;
  isClosable?: boolean;
};

const STATUS_COLORS: Record<ToastStatus, string> = {
  success: "green",
  error: "red",
  warning: "orange",
  info: "blue",
};

export const ERROR_TOAST_OPTIONS: ToastOptions = {
  status: "error",
  duration: 7000,
  isClosable: true,
};

export const SUCCESS_TOAST_OPTIONS: ToastOptions = {
  status: "success",
  duration: 3000,
  isClosable: true,
};

/** Shows a toast via @mantine/notifications. */
export const showToast = ({
  title,
  description,
  status = "info",
  duration = 5000,
  isClosable = true,
}: ToastOptions) =>
  notifications.show({
    // Mantine requires a message; fall back to the title when there's no description
    title: description ? title : undefined,
    message: description ?? title,
    color: STATUS_COLORS[status],
    autoClose: duration,
    withCloseButton: isClosable,
  });

/** Returns a toast function, mirroring the call shape used throughout the app. */
export const useToast = () => showToast;
