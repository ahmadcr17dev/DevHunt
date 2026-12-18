const RELOAD_KEY = "devhunt:chunk-reload-at";
/** A second failure within this window means reloading did not help: stop and show the error screen. */
const RELOAD_WINDOW_MS = 10_000;

/**
 * After a new deploy, the old hashed page chunks no longer exist on the server,
 * so a lazy() import from a tab opened before the deploy fails.
 */
export const isChunkLoadError = (error: unknown): boolean => {
    const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
    return /ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(
        message
    );
};

/** Reload to pick up the new build, at most once per window so it can never loop. Returns true if reloading. */
export const reloadForNewBuild = (): boolean => {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_WINDOW_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
    window.location.reload();
    return true;
};
