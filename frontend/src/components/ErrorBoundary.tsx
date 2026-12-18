import { Component, type ErrorInfo, type ReactNode } from "react";
import { isChunkLoadError, reloadForNewBuild } from "../utils/chunkReload";

type Props = { children: ReactNode };
type State = { error: unknown };

/** Catches render errors and failed page loads, and shows a recovery screen instead of a blank page. */
class ErrorBoundary extends Component<Props, State> {
    state: State = { error: null };

    static getDerivedStateFromError(error: unknown): State {
        return { error };
    }

    componentDidCatch(error: unknown, info: ErrorInfo) {
        if (isChunkLoadError(error) && reloadForNewBuild()) return;
        console.error("Unhandled UI error:", error, info.componentStack);
    }

    render() {
        if (!this.state.error) return this.props.children;

        const chunk = isChunkLoadError(this.state.error);
        return (
            <div className="flex min-h-dvh items-center justify-center bg-bg px-4">
                <div
                    role="alert"
                    className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm"
                >
                    <p className="text-sm font-medium text-accent">DevHunt</p>
                    <h1 className="mt-1 font-display text-2xl font-semibold text-ink">
                        {chunk ? "A new version is available" : "Something went wrong"}
                    </h1>
                    <p className="mt-2 text-sm text-muted">
                        {chunk
                            ? "DevHunt was updated while this page was open. Reload to continue."
                            : "An unexpected error stopped this page from loading. Reloading usually fixes it."}
                    </p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="flex-1 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                        >
                            Reload page
                        </button>
                        <a
                            href="/"
                            className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:border-ink/30 hover:text-ink"
                        >
                            Go to home
                        </a>
                    </div>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
