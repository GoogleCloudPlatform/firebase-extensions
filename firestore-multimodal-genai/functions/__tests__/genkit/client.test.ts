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

import {GenkitGenerativeClient} from '../../src/generative-client/genkit';
import {logger} from 'firebase-functions/v1';
import {GenerateResponse, genkit} from 'genkit';
import {googleAI, vertexAI} from '@genkit-ai/google-genai';
import {Config} from '../../src/config.js';
import {HarmBlockThreshold, HarmCategory} from '@google/generative-ai';

// Mock the genkit library
jest.mock('genkit', () => ({
  genkit: jest.fn().mockReturnValue({generate: jest.fn()}),
  isDevEnv: jest.fn().mockReturnValue(true),
  getCurrentEnv: jest.fn().mockReturnValue('development'),
}));

jest.mock('@genkit-ai/google-cloud', () => ({
  configureGcpPlugin: jest.fn().mockReturnValue({name: 'google-cloud'}),
  enableGoogleCloudTelemetry: jest.fn(),
}));

// jest.mock('@genkit-ai/firebase', () => ({
//   enableFirebaseTelemetry: jest.fn(),
// }));

jest.mock('@genkit-ai/google-genai', () => {
  // use Object.assign because callable and has properties
  const googleAIMock = Object.assign(
    jest.fn(() => ({name: 'googleai'})),
    {
      model: jest.fn((modelName: string) => ({
        name: `googleai/${modelName}`,
        withVersion: jest.fn(),
      })),
    }
  );
  const vertexAIMock = Object.assign(
    jest.fn(() => ({name: 'vertexai'})),
    {
      model: jest.fn((modelName: string) => ({
        name: `vertexai/${modelName}`,
        withVersion: jest.fn(),
      })),
    }
  );
  return {
    googleAI: googleAIMock,
    gemini20Flash: {name: 'googleai/gemini-2.0-flash', withVersion: jest.fn()},
    gemini20FlashLite: {
      name: 'googleai/gemini-2.0-flash-lite',
      withVersion: jest.fn(),
    },

    vertexAI: vertexAIMock,
    gemini20Flash001: {
      name: 'vertexai/gemini-2.0-flash-001',
      withVersion: jest.fn(),
    },
    gemini15Flash: {name: 'vertexai/gemini-1.5-flash', withVersion: jest.fn()},
    gemini15Pro: {name: 'vertexai/gemini-1.5-pro', withVersion: jest.fn()},
  };
});

import {
  BucketAccessDeniedError,
  getImageBase64,
} from '../../src/generative-client/image_utils';

jest.mock('../../src/generative-client/image_utils.ts', () => {
  const prevProvider = process.env.GENERATIVE_AI_PROVIDER;
  process.env.GENERATIVE_AI_PROVIDER = prevProvider || 'google-ai';
  const actual = jest.requireActual(
    '../../src/generative-client/image_utils.ts'
  ) as {BucketAccessDeniedError: typeof BucketAccessDeniedError};
  if (prevProvider === undefined) {
    delete process.env.GENERATIVE_AI_PROVIDER;
  }
  return {
    BucketAccessDeniedError: actual.BucketAccessDeniedError,
    getImageBase64: jest.fn(() => Promise.resolve('base64EncodedImage')),
  };
});

