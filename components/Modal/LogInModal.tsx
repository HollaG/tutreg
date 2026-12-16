import {
  Alert,
  Button,
  Center,
  Container,
  Group,
  Image,
  Modal,
  Stack,
  Title,
} from "@mantine/core";
import { useDispatch, useSelector } from "react-redux";
import { TbAlertCircle } from "react-icons/tb";
import { miscActions } from "../../store/misc";
import { RootState } from "../../types/types";
import LoginButton from "../User/LoginButton";

const LogInModal = () => {
  const dispatch = useDispatch();
  const needsLogIn = useSelector((state: RootState) => state.misc.needsLogIn);

  // reset state to false in preparation for next time
  const closeHandler = () => {
    dispatch(miscActions.setNeedsLogIn(false));
  };

  return (
    <Modal
      opened={!!needsLogIn}
      onClose={closeHandler}
      size="48rem"
      title="Access denied!"
      lockScroll={false}
      trapFocus={false}
      returnFocus={false}
      styles={{ title: { fontWeight: 700, fontSize: "1.25rem" } }}
    >
      <Stack gap={20}>
        <Center>
          <Image
            src="/icons/manifest-icon-192.maskable.png"
            alt="TutReg"
            maw={128}
            mah={128}
          />
        </Center>
        <Title order={2} fz="1.5rem" ta="center">
          TutReg
        </Title>
        <Container>
          <Alert color="red" icon={<TbAlertCircle />}>
            This action requires you to be logged in!
          </Alert>
        </Container>

        <Center>
          <LoginButton />
        </Center>
      </Stack>
      <Group justify="flex-end" mt="md">
        <Button onClick={closeHandler}>Close</Button>
      </Group>
    </Modal>
  );
};

export default LogInModal;
