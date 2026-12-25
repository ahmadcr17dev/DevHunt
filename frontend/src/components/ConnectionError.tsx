import { FiWifiOff } from "react-icons/fi";
import Button from "./Button";
import EmptyState from "./ui/EmptyState";

/** Full-page state for when the server cannot be reached, so we don't know whether the visitor is signed in. */
const ConnectionError = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-4">
        <div className="w-full max-w-md">
            <EmptyState
                icon={FiWifiOff}
                tone="error"
                title="We can't reach DevHunt"
                description="Check your connection, or try again in a moment. If you were signed in, you still are."
                action={<Button onClick={onRetry}>Try again</Button>}
            />
        </div>
    </main>
);

export default ConnectionError;
