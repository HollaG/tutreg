// deprecated
import {
  Accordion,
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Alert,
  AlertIcon,
  Box,
  Button,
  Center,
  Code,
  Highlight,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import React from "react";
import { BALLOTING_GUIDE } from "../../lib/ballotingGuide";

const Explanation: React.FC = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <Stack spacing={3}>
      <Alert status="warning">
        <AlertIcon />
        Important: ModReg only allows you to select up to 20 tutorial
        slots! Be mindful of this when selecting your slots.
      </Alert>
      {/* <Text>
                This page helps you to rank your tutorials during ModReg (SELECT
                TUTORIALS/LABS) Rounds 1 and 2.
            </Text>

            <Text alignItems="center">
                The ranking algorithm is based on that in the message by Sam
                Chan, which is routinely forwarded during ModReg rounds.
            </Text> */}
      <Center>
        <Button size="xs" onClick={onOpen}>
          {" "}
          View ranking algorithm
        </Button>
      </Center>
      {/* <Box>
                <Text>
                    {" "}
                    First, select or import some courses, then rank the courses
                    and classes based on your preferences.
                </Text>
                <Text>
                    {" "}
                    Click on Computed Ranking to see the final priority ranking.
                </Text>
                <Text>
                    {" "}
                    You can also manually rank your classes and courses if you wish.
                </Text>
            </Box> */}

      <Modal isOpen={isOpen} onClose={onClose} size="full">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Message by Sam Chan</ModalHeader>
          <ModalCloseButton />
          <ModalBody whiteSpace={"break-spaces"}>
            {BALLOTING_GUIDE}
          </ModalBody>

          <ModalFooter>
            <Button colorScheme="blue" mr={3} onClick={onClose}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
};

export default React.memo(Explanation);
