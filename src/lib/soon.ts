import { headers } from 'next/headers';

/**
 * What is being read, or nothing when it takes over 150 ms: then stream the page with a skeleton in its place.
 * Only once the status is known, because streaming sends it. Inside the app it waits for all: the browser shows the skeleton.
 */
export async function soon<T extends object>(reading: Promise<T>): Promise<T | undefined> {
  if ((await headers()).get('sec-fetch-dest') === 'empty') {
    return reading;
  }
  return Promise.race([reading, new Promise<undefined>((resolve) => { setTimeout(resolve, 150); })]);
}
