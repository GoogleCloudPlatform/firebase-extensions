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

import {readFileSync} from 'fs';
import {resolve} from 'path';
import {
  EMBEDDING_MODEL,
  RETIRED_EMBEDDING_MODELS,
  resolveEmbeddingModel,
} from '../src/config';
import {normalizeVector} from '../src/common/utils';

describe('resolveEmbeddingModel', () => {
  test('maps the retired gecko model to gemini-embedding-001', () => {
    expect(resolveEmbeddingModel('textembedding-gecko@001')).toBe(
      'gemini-embedding-001'
    );
  });

  test('uses gemini-embedding-001 when the param is unset', () => {
    expect(resolveEmbeddingModel(undefined)).toBe(EMBEDDING_MODEL);
    expect(resolveEmbeddingModel('')).toBe(EMBEDDING_MODEL);
  });

  test('passes other values through', () => {
    expect(resolveEmbeddingModel('gemini-embedding-001')).toBe(
      'gemini-embedding-001'
    );
  });

  test('every PALM_EMBEDDING_MODEL option in extension.yaml is mapped', () => {
    const yaml = readFileSync(
      resolve(__dirname, '../../extension.yaml'),
      'utf8'
    );
    const block = yaml
      .split('- param: PALM_EMBEDDING_MODEL')[1]
      .split('- param:')[0];
    const values = [...block.matchAll(/value: (\S+)/g)].map(m => m[1]);

    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(Object.keys(RETIRED_EMBEDDING_MODELS)).toContain(value);
    }
  });
});

describe('normalizeVector', () => {
  test('scales a vector to unit length', () => {
    const result = normalizeVector([3, 4]);
    expect(result[0]).toBeCloseTo(0.6);
    expect(result[1]).toBeCloseTo(0.8);
  });

  test('leaves a zero vector unchanged', () => {
    expect(normalizeVector([0, 0])).toEqual([0, 0]);
  });
});
