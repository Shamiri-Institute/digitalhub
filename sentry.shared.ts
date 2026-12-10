// SDK 11 collects user info, cookies, headers and bodies unless told otherwise. Users include
// minors' clinical and school records, so every init keeps SDK 10's restrictive defaults.
const sensitiveHeaders = { deny: ["forwarded", "-ip", "remote-", "via", "-user"] };

export const sentryEnvironment =
  process.env.NEXT_PUBLIC_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV;

export const dataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: sensitiveHeaders, response: sensitiveHeaders },
  httpBodies: [],
  urlQueryParams: sensitiveHeaders,
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  graphQL: { document: false, variables: false },
};

export function tracesSampler(samplingContext: {
  name: string;
  parentSampled?: boolean;
}): number | boolean {
  if (process.env.NODE_ENV !== "production") {
    return 0;
  }
  if (samplingContext.parentSampled !== undefined) {
    return samplingContext.parentSampled;
  }
  const { name } = samplingContext;
  if (name.includes("/api/health") || name.includes("/monitoring")) {
    return 0;
  }
  if (name.includes("/api/cron/")) {
    return 0.25;
  }
  return 1;
}
