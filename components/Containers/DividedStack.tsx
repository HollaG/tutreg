import { Divider, Stack, StackProps } from "@mantine/core";
import { Children, Fragment } from "react";

/** A Stack with a Divider between each child. */
const DividedStack: React.FC<StackProps> = ({ children, ...props }) => (
  <Stack {...props}>
    {Children.toArray(children).map((child, i) => (
      <Fragment key={i}>
        {i > 0 && <Divider />}
        {child}
      </Fragment>
    ))}
  </Stack>
);

export default DividedStack;