describe('GenkitGenerativeClient', () => {
  const mockConfig: Config = {
    vertex: {
      model: 'gemini-1.5-flash',
    },
    googleAi: {
      model: 'gemini-1.5-flash',
      apiKey: 'test-api-key',
    },
    model: 'gemini-1.5-flash',
    location: 'europe-west1', // Function location (should NOT be used for Vertex AI)
    projectId: 'test-project',
    instanceId: 'test-instance',
    prompt: 'Test prompt',
    responseField: 'output',
    collectionName: 'users/{uid}/discussions/{discussionId}/messages',
    temperature: 0.7,
    topP: 0.9,
    topK: 50,
    candidates: {
      field: 'candidates',
      count: 1,
      shouldIncludeCandidatesField: false,
    },
    maxOutputTokens: 256,
    maxOutputTokensVertex: 1024,
    provider: 'google-ai',
    vertexAiLocation: 'us-central1', // Vertex AI location (should be used)
    apiKey: 'test-api-key',
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
      },
    ],
    bucketName: 'test-bucket',
    imageField: 'image',
    // enableGenkitMonitoring: true,
  };

  const mockGenerateResponse = {
    text: 'Generated text response',
    finishReason: 'stop',
    usage: {
      inputTokens: 10,
      outputTokens: 20,
      totalTokens: 30,
    },
    custom: null,
    raw: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with correct plugin and client for Google AI', () => {
    new GenkitGenerativeClient(mockConfig);

    expect(googleAI).toHaveBeenCalledWith({apiKey: 'test-api-key'});
    expect(genkit).toHaveBeenCalledWith({
      plugins: [expect.anything()],
    });
  });

  it('should initialize with correct plugin and client for Vertex AI using vertexAiLocation', () => {
    const vertexConfig: Config = {
      ...mockConfig,
      provider: 'vertex-ai',
      googleAi: {model: 'gemini-1.5-flash', apiKey: '123'},
      model: 'gemini-1.5-flash',
    };
    new GenkitGenerativeClient(vertexConfig);

    // Should use vertexAiLocation (us-central1), not function location (europe-west1)
    expect(vertexAI).toHaveBeenCalledWith({location: 'us-central1'});
    expect(genkit).toHaveBeenCalledWith({
      plugins: [expect.anything()],
    });
  });

  it('should throw an error if no API key is provided for Google AI', () => {
    const invalidConfig: Config = {
      ...mockConfig,
      googleAi: {model: 'gemini-1.5-flash', apiKey: undefined},
    };

    expect(() => new GenkitGenerativeClient(invalidConfig)).toThrow(
      'API key required for Google AI.'
    );
  });

  it('should throw an error if an invalid provider is specified', () => {
    const invalidConfig: Config = {...mockConfig, provider: 'invalid-provider'};

    expect(() => new GenkitGenerativeClient(invalidConfig)).toThrow(
      'Invalid provider specified.'
    );
  });

  it('should create the correct model reference', () => {
    const modelReference = GenkitGenerativeClient.createModelReference(
      'gemini-3.6-flash',
      'google-ai'
    );

    expect(modelReference).toHaveProperty('name');

    expect(modelReference.name).toBe('googleai/gemini-3.6-flash');
  });

  it('should create a model reference for an unlisted model id', () => {
    const googleAiReference = GenkitGenerativeClient.createModelReference(
      'gemini-9-flash',
      'google-ai'
    );
    const vertexAiReference = GenkitGenerativeClient.createModelReference(
      'gemini-9-flash',
      'vertex-ai'
    );

    expect(googleAiReference.name).toBe('googleai/gemini-9-flash');
    expect(vertexAiReference.name).toBe('vertexai/gemini-9-flash');
  });

  it('should call generate with correct options and return response', async () => {
    const client = new GenkitGenerativeClient(mockConfig);
    client.client.generate = jest.fn(() =>
      Promise.resolve(mockGenerateResponse as unknown as GenerateResponse<any>)
    );

    const response = await client.generate('Test prompt', {
      image: 'path/to/image.jpg',
    });

    expect(client.client.generate).toHaveBeenCalledWith({
      messages: [
        {
          role: 'user',
          content: [
            {text: 'Test prompt'},
            {media: {url: 'data:image/jpeg;base64,base64EncodedImage'}},
          ],
        },
      ],
      model: expect.any(Object),
      config: expect.any(Object),
      image: 'path/to/image.jpg',
    });

    expect(response).toEqual({candidates: ['Generated text response']});
  });

  it('should generate from text only when the image field is configured but the document has no image', async () => {
    const client = new GenkitGenerativeClient(mockConfig);
    client.client.generate = jest.fn(() =>
      Promise.resolve(mockGenerateResponse as unknown as GenerateResponse<any>)
    );

    const response = await client.generate('Test prompt');

    expect(client.client.generate).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [{role: 'user', content: [{text: 'Test prompt'}]}],
      })
    );
    expect(response).toEqual({candidates: ['Generated text response']});
  });

  it('should merge per-call safetySettings into the generate config', async () => {
    const client = new GenkitGenerativeClient(mockConfig);
    client.client.generate = jest.fn(() =>
      Promise.resolve(mockGenerateResponse as unknown as GenerateResponse<any>)
    );

    const callerSafetySettings = [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
      },
    ];

    await client.generate('Test prompt', {
      image: 'path/to/image.jpg',
      safetySettings: callerSafetySettings,
    } as never);

    expect(client.client.generate).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          safetySettings: callerSafetySettings,
        }),
      })
    );
  });

  it('should process an image if provided', async () => {
    const client = new GenkitGenerativeClient(mockConfig);
    client.client.generate = jest.fn(() =>
      Promise.resolve(mockGenerateResponse as unknown as GenerateResponse<any>)
    );

    const response = await client.generate('Test prompt', {
      image: 'path/to/image.jpg',
    });

    expect(client.client.generate).toHaveBeenCalledWith({
      messages: [
        {
          role: 'user',
          content: [
            {text: 'Test prompt'},
            {media: {url: 'data:image/jpeg;base64,base64EncodedImage'}},
          ],
        },
      ],
      model: {
        name: 'googleai/gemini-1.5-flash',
        withVersion: expect.any(Function),
      },
      config: {
        topP: 0.9,
        topK: 50,
        temperature: 0.7,
        maxOutputTokens: 256,
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
          },
        ],
      },
      image: 'path/to/image.jpg',
    });

    expect(response).toEqual({candidates: ['Generated text response']});
  });

  it('should log an error and throw if generate fails', async () => {
    const client = new GenkitGenerativeClient(mockConfig);
    const error = new Error('Generation failed');
    client.client.generate = jest.fn(() => Promise.reject(error));
    logger.error = jest.fn();

    await expect(
      client.generate('Test prompt', {image: 'path/to/image.jpg'})
    ).rejects.toThrow('Content generation failed.');

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to generate content:',
      error
    );
  });
});

