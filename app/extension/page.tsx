"use client";

import {
  Anchor,
  AspectRatio,
  Button,
  Center,
  Group,
  Image,
  Stack,
  Text,
  Timeline,
  Title,
} from "@mantine/core";
import { TbExternalLink } from "react-icons/tb";
import { ContainedPage } from "../../components/PageWrap/ContainedPage";

const HELP_LINK = (
  <Anchor href="https://t.me/tutreghelp" target="_blank">
    https://t.me/tutreghelp
  </Anchor>
);

const steps: { title: React.ReactNode; image: string }[] = [
  {
    title: (
      <>
        Select and rank your courses in the Rank Classes page. Then, copy the
        URL given by the website in &apos;Export link&apos;.
      </>
    ),
    image: "/tutorial/1.png",
  },
  { title: "Open the Select Tutorials / Labs popup on Edurec.", image: "/tutorial/2.png" },
  {
    title: (
      <>
        Open the extension, paste in the URL and click on &apos;Auto-select&apos;.
        The extension will automatically select the courses for you.
      </>
    ),
    image: "/tutorial/3.png",
  },
  {
    title: (
      <>
        You should see a success message. Close the popup and go to step 5. If
        you see an error, try clicking the button again. If it persists, contact
        the developer at {HELP_LINK}
      </>
    ),
    image: "/tutorial/4.png",
  },
  { title: "Open the Rank Tutorials / Labs popup on Edurec.", image: "/tutorial/5.png" },
  {
    title: (
      <>
        Open the extension, paste in the URL again and click on
        &apos;Auto-rank&apos;. The extension will automatically rank the courses
        for you.
      </>
    ),
    image: "/tutorial/6.png",
  },
  {
    title: (
      <>
        You should see a success message. Close the popup check that your classes
        are in the correct order If you see an error, try clicking the button
        again. If it persists, contact the developer at {HELP_LINK}
      </>
    ),
    image: "/tutorial/7.png",
  },
];

const Extension = () => {
  return (
    <ContainedPage>
      <Stack>
        <Center>
          <Image alt="Logo of extension" fit="cover" w={256} h={256} src="/icons/icon.png" />
        </Center>
        <Title order={1} fz="1.875rem" ta="center" fw={600}>
          Tutreg Companion Extension
        </Title>
        <Group justify="center" gap={8}>
          <Button
            component="a"
            href="https://chrome.google.com/webstore/detail/tutreg-companion-extensio/alklihigfndbjjihbglpfpadlmkcgdja?hl=en&authuser=0"
            target="_blank"
            rel="noopener noreferrer"
            color="orange"
            leftSection={<TbExternalLink />}
          >
            Chrome Webstore
          </Button>
          <Button
            component="a"
            href="https://www.howtogeek.com/411830/how-to-install-google-chrome-extensions-in-microsoft-edge/"
            target="_blank"
            rel="noopener noreferrer"
            leftSection={<TbExternalLink />}
          >
            Install on Edge
          </Button>
        </Group>
        <Stack gap={20}>
          <AspectRatio ratio={16 / 9}>
            <iframe
              width="560"
              height="315"
              src="https://www.youtube.com/embed/NCb4QdqYO88"
              title="YouTube video player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            ></iframe>
          </AspectRatio>
          <Title order={2} fz="1.5rem" ta="center">
            Watch the video tutorial, or read below for a pictorial guide.
          </Title>
        </Stack>
        <Timeline active={-1} bulletSize={32} lineWidth={2}>
          {steps.map((step, i) => (
            <Timeline.Item
              key={i}
              bullet={<Text fw={700} fz="sm">{i + 1}</Text>}
              title={<Text fw={600}>{step.title}</Text>}
            >
              <Image mt={12} fit="contain" w="100%" src={step.image} alt={`Step ${i + 1}`} />
            </Timeline.Item>
          ))}
        </Timeline>
      </Stack>
    </ContainedPage>
  );
};

export default Extension;
