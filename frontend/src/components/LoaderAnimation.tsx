import Lottie from "lottie-react";
import animation from "../images/lottie1.json";

/** Split into its own chunk: lottie-web is large and only needed while loading. */
const LoaderAnimation = () => (
  <Lottie animationData={animation} loop className="h-40 w-40 sm:h-56 sm:w-56 md:h-72 md:w-72" />
);

export default LoaderAnimation;
