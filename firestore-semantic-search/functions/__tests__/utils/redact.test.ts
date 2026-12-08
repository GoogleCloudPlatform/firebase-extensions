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

import * as http from 'http';
import {AddressInfo} from 'net';
import {inspect} from 'util';
import axios, {AxiosError} from 'axios';

import {
  obfuscateConfig,
  redactAxiosError,
  withRedactedErrors,
} from '../../src/common/redact';

const TOKEN = 'ya29.super-secret-access-token';

// How the Cloud Functions logger formats an object it is given.
const logged = (value: unknown) => inspect(value, {depth: Infinity});

describe('withRedactedErrors', () => {
  let server: http.Server;
  let url: string;

  beforeAll(async () => {
    server = http.createServer((_, res) => {
      res.writeHead(500, {'Content-Type': 'application/json'});
      res.end(JSON.stringify({error: {message: 'Internal error'}}));
    });
    await new Promise<void>(resolve => server.listen(0, resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => new Promise(resolve => server.close(resolve)));

  const failingRequest = () =>
    axios.post(url, {}, {headers: {Authorization: `Bearer ${TOKEN}`}});

  test('an unredacted axios error contains the token', async () => {
    const error = (await failingRequest().catch(e => e)) as AxiosError;

    expect(logged(error.response)).toContain(TOKEN);
  });

  test('removes the token from the error and its response', async () => {
    const error = (await withRedactedErrors(failingRequest()).catch(
      e => e
    )) as AxiosError;

    expect(error.isAxiosError).toBe(true);
    expect(logged(error)).not.toContain(TOKEN);
    expect(logged(error.response)).not.toContain(TOKEN);
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(JSON.stringify(error.response)).not.toContain(TOKEN);
  });

  test('keeps the details needed to debug the failure', async () => {
    const error = (await withRedactedErrors(failingRequest()).catch(
      e => e
    )) as AxiosError;

    expect(error.response?.status).toBe(500);
    expect(error.response?.data).toEqual({error: {message: 'Internal error'}});
    expect(error.config?.url).toBe(url);
    expect(error.config?.headers?.Authorization).toBe('[REDACTED]');
  });

  test('returns the response when the request succeeds', async () => {
    await expect(withRedactedErrors(Promise.resolve('ok'))).resolves.toBe('ok');
  });
});

describe('redactAxiosError', () => {
  test('returns non-axios errors unchanged', () => {
    const error = new Error('boom');

    expect(redactAxiosError(error)).toBe(error);
    expect(redactAxiosError(undefined)).toBeUndefined();
  });
});

describe('obfuscateConfig', () => {
  const config = {collectionName: 'docs', googleAIKey: 'AIza-secret-key'};

  test('replaces the Google AI key', () => {
    expect(obfuscateConfig(config)).toEqual({
      collectionName: 'docs',
      googleAIKey: '********',
    });
  });

  test('does not change the original config', () => {
    obfuscateConfig(config);

    expect(config.googleAIKey).toBe('AIza-secret-key');
  });

  test('leaves an unset key unset', () => {
    expect(obfuscateConfig({collectionName: 'docs'})).toEqual({
      collectionName: 'docs',
    });
  });
});
