/*
Copyright 2026 Google LLC

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaultGeminiModel, missingGeminiKeyMessage, missingGeminiKeyResponse, readGeminiApiKey, readGeminiModel } from '../packages/gemini-config/server.ts'
import { POST as chat } from '../music-chat/src/app/api/chat/route.ts'
import { POST as lesson } from '../harmony-coach/src/app/api/lesson/route.ts'
import { POST as assess } from '../harmony-coach/src/app/api/assess/route.ts'
import { POST as vibe } from '../audio-reactive-playground/src/app/api/vibe/route.ts'
import { POST as choir } from '../choir/src/app/api/jukebox/route.ts'
import { POST as trio } from '../jazz-trio/src/app/api/jukebox/route.ts'

test('all generation routes return the same actionable missing-key error before parsing or fetching', async t => {
  const previous = process.env.GEMINI_API_KEY
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previous
  })
  t.mock.method(globalThis, 'fetch', () => { throw new Error('Missing-key checks must not reach the network') })
  for (const key of [undefined, '', ' \t\n']) {
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
    assert.equal(readGeminiApiKey(), undefined)
    for (const [name, route] of Object.entries({ chat, lesson, assess, vibe, choir, trio })) {
      // An invalid body also proves configuration is checked first.
      const response = await route(new Request('http://localhost/api', { method: 'POST', body: 'invalid json' }))
      assert.equal(response.status, 503, name)
      assert.deepEqual(await response.json(), {
        error: missingGeminiKeyMessage,
        code: 'MISSING_GEMINI_API_KEY',
      }, name)
    }
  }
  process.env.GEMINI_API_KEY = ' test-only-placeholder '
  assert.equal(readGeminiApiKey(), 'test-only-placeholder')
  assert.equal(missingGeminiKeyResponse(), null)
})

test('readGeminiModel defaults to gemini-4-hydrogen and trims GEMINI_MODEL overrides', t => {
  const previous = process.env.GEMINI_MODEL
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = previous
  })
  assert.equal(defaultGeminiModel, 'gemini-4-hydrogen')
  for (const model of [undefined, '', ' \t\n']) {
    if (model === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = model
    assert.equal(readGeminiModel(), 'gemini-4-hydrogen')
  }
  process.env.GEMINI_MODEL = ' gemini-4-custom '
  assert.equal(readGeminiModel(), 'gemini-4-custom')
})
