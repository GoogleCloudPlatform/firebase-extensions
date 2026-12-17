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

import {
  DocumentData,
  DocumentReference,
  Timestamp,
  WriteResult,
} from 'firebase-admin/firestore';

/**
 * Records the contents of a document after each write made to it, starting
 * with its creation.
 *
 * Use this instead of counting `onSnapshot` calls: a listener may merge writes
 * that happen close together into one snapshot, so the number of snapshots it
 * receives is not predictable. Each write is read back before it resolves, so
 * every state is recorded exactly once and in order.
 *
 * Call `stop` when the test ends to restore the original methods.
 */
export const recordDocumentStates = () => {
  const states: DocumentData[] = [];

  const spies = (['create', 'update'] as const).map(method => {
    const write = DocumentReference.prototype[method] as (
      ...args: unknown[]
    ) => Promise<WriteResult>;

    return jest
      .spyOn(DocumentReference.prototype, method)
      .mockImplementation(async function (
        this: DocumentReference,
        ...args: unknown[]
      ) {
        const result = await write.apply(this, args);
        states.push((await this.get()).data()!);
        return result;
      });
  });

  return {states, stop: () => spies.forEach(spy => spy.mockRestore())};
};

export const expectToProcessCorrectly = (
  firestoreCallData: any[],
  message: any,
  mockResponse = 'test response',
  candidateCount?: number
) => {
  expect(firestoreCallData[0]).toEqual({
    ...message,
  });

  expect(firestoreCallData[1]).toEqual({
    ...message,
    status: {
      state: 'PROCESSING',
      startTime: expect.any(Timestamp),
      updateTime: expect.any(Timestamp),
    },
  });

  expect(firestoreCallData[1].status.startTime).toEqual(
    firestoreCallData[1].status.updateTime
  );

  const expectedCandidates =
    candidateCount !== undefined
      ? Array(candidateCount).fill(mockResponse)
      : [];

  const expectedCompleteData =
    expectedCandidates.length > 0
      ? {
          ...message,
          output: mockResponse,
          candidates: expectedCandidates,
          status: {
            state: 'COMPLETED',
            startTime: expect.any(Timestamp),
            updateTime: expect.any(Timestamp),
            completeTime: expect.any(Timestamp),
          },
        }
      : {
          ...message,
          output: mockResponse,
          status: {
            state: 'COMPLETED',
            startTime: expect.any(Timestamp),
            updateTime: expect.any(Timestamp),
            completeTime: expect.any(Timestamp),
          },
        };

  expect(firestoreCallData[2]).toEqual(expectedCompleteData);

  expect(firestoreCallData[2].status.startTime).toEqual(
    firestoreCallData[1].status.startTime
  );

  expect(firestoreCallData[2].status.updateTime).toEqual(
    firestoreCallData[2].status.completeTime
  );
};

export const expectToError = (
  firestoreCallData: any[],
  message: any,
  errorMessage: string
) => {
  expect(firestoreCallData[0]).toEqual({
    ...message,
  });

  expect(firestoreCallData[1]).toEqual({
    ...message,
    status: {
      state: 'PROCESSING',
      startTime: expect.any(Timestamp),
      updateTime: expect.any(Timestamp),
    },
  });

  expect(firestoreCallData[1].status.startTime).toEqual(
    firestoreCallData[1].status.updateTime
  );

  expect(firestoreCallData[2]).toEqual({
    ...message,
    status: {
      state: 'ERRORED',
      error: errorMessage,
      startTime: expect.any(Timestamp),
      completeTime: expect.any(Timestamp),
      updateTime: expect.any(Timestamp),
    },
  });
};
