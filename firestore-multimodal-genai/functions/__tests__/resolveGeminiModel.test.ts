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
import {resolve as pathResolve} from 'path';

process.env.GENERATIVE_AI_PROVIDER =
  process.env.GENERATIVE_AI_PROVIDER || 'google-ai';

import {
  DEFAULT_GEMINI_MODEL,
  RETIRED_GEMINI_MODELS,
  VERTEX_AI_RETIRED_GEMINI_MODELS,
  resolveGeminiModel,
} from '../src/config';

describe('resolveGeminiModel', () => {
  test('uses the default model when none is set', () => {
    expect(resolveGeminiModel(undefined)).toBe('gemini-3.8-flash');
    expect(resolveGeminiModel('')).toBe('gemini-3.8-flash');
  });

  test.each([
    ['gemini-pro', 'gemini-3.8-flash'],
    ['gemini-1.0-pro', 'gemini-3.8-flash'],
    ['gemini-1.5-flash-002', 'gemini-3.8-flash'],
    ['gemini-2.0-flash', 'gemini-3.8-flash'],
    ['gemini-2.0-flash-lite-001', 'gemini-3.5-flash-lite'],
    ['gemini-2.5-pro', 'gemini-3.8-flash'],
    ['gemini-2.5-flash', 'gemini-3.8-flash'],
    ['gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'],
    ['gemini-3-pro-preview', 'gemini-3.8-flash'],
  ])('replaces retired model %s with %s', (retired, replacement) => {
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
    'gemini-4-carbon',
    'gemini-4-neon',
  ])('keeps model %s that is not retired', model => {
    expect(resolveGeminiModel(model, 'google-ai')).toBe(model);
    expect(resolveGeminiModel(model, 'vertex-ai')).toBe(model);
  });

  test('default matches the MODEL default in extension.yaml', () => {
    const extensionYaml = readFileSync(
      pathResolve(__dirname, '../../extension.yaml'),
      'utf8'
    );
    // The MODEL param block runs from its `- param:` line to the next one.
    const modelParam = extensionYaml.match(
      /- param: MODEL\n([\s\S]*?)\n\s*- param:/
    );
    expect(modelParam?.[1]).toMatch(/\n\s*default: (\S+)/);
    expect(modelParam![1].match(/\n\s*default: (\S+)/)![1]).toBe(
      DEFAULT_GEMINI_MODEL
    );
  });

  test('every replacement is a current model, not another retired one', () => {
    for (const replacement of [
      ...Object.values(RETIRED_GEMINI_MODELS),
      ...Object.values(VERTEX_AI_RETIRED_GEMINI_MODELS),
    ]) {
      expect(resolveGeminiModel(replacement, 'google-ai')).toBe(replacement);
      expect(resolveGeminiModel(replacement, 'vertex-ai')).toBe(replacement);
    }
  });
});
