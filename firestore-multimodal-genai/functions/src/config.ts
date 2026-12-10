/**
 * Copyright 2023 Google LLC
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
import {SafetySetting as VertexSafetySetting} from '@google-cloud/vertexai';

import {SafetySetting as GoogleAISafetySetting} from '@google/generative-ai';
import {logger} from 'firebase-functions';

export enum GenerativeAIProvider {
  GOOGLE_AI = 'google-ai',
  VERTEX_AI = 'vertex-ai',
}

/** Model used when `MODEL` is unset. Matches the `MODEL` default in extension.yaml. */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

/**
 * Retired Gemini models, mapped to the model that replaces them. Updating the
 * extension keeps the stored `MODEL` value, so older installs may still have
 * one of these set. Every one of them is shut down or no longer served on at
 * least one provider, so swap it for a model that works.
 */
export const RETIRED_GEMINI_MODELS: Record<string, string> = {
  'gemini-pro': 'gemini-3.8-flash',
  'gemini-pro-vision': 'gemini-3.8-flash',
  'gemini-1.0-pro': 'gemini-3.8-flash',
  'gemini-1.0-pro-vision': 'gemini-3.8-flash',
  'gemini-1.5-pro': 'gemini-3.8-flash',
  'gemini-1.5-flash': 'gemini-3.8-flash',
  'gemini-1.5-flash-8b': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash': 'gemini-3.8-flash',
  'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-3-pro-preview': 'gemini-3.8-flash',
};

/**
 * Models retired on Google AI only. Google AI no longer serves the Gemini 2.5
 * models to new users, but Vertex AI still does, so they are only swapped when
 * the provider is Google AI.
 */
export const GOOGLE_AI_RETIRED_GEMINI_MODELS: Record<string, string> = {
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'gemini-2.5-flash': 'gemini-3.8-flash',
  'gemini-2.5-flash-lite': 'gemini-3.5-flash-lite',
};

/**
 * Models retired on Vertex AI only. `gemini-3.6-flash` (the previous default)
 * returns 404 on Vertex AI but is still served by Google AI, so it is only
 * swapped when the provider is Vertex AI.
 */
export const VERTEX_AI_RETIRED_GEMINI_MODELS: Record<string, string> = {
  'gemini-3.6-flash': 'gemini-3.8-flash',
};

/**
 * A model id and the ids it belongs to, from most to least specific: each
 * step drops one trailing version, date, `-latest`, `-preview` or `-exp` part.
 * For example `gemini-2.5-flash-preview-05-20` gives
 * `gemini-2.5-flash-preview-05`, `gemini-2.5-flash-preview` and
 * `gemini-2.5-flash`.
 */
function modelFamilies(id: string): string[] {
  const families = [id];
  let family = id;
  while (/-(\d+|latest|preview|exp)$/.test(family)) {
    family = family.replace(/-(\d+|latest|preview|exp)$/, '');
    families.push(family);
  }
  return families;
}

/**
 * Returns the model to call for a `MODEL` value and provider: the default when
 * unset, the replacement for a retired model (including pinned versions and
 * aliases such as `gemini-1.5-flash-002`, `gemini-1.5-pro-latest`,
 * `gemini-2.5-flash-preview-05-20` and `gemini-2.0-flash-exp`), and any other
 * id unchanged.
 */
export function resolveGeminiModel(model?: string, provider?: string): string {
  const id = model?.trim();
  if (!id) return DEFAULT_GEMINI_MODEL;
  const retired = {
    ...RETIRED_GEMINI_MODELS,
    ...(provider === GenerativeAIProvider.GOOGLE_AI
      ? GOOGLE_AI_RETIRED_GEMINI_MODELS
      : {}),
    ...(provider === GenerativeAIProvider.VERTEX_AI
      ? VERTEX_AI_RETIRED_GEMINI_MODELS
      : {}),
  };
  for (const family of modelFamilies(id)) {
    if (retired[family]) return retired[family];
  }
  return id;
}

/**
 * The Vertex AI location to use for a replacement model. Replacement models
 * are only served from the `global`, `us` and `eu` endpoints, so a single
 * region moves to the multi-region that contains it, or to `global`.
 */
export function replacementModelLocation(location?: string): string {
  if (!location || ['global', 'us', 'eu'].includes(location)) {
    return location || 'global';
  }
  if (location.startsWith('us-')) return 'us';
  if (location.startsWith('europe-')) return 'eu';
  return 'global';
}

const configuredModel = process.env.MODEL;
const model = resolveGeminiModel(
  configuredModel,
  process.env.GENERATIVE_AI_PROVIDER
);
const modelReplaced = !!configuredModel && model !== configuredModel;

const configuredVertexAiLocation =
  process.env.VERTEX_AI_PROVIDER_LOCATION == 'null'
    ? process.env.LOCATION!
    : process.env.VERTEX_AI_PROVIDER_LOCATION!;
