import { lazy, Suspense } from "react";

const LoaderAnimation = lazy(() => import("./LoaderAnimation"));

const Spinner = () => (
  <span className="size-10 animate-spin rounded-full border-4 border-accent-soft border-t-accent" />
);

/** Full-screen loading state shown while auth/profile data or a page chunk is loading. */
const Loader = () => (
  <div
    role="status"
    aria-label="Loading"
    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg"
  >
    <Suspense fallback={<Spinner />}>
      <LoaderAnimation />
    </Suspense>
  </div>
);

export default Loader;
