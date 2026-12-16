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

import * as admin from 'firebase-admin';
import {Timestamp} from 'firebase-admin/firestore';
import * as firebaseFunctionsTest from 'firebase-functions-test';
import {FirestoreOnWriteProcessor} from '../../src/firestore-onwrite-processor';
import {WrappedFunction} from 'firebase-functions-test/lib/v1';
import {Change, firestore} from 'firebase-functions/v1';
import {recordDocumentStates} from '../util';

const fft = firebaseFunctionsTest({
  projectId: 'demo-gcp',
});

process.env.GCLOUD_PROJECT = 'demo-gcp';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';

type DocumentReference = admin.firestore.DocumentReference;
type DocumentData = admin.firestore.DocumentData;
type DocumentSnapshot = admin.firestore.DocumentSnapshot<DocumentData>;
type WrappedFirebaseFunction = WrappedFunction<
  Change<DocumentSnapshot | undefined>,
  void
>;

admin.initializeApp({
  projectId: 'demo-gcp',
});

let collectionName: string;

const processor = new FirestoreOnWriteProcessor<string, {output: string}>({
  inputField: 'input',
  processFn: async (input: string) => {
    return {output: input};
  },
  errorFn: JSON.stringify,
});

describe('SingleFieldProcessor', () => {
  let recorder: ReturnType<typeof recordDocumentStates>;
  let wrappedGenerateMessage: WrappedFirebaseFunction;
  let docId: string;

  // clear firestore
  beforeEach(async () => {
    collectionName = 'test';
    docId = '123';

    const testFunction = firestore
      .document(`${collectionName}/${docId}`)
      .onWrite(async (change, _context) => {
        return await processor.run(change);
      });

    wrappedGenerateMessage = fft.wrap(testFunction) as WrappedFirebaseFunction;

    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-gcp/databases/(default)/documents`,
      {method: 'DELETE'}
    );
    jest.clearAllMocks();

    recorder = recordDocumentStates();
  });

  afterEach(() => {
    recorder.stop();
    jest.clearAllMocks();
  });

  test('should run when not given order field', async () => {
    const data = {
      input: 'test',
    };
    const ref = await admin.firestore().collection(collectionName).add(data);

    await simulateFunctionTriggered(wrappedGenerateMessage)(ref);
    const firestoreCallData = recorder.states;
    expect(firestoreCallData).toHaveLength(3);

    // for (const call of firestoreCallData) {
    //   console.log(call);
    // }

    expect(firestoreCallData[0]).toEqual({input: 'test'});
    expect(firestoreCallData[1]).toEqual({
      input: 'test',
      createTime: expect.any(Timestamp),
      status: {
        state: 'PROCESSING',
        startTime: expect.any(Timestamp),
        updateTime: expect.any(Timestamp),
      },
    });
    expect(firestoreCallData[1].status.startTime).toEqual(
      firestoreCallData[1].status.updateTime
    );
    const createTime = firestoreCallData[1].createTime;
    expect(firestoreCallData[2]).toEqual({
      input: 'test',
      output: 'test',
      createTime,
      status: {
        state: 'COMPLETED',
        updateTime: expect.any(Timestamp),
        completeTime: expect.any(Timestamp),
        startTime: expect.any(Timestamp),
      },
    });
    expect(firestoreCallData[2]).toHaveProperty('createTime', createTime);
    expect(firestoreCallData[2].status.updateTime).toEqual(
      firestoreCallData[2].status.completeTime
    );
  });
  test('should run when given order field', async () => {
    const customCreateTime = new Date().toISOString();
    const data = {
      input: 'test',
      createTime: customCreateTime,
    };

    const ref = await admin.firestore().collection(collectionName).add(data);

    await simulateFunctionTriggered(wrappedGenerateMessage)(ref);
    const firestoreCallData = recorder.states;
    expect(firestoreCallData).toHaveLength(3);

    // for (const call of firestoreCallData) {
    //   console.log(call);
    // }

    expect(firestoreCallData[0]).toEqual({
      input: 'test',
      createTime: customCreateTime,
    });

    expect(firestoreCallData[1]).toEqual({
      input: 'test',
      createTime: customCreateTime,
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
      input: 'test',
      output: 'test',
      createTime: customCreateTime,
      status: {
        state: 'COMPLETED',
        updateTime: expect.any(Timestamp),
        completeTime: expect.any(Timestamp),
        startTime: expect.any(Timestamp),
      },
    });
    expect(firestoreCallData[2].status.updateTime).toEqual(
      firestoreCallData[2].status.completeTime
    );
  });
});

const simulateFunctionTriggered =
  (wrappedFunction: WrappedFirebaseFunction) =>
  async (ref: DocumentReference, before?: DocumentSnapshot) => {
    const data = (await ref.get()).data() as {[key: string]: unknown};
    const beforeFunctionExecution = fft.firestore.makeDocumentSnapshot(
      data,
      `${collectionName}/${ref.id}`
    ) as DocumentSnapshot;
    const change = fft.makeChange(before, beforeFunctionExecution);
    await wrappedFunction(change);
    return beforeFunctionExecution;
  };
