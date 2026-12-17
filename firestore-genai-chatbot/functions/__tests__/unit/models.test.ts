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
  DEFAULT_GEMINI_MODEL,
  replacementModelLocation,
  resolveGeminiModel,
} from '../../src/models';

describe('resolveGeminiModel', () => {
  test.each([
    ['gemini-pro', 'gemini-3.8-flash'],
    ['gemini-pro-vision', 'gemini-3.8-flash'],
    ['gemini-1.0-pro', 'gemini-3.8-flash'],
    ['gemini-1.0-pro-002', 'gemini-3.8-flash'],
    ['gemini-1.0-pro-vision-001', 'gemini-3.8-flash'],
    ['gemini-1.5-pro-002', 'gemini-3.8-flash'],
    ['gemini-1.5-flash', 'gemini-3.8-flash'],
    ['gemini-1.5-flash-8b', 'gemini-3.5-flash-lite'],
    ['gemini-1.5-flash-8b-001', 'gemini-3.5-flash-lite'],
    ['gemini-2.0-flash', 'gemini-3.8-flash'],
    ['gemini-2.0-flash-001', 'gemini-3.8-flash'],
    ['gemini-2.0-flash-lite', 'gemini-3.5-flash-lite'],
    ['gemini-2.0-flash-lite-001', 'gemini-3.5-flash-lite'],
    ['gemini-2.5-pro', 'gemini-3.8-flash'],
    ['gemini-2.5-flash', 'gemini-3.8-flash'],
    ['gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'],
    ['gemini-2.5-pro-preview-06-05', 'gemini-3.8-flash'],
    ['gemini-2.5-flash-preview-05-20', 'gemini-3.8-flash'],
    ['gemini-2.5-flash-preview-09-2025', 'gemini-3.8-flash'],
    ['gemini-2.5-flash-lite-preview-06-17', 'gemini-3.5-flash-lite'],
    ['gemini-2.5-pro-exp-03-25', 'gemini-3.8-flash'],
    ['gemini-2.0-pro-exp-02-05', 'gemini-3.8-flash'],
    ['gemini-2.0-flash-thinking-exp-01-21', 'gemini-3.8-flash'],
    ['gemini-1.5-pro-preview-0409', 'gemini-3.8-flash'],
    ['gemini-1.5-flash-8b-exp-0924', 'gemini-3.5-flash-lite'],
    ['gemini-exp-1206', 'gemini-3.8-flash'],
    ['models/gemini-1.5-flash', 'gemini-3.8-flash'],
    ['googleai/gemini-2.0-flash-lite', 'gemini-3.5-flash-lite'],
    ['vertexai/gemini-2.5-pro', 'gemini-3.8-flash'],
    ['gemini-3-pro-preview', 'gemini-3.8-flash'],
  ])('replaces %s with %s on both providers', (retired, replacement) => {
    expect(resolveGeminiModel(retired, 'google-ai')).toBe(replacement);
    expect(resolveGeminiModel(retired, 'vertex-ai')).toBe(replacement);
  });

  test('replaces gemini-3.6-flash on Vertex AI only', () => {
    expect(resolveGeminiModel('gemini-3.6-flash', 'vertex-ai')).toBe(
      'gemini-3.8-flash'
    );
    expect(resolveGeminiModel('gemini-3.6-flash', 'google-ai')).toBe(
      'gemini-3.6-flash'
    );
  });

  test.each([
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.1-pro-preview',
    'gemini-4-carbon',
    'gemini-4-neon',
    'models/gemini-4-carbon',
    'gemini-2.5-flash-image',
    'gemini-2.5-flash-preview-tts',
    'gemini-2.5-flash-native-audio-preview-09-2025',
    'gemini-pro-latest',
    'gemini-flash-latest',
  ])('keeps %s', model => {
    expect(resolveGeminiModel(model, 'google-ai')).toBe(model);
    expect(resolveGeminiModel(model, 'vertex-ai')).toBe(model);
  });

  test('replacements are not retired themselves', () => {
    for (const model of [DEFAULT_GEMINI_MODEL, 'gemini-3.5-flash-lite']) {
      expect(resolveGeminiModel(model, 'vertex-ai')).toBe(model);
    }
  });

  test('extension.yaml defaults to DEFAULT_GEMINI_MODEL', () => {
    const extensionYaml = readFileSync(
      resolve(__dirname, '../../../extension.yaml'),
      'utf8'
    );
    const modelDefault = extensionYaml.match(
      /- param: MODEL\r?\n[\s\S]*?\n {4}default: (\S+)\r?\n/
    )?.[1];
    expect(modelDefault).toBe(DEFAULT_GEMINI_MODEL);
  });
});

describe('replacementModelLocation', () => {
  test.each([
    [undefined, 'global'],
    ['global', 'global'],
    ['us', 'us'],
    ['eu', 'eu'],
    ['us-central1', 'us'],
    ['us-east4', 'us'],
    ['europe-west1', 'eu'],
    ['europe-west2', 'eu'],
    ['europe-west6', 'eu'],
    ['asia-northeast1', 'global'],
    ['northamerica-northeast1', 'global'],
  ])('maps %s to %s', (location, expected) => {
    expect(replacementModelLocation(location)).toBe(expected);
  });
});
