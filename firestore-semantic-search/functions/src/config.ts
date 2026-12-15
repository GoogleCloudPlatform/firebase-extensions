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

import {AlgorithmConfig} from './types/algorithm_config';

/** The embedding model used by the Gemini and Vertex AI options. */
export const EMBEDDING_MODEL = 'gemini-embedding-001';

/**
 * Vertex AI embedding models that have been retired, mapped to the model that
 * replaces them. PALM_EMBEDDING_MODEL is immutable, so existing installs keep
 * the old value.
 */
export const RETIRED_EMBEDDING_MODELS: Record<string, string> = {
  'textembedding-gecko@001': EMBEDDING_MODEL,
};

/** Returns the Vertex AI embedding model to call for a PALM_EMBEDDING_MODEL value. */
export function resolveEmbeddingModel(model?: string): string {
  if (!model) return EMBEDDING_MODEL;
  return RETIRED_EMBEDDING_MODELS[model] ?? model;
}

export default {
  // System vars
  location: process.env.LOCATION!,
  projectId: process.env.PROJECT_ID!,
  instanceId: process.env.EXT_INSTANCE_ID!,

  // User-defined vars
  doBackfill: process.env.DO_BACKFILL === 'true',
  neighbors: parseInt(process.env.N_COUNT!),
  palmModel: resolveEmbeddingModel(process.env.PALM_EMBEDDING_MODEL),
  collectionName: process.env.COLLECTION_NAME!,
  embeddingMethod: process.env.EMBEDDING_METHOD!,
  googleAIKey: process.env.GOOGLE_AI_KEY!,
  shardSize: process.env.SHARD_SIZE!,
  machineType: process.env.MACHINE_TYPE!,
  acceleratorType: process.env.ACCELERATOR_TYPE!,
  acceleratorCount: parseInt(process.env.ACCELERATOR_COUNT!),
  minReplicaCount: parseInt(process.env.MIN_REPLICA_COUNT!),
  maxReplicaCount: parseInt(process.env.MAX_REPLICA_COUNT!),
  distanceMeasureType: process.env.DISTANCE_MEASURE!,
  fields: Array.from(process.env.FIELDS?.split(',') ?? []),
  algorithmConfig: process.env.ALGORITHM_CONFIG! as AlgorithmConfig,
  featureNormType:
    process.env.DISTANCE_MEASURE === 'COSINE_DISTANCE'
      ? 'UNIT_L2_NORM'
      : 'NONE',

  // Extension-specific vars
  tasksDoc: `_ext-${process.env.EXT_INSTANCE_ID!}/tasks`,
  metadataDoc: `_ext-${process.env.EXT_INSTANCE_ID!}/metadata`,
  dimension: process.env.EMBEDDING_METHOD === 'use' ? 512 : 768,
  bucketName: `${process.env.PROJECT_ID!}-ext-${process.env.EXT_INSTANCE_ID!}`,
};
