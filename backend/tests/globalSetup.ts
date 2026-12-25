import { MongoMemoryServer } from "mongodb-memory-server-core";
import type { TestProject } from "vitest/node";

declare module "vitest" {
    export interface ProvidedContext {
        mongoUri: string;
    }
}

/**
 * One throwaway MongoDB for the whole run. The first run downloads MongoDB;
 * set MONGOMS_SYSTEM_BINARY to the path of an installed mongod to skip that.
 */
export default async function setup(project: TestProject) {
    const mongo = await MongoMemoryServer.create();
    project.provide("mongoUri", mongo.getUri());
    return async () => {
        await mongo.stop();
    };
}
