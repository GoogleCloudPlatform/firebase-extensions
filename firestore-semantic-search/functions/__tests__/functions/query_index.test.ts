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

import * as firebaseFunctionsTest from 'firebase-functions-test';
import {queryIndex} from '../../src/index';
import config from '../../src/config';
import * as admin from 'firebase-admin';

const mockQueryIndex = jest.fn();

jest.mock('../../src/common/vertex', () => ({
  queryIndex: (args: unknown) => mockQueryIndex(args),
}));

const mockGetEmbeddings = jest.fn().mockImplementation(() => {
  return [[1, 2, 3]];
});

jest.mock('../../src/common/datapoints', () => ({
  getEmbeddings: (...args: unknown[]) => mockGetEmbeddings(...args),
}));

jest.mock('../../src/config', () => ({
  default: {
    // System vars
    location: 'us-central1',
    projectId: 'demo-gcp',
    instanceId: 'test-instance',

    // User-defined vars
    collectionName: 'test-collection',
    embeddingMethod: 'use',
    distanceMeasureType: 'DOT_PRODUCT_DISTANCE',
    algorithmConfig: 'treeAhConfig',
    featureNormType: 'NONE',
    // Extension-specific vars
    tasksDoc: '_ext-test-instance/tasks',
    metadataDoc: '_ext-test-instance/metadata',
    dimensions: 512,
    bucketName: 'demo-gcp-ext-test-instance',
  },
}));

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

const fft = firebaseFunctionsTest({
  projectId: 'demo-gcp',
  storageBucket: config.bucketName,
});

const wrappedQueryIndex = fft.wrap(queryIndex);

describe('queryIndex', () => {
  afterEach(async () => {
    jest.clearAllMocks();
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-gcp/databases/(default)/documents`,
      {method: 'DELETE'}
    );
  });

  test('should return unauthenticated error if caller is not signed in', async () => {
    await expect(
      wrappedQueryIndex({
        query: ['test query'],
      })
    ).rejects.toMatchObject({code: 'unauthenticated'});
  });

  test('should return 400 if no query is provided', async () => {
    await expect(
      wrappedQueryIndex({}, {auth: {uid: 'test-user'}})
    ).rejects.toMatchObject({code: 'invalid-argument'});
  });
  test('should return 400 if query is not a string', async () => {
    await expect(
      wrappedQueryIndex(
        {
          query: 123,
        },
        {auth: {uid: 'test-user'}}
      )
    ).rejects.toMatchObject({code: 'invalid-argument'});
  });

  test('should error if no public endpoint provided in metadata', async () => {
    // mockGetFeatureVectors.mockImplementation(() => Promise.resolve([[1, 2, 3]]));
    // mockIsBase64Image.mockImplementation(() => true);
    mockQueryIndex.mockImplementation(() => Promise.resolve('Result!'));

    // create fake metadata doc
    await admin.firestore().doc(config.metadataDoc).set({
      indexEndpoint: 'test-index-endpoint',
    });

    await expect(
      wrappedQueryIndex(
        {
          query: ['test query'],
        },
        {auth: {uid: 'test-user'}}
      )
    ).rejects.toMatchObject({
      code: 'not-found',
      message: 'Endpoint or index endpoint is not found.',
    });

    expect(mockGetEmbeddings).toHaveBeenCalledWith(
      ['test query'],
      'RETRIEVAL_QUERY'
    );
  });

  xtest('should run with everything correct', async () => {
    // mockGetFeatureVectors.mockImplementation(() => Promise.resolve([[1, 2, 3]]));
    // mockIsBase64Image.mockImplementation(() => true);
    mockQueryIndex.mockImplementation(() => Promise.resolve('Result!'));

    // create fake metadata doc
    await admin.firestore().doc(config.metadataDoc).set({
      publicEndpointDomainName: 'public-test-endpoint-domain-name',
      indexEndpoint: 'test-index-endpoint',
    });

    const result = await wrappedQueryIndex(
      {
        query: ['test query'],
      },
      {auth: {uid: 'test-user'}}
    );

    expect(result).toEqual({
      status: 'ok',
      message: 'Query successful',
      data: 'Result!',
    });
  });
});
