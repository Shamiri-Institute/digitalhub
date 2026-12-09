import * as Sentry from "@sentry/nextjs";

import { dataCollection, sentryEnvironment, tracesSampler } from "./sentry.shared";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  environment: sentryEnvironment,

  tracesSampler,

  debug: false,

  dataCollection,
});
