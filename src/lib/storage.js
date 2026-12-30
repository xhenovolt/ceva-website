import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { getEnv } from "./env";

let instance;

/** The media bucket. Files are served through the app so consent rules always apply. */
export function getStorage() {
  if (!instance) {
    getEnv("storage");
    instance = new Files({ adapter: neon({ bucket: "uploads" }) });
  }
  return instance;
}