// A retired model's replacement may not be served from the old location.
const vertexAiLocation =
  modelReplaced &&
  process.env.GENERATIVE_AI_PROVIDER === GenerativeAIProvider.VERTEX_AI
    ? replacementModelLocation(configuredVertexAiLocation)
    : configuredVertexAiLocation;

if (modelReplaced) {
  logger.warn(
    `Model '${configuredModel}' is retired or no longer available, using '${model}' instead` +
      (vertexAiLocation !== configuredVertexAiLocation
        ? ` in Vertex AI location '${vertexAiLocation}'.`
        : '.') +
      ' Reconfigure the extension to choose a model.'
  );
}

export interface Config {
  vertex: {
    model: string;
  };
  googleAi: {
    model: string;
    apiKey?: string;
  };
  model: string;
  location: string;
  projectId: string;
  instanceId: string;
  prompt: string;
  responseField: string;
  collectionName: string;
  temperature?: number;
  topP?: number;
  topK?: number;
  candidates: {
    field: string;
    count: number;
    shouldIncludeCandidatesField: boolean;
  };
  maxOutputTokens?: number;
  maxOutputTokensVertex?: number;
  provider: string;
  vertexAiLocation: string;
  apiKey?: string;
  safetySettings?: GoogleAISafetySetting[] | VertexSafetySetting[];
  bucketName?: string;
  imageField: string;
  enableGenkitMonitoring?: boolean;
}

function getSafetySettings(): GoogleAISafetySetting[] | VertexSafetySetting[] {
  const categories = [
    'HARM_CATEGORY_HATE_SPEECH',
    'HARM_CATEGORY_DANGEROUS_CONTENT',
    'HARM_CATEGORY_HARASSMENT',
    'HARM_CATEGORY_SEXUALLY_EXPLICIT',
  ];

  const settings = [];

  for (const category of categories) {
    if (process.env[category]) {
      settings.push({
        category,
        threshold: process.env[category],
      });
    }
  }

  switch (process.env.GENERATIVE_AI_PROVIDER) {
    case 'vertex-ai':
      return settings as VertexSafetySetting[];
    case 'google-ai':
      return settings as GoogleAISafetySetting[];
    default:
      throw new Error('Invalid Provider');
  }
}

const defaultBucketName = process.env.PROJECT_ID
  ? `${process.env.PROJECT_ID}.appspot.com`
  : undefined;

export function resolveAllowedStorageBuckets(
  allowedBucketsEnv?: string,
  projectId?: string
): Set<string> {
  const allowed = new Set<string>();

  if (allowedBucketsEnv !== undefined && allowedBucketsEnv !== '') {
    for (const bucket of allowedBucketsEnv.split(',')) {
      const normalized = bucket
        .trim()
        .replace(/^gs:\/\//, '')
        .replace(/\/+$/, '');
      if (normalized) {
        allowed.add(normalized);
      }
    }
    return allowed;
  }

  const trimmedProjectId = projectId?.trim();
  if (trimmedProjectId) {
    allowed.add(`${trimmedProjectId}.appspot.com`);
    allowed.add(`${trimmedProjectId}.firebasestorage.app`);
  }

  return allowed;
}

const candidates = {
  field: process.env.CANDIDATES_FIELD || 'candidates',
  count: process.env.CANDIDATE_COUNT
    ? parseInt(process.env.CANDIDATE_COUNT)
    : 1,
  shouldIncludeCandidatesField:
    process.env.GENERATIVE_AI_PROVIDER === 'generative' &&
    process.env.CANDIDATES_FIELD &&
    process.env.CANDIDATE_COUNT &&
    parseInt(process.env.CANDIDATE_COUNT) > 1,
};

export default {
  vertex: {
    model,
  },
  googleAi: {
    model,
    apiKey: process.env.API_KEY,
  },
  model,
  location: process.env.LOCATION!,
  projectId: process.env.PROJECT_ID!,
  instanceId: process.env.EXT_INSTANCE_ID!,
  collectionName:
    process.env.COLLECTION_NAME ||
    'users/{uid}/discussions/{discussionId}/messages',
  prompt: process.env.PROMPT!,
  responseField: process.env.RESPONSE_FIELD || 'output',
  temperature: process.env.TEMPERATURE
    ? parseFloat(process.env.TEMPERATURE)
    : undefined,
  topP: process.env.TOP_P ? parseFloat(process.env.TOP_P) : undefined,
  topK: process.env.TOP_K ? parseInt(process.env.TOP_K) : undefined,
  candidates,
  provider: process.env.GENERATIVE_AI_PROVIDER,
  vertexAiLocation,
  maxOutputTokensVertex: process.env.MAX_OUTPUT_TOKENS
    ? parseInt(process.env.MAX_OUTPUT_TOKENS)
    : 1024,
  apiKey: process.env.API_KEY,
  safetySettings: getSafetySettings(),
  bucketName: defaultBucketName,
  imageField: process.env.IMAGE_FIELD,
  enableGenkitMonitoring: process.env.ENABLE_GENKIT_MONITORING === 'yes',
} as Config;
