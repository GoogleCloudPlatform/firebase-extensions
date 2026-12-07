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

import {
  EmbedContentRequest,
  TaskType,
  GoogleGenerativeAI,
} from '@google/generative-ai';
import config, {EMBEDDING_MODEL} from '../config';
import {chunkArray, normalizeVector} from './utils';
import {EmbeddingTaskType} from '../types/embedding_task_type';

// The index is created with 768 dimensions. The SDK types don't include
// outputDimensionality yet, but it sends the request fields as given.
type EmbedRequest = EmbedContentRequest & {outputDimensionality: number};

// The Gemini API accepts at most 100 requests in one batch.
const MAX_BATCH_SIZE = 100;

let client: GoogleGenerativeAI;

const initializeGeminiClient = async () => {
  const t0 = performance.now();

  client = new GoogleGenerativeAI(config.googleAIKey);

  const duration = performance.now() - t0;

  console.log(`Initialized client. This took ${duration}ms`);
};

/**
 * Generates embeddings a given array of sentences using Gemini embedding model.
 *
 * @param text a string or array of strings to be embedded.
 * @param taskType whether the text is a document to index or a search query.
 * @returns an array of arrays containing 768 numbers representing the embedding of the text.
 */
async function getEmbeddingsGemini(
  text: string | string[],
  taskType: EmbeddingTaskType
): Promise<number[][]> {
  if (!client && (typeof text !== 'string' || text.length !== 0)) {
    await initializeGeminiClient();
  }

  const model = client.getGenerativeModel({model: EMBEDDING_MODEL});

  const toRequest = (doc: string): EmbedRequest => ({
    content: {role: 'user', parts: [{text: doc}]},
    taskType: TaskType[taskType],
    outputDimensionality: config.dimension,
  });

  let embeddings: number[][] = [];

  const t0 = performance.now();

  if (Array.isArray(text)) {
    const results = await Promise.all(
      chunkArray(text, MAX_BATCH_SIZE).map(batch =>
        model.batchEmbedContents({requests: batch.map(toRequest)})
      )
    );

    embeddings = results.flatMap(result =>
      result.embeddings.map(embedding => embedding.values)
    );
  } else {
    const result = await model.embedContent(toRequest(text));
    embeddings = [result.embedding.values];
  }

  const duration = performance.now() - t0;
  console.log(`Processed embeddings. This took ${duration}ms`);

  return embeddings.map(normalizeVector);
}

export default getEmbeddingsGemini;
