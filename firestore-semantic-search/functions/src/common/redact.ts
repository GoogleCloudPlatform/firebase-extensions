/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

const REDACTED = '[REDACTED]';

/**
 * Removes credentials from an axios error so it is safe to log.
 *
 * Axios errors keep the request config (including the `Authorization` header)
 * and the raw Node.js request (whose `_header` string also contains it), on
 * both the error and `error.response`. This replaces the header value and
 * drops the raw request objects. Other errors are returned unchanged.
 */
export function redactAxiosError<T>(error: T): T {
  const err = error as any;
  if (!err || typeof err !== 'object' || !err.isAxiosError) return error;

  for (const config of [err.config, err.response?.config]) {
    const headers = config?.headers;
    if (!headers) continue;
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === 'authorization') headers[key] = REDACTED;
    }
  }

  delete err.request;
  if (err.response) delete err.response.request;

  return error;
}

/**
 * Runs an axios request and redacts credentials from any error it throws.
 */
export async function withRedactedErrors<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw redactAxiosError(error);
  }
}

/**
 * Returns a copy of the extension config that is safe to log, with the
 * Google AI API key (a secret param) replaced by a placeholder.
 */
export function obfuscateConfig<T extends {googleAIKey?: string}>(
  config: T
): T {
  return {
    ...config,
    ...(config.googleAIKey ? {googleAIKey: '********'} : {}),
  };
}
