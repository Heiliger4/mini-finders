import { createAuthClient } from "better-auth/react";
import { getAppUrl } from "./url";

export const authClient = createAuthClient({
  baseURL: getAppUrl(),
  basePath: "/api/auth",
  fetchOptions: {
    credentials: "include",
  },
});

