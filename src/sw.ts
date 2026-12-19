import { precacheAndRoute, cleanupOutdatedCaches } from "workbox-precaching";
declare const self: {
  __WB_MANIFEST: { url: string; revision: string | null }[];
};
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
