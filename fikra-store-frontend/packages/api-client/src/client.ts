import { configureHttp, request } from "@fikra/lib";

export type ApiClientConfig = {
  /** Optional Bearer token for a later desktop or mobile app. The web store leaves this unset. */
  getToken?: () => string | undefined;
};

/** Cookie credentials stay the default. A token is sent only when `getToken` returns one. */
export function configureApiClient(config: ApiClientConfig) {
  configureHttp(config.getToken ? { getToken: config.getToken } : {});
}

export { request };
