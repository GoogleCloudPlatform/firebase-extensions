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
import {logger} from 'firebase-functions/v1';
import config, {resolveAllowedStorageBuckets} from '../config';

// sharp 0.35 types its CommonJS export as an ES default export, which this
// CommonJS build can't import without esModuleInterop, so require it directly.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp: typeof import('sharp').default = require('sharp');

// sharp 0.35 refuses images with more than 5 channels by default. Allow more,
// but keep a bound because the input is user-controlled.
const sharpInputOptions = {limitInputChannels: 16};

export const isFromStorage = (image: string): boolean => {
  return image.startsWith('gs://');
};

export async function getImageBase64(
  image: string,
  provider: 'google-ai' | 'vertex-ai'
): Promise<string> {
  let buffer: Buffer;
  let imageExtension: string;

  if (image.startsWith('gs://')) {
    const response = await getImageFromStorage(image);
    buffer = response.buffer;
    imageExtension = response.imageExtension;
  } else {
    const base64String = image.replace(/^data:image\/\w+;base64,/, '');
    buffer = Buffer.from(base64String, 'base64');
    imageExtension = base64String.split(';')[0].split('/')[1];
  }

  const imageSize = buffer.byteLength / 1_000_000;

  if ((imageSize > 0.999 && provider === 'google-ai') || imageSize > 3.99) {
    return await compressImage(buffer, imageExtension, imageSize);
  }

  return buffer.toString('base64');
}

export class BucketAccessDeniedError extends Error {
  constructor(bucketName: string) {
    super(
      `Access denied: bucket "${bucketName}" is not in the allowed storage buckets. Configure ALLOWED_STORAGE_BUCKETS to allow additional buckets.`
    );
    this.name = 'BucketAccessDeniedError';
  }
}

export function getAllowedStorageBuckets(): Set<string> {
  return resolveAllowedStorageBuckets(
    process.env.ALLOWED_STORAGE_BUCKETS,
    config?.projectId || process.env.PROJECT_ID
  );
}

export async function getImageFromStorage(image: string) {
  // e.g from gs://invertase--palm-demo.appspot.com/the-matrix.jpeg
  // we get invertase--palm-demo.appspot.com
  const bucketName = extractBucketName(image);
  const allowedBuckets = getAllowedStorageBuckets();

  if (!allowedBuckets.has(bucketName)) {
    throw new BucketAccessDeniedError(bucketName);
  }

  const expectedPrefix = `gs://${bucketName}/`;
  if (!image.startsWith(expectedPrefix)) {
    throw new Error('Unable to extract image path from Cloud Storage URI.');
  }

  const fileName = image.slice(expectedPrefix.length);
  if (!fileName) {
    throw new Error('Unable to extract image path from Cloud Storage URI.');
  }

  const lastSegment = fileName.split('/').pop() || '';
  const dotIndex = lastSegment.lastIndexOf('.');
  const imageExtension =
    dotIndex > 0 ? lastSegment.slice(dotIndex + 1).toLowerCase() : '';

  if (!['jpg', 'jpeg', 'png'].includes(imageExtension)) {
    throw new Error('Unable to extract image extension.');
  }

  return {
    buffer: (
      await admin.storage().bucket(bucketName).file(fileName).download()
    )[0],
    imageExtension,
  };
}

export function extractBucketName(url: string) {
  if (!url.startsWith('gs://')) {
    throw new Error('Invalid URL format');
  }

  // Split the URL by '://'
  const parts = url.split('gs://');

  // Check if the URL is correctly formatted
  if (parts.length !== 2) {
    throw new Error('Invalid URL format');
  }

  // Further split the second part by '/' to isolate the bucket name
  const bucketAndPath = parts[1].split('/', 1);
  const bucketName = bucketAndPath[0];

  if (!bucketName) {
    throw new Error('Invalid URL format');
  }

  return bucketName;
}

export const compressImageBuffer = async (
  buffer: Buffer,
  imageExtension: string
) => {
  logger.info(`Compressing image with extension ${imageExtension}`);
  switch (imageExtension) {
    case 'png':
      return await sharp(buffer, sharpInputOptions)
        .png({quality: 50, compressionLevel: 6})
        .resize(200, 200, {fit: 'inside'})
        .toBuffer();
    case 'jpg':
    case 'jpeg': {
      const image = sharp(buffer, sharpInputOptions);
      const {channels} = await image.metadata();
      // sharp 0.35 blends the last channel of images with more than 4 channels
      // as transparency, which darkens them. Ignore it, as sharp 0.33 did.
      if (channels > 4) {
        image.removeAlpha();
      }
      return await image
        .jpeg({quality: 50})
        .resize(200, 200, {fit: 'inside'})
        .toBuffer();
    }
    default:
      throw new Error(`Image extension ${imageExtension} not supported.`);
  }
};

const compressImage = async (
  buffer: Buffer,
  imageExtension: string,
  imageSize: number
) => {
  logger.warn(
    `Image is too large (${imageSize}MB) for the selected Gemini API, extension will attempt to compress image.`
  );
  logger.info(`Compressing image with extension ${imageExtension}`);
  performance.mark('start-compress');
  const compressedImage = await compressImageBuffer(buffer, imageExtension);
  performance.mark('end-compress');
  const measure = performance.measure(
    'compress',
    'start-compress',
    'end-compress'
  );
  logger.info(`Compression took ${measure.duration}ms`);
  logger.info(
    `Compressed image size: ${compressedImage.byteLength / 1_000_000}MB`
  );
  return compressedImage.toString('base64');
};