describe('GenkitGenerativeClient.shouldUseGenkitClient', () => {
  const baseConfig: Config = {
    vertex: {model: 'gemini-1.0-pro'},
    googleAi: {model: 'gemini-1.5-flash', apiKey: 'test-api-key'},
    model: 'gemini-1.5-flash',
    location: 'europe-west1',
    projectId: 'test-project',
    instanceId: 'test-instance',
    prompt: 'Test prompt',
    responseField: 'output',
    collectionName: 'users/{uid}/discussions/{discussionId}/messages',
    temperature: 0.7,
    topP: 0.9,
    topK: 50,
    candidates: {
      field: 'candidates',
      count: 1,
      shouldIncludeCandidatesField: false,
    },
    maxOutputTokens: 256,
    maxOutputTokensVertex: 1024,
    provider: 'google-ai',
    vertexAiLocation: 'us-central1',
    apiKey: 'test-api-key',
    safetySettings: [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
      },
    ],
    bucketName: 'test-bucket',
    imageField: 'image',
    // enableGenkitMonitoring: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true for a retired pro-vision id (no special case)', () => {
    const config = {...baseConfig, model: 'gemini-pro-vision'};

    const result = GenkitGenerativeClient.shouldUseGenkitClient(config);

    expect(result).toBe(true);
  });

  it('should return false if multiple candidates are requested', () => {
    const config = {
      ...baseConfig,
      candidates: {
        field: 'candidates',
        count: 2,
        shouldIncludeCandidatesField: true,
      },
    };

    const result = GenkitGenerativeClient.shouldUseGenkitClient(config);

    expect(result).toBe(false);
  });

  it('should return true for a model id that is not in the known list', () => {
    const config = {...baseConfig, model: 'gemini-9-flash'};

    const result = GenkitGenerativeClient.shouldUseGenkitClient(config);

    expect(result).toBe(true);
  });

  it('should return true if conditions are met for Genkit client usage', () => {
    const result = GenkitGenerativeClient.shouldUseGenkitClient(baseConfig);

    expect(result).toBe(true);
  });

  it('should propagate BucketAccessDeniedError with bucket allowlist guidance', async () => {
    const client = new GenkitGenerativeClient(baseConfig);
    (getImageBase64 as jest.Mock).mockRejectedValueOnce(
      new BucketAccessDeniedError('other-bucket')
    );

    await expect(
      client.generate('Describe image', {image: 'gs://other-bucket/pic.png'})
    ).rejects.toThrow(BucketAccessDeniedError);

    (getImageBase64 as jest.Mock).mockRejectedValueOnce(
      new BucketAccessDeniedError('other-bucket')
    );
    await expect(
      client.generate('Describe image', {image: 'gs://other-bucket/pic.png'})
    ).rejects.toThrow(
      'Access denied: bucket "other-bucket" is not in the allowed storage buckets. Configure ALLOWED_STORAGE_BUCKETS to allow additional buckets.'
    );
  });

  it('should wrap non-allowlist image errors as Image processing failed.', async () => {
    const client = new GenkitGenerativeClient(baseConfig);
    (getImageBase64 as jest.Mock).mockRejectedValueOnce(
      new Error('corrupt image')
    );

    await expect(
      client.generate('Describe image', {image: 'gs://test-project/pic.png'})
    ).rejects.toThrow('Image processing failed.');
  });
});
