/** Something the API depends on, such as the database, is failing. The error handler in app.ts answers 503. */
export class ServiceUnavailableError extends Error {
    constructor(readonly cause?: unknown) {
        super("Service unavailable");
        this.name = "ServiceUnavailableError";
    }
}
