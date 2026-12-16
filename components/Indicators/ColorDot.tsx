import { color as toCssColor } from "../../lib/colors";

/** Small filled circle in a palette color (e.g. "teal.5"), used to tag modules. */
const ColorDot: React.FC<{ color: string; mr?: number }> = ({ color, mr = 8 }) => (
  <svg
    viewBox="0 0 200 200"
    width="1em"
    height="1em"
    aria-hidden
    style={{ color: toCssColor(color), marginRight: mr, flexShrink: 0 }}
  >
    <path
      fill="currentColor"
      d="M 100, 100 m -75, 0 a 75,75 0 1,0 150,0 a 75,75 0 1,0 -150,0"
    />
  </svg>
);

export default ColorDot;
