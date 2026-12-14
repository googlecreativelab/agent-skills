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
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { singers, singerOrder } from '../choir/src/lib/choir/singers.ts'
import { choirSamples } from '../choir/src/lib/audio/samples.ts'
import { bassBanks, pianoSamples, drumSampleBanks, drumSampleUrl } from '../jazz-trio/src/lib/audio/samples.ts'
import { instrumentModels } from '../jazz-trio/src/lib/stage/models.ts'

function checkAsset(app, url) {
  assert.ok(url.startsWith('/') && !url.includes('..'), `Public asset URL: ${url}`)
  const file = new URL(`../${app}/public${url}`, import.meta.url)
  const bytes = readFileSync(file)
  assert.ok(bytes.length > 32, `${app}${url}: empty or truncated asset`)
  if (url.endsWith('.glb')) {
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', url)
    assert.equal(bytes.readUInt32LE(4), 2, url)
    assert.equal(bytes.readUInt32LE(8), bytes.length, url)
  } else if (url.endsWith('.wav')) {
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', url)
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE', url)
  } else if (url.endsWith('.mp3')) {
    assert.ok(bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0), url)
  }
}

test('every Choir model and sample mapping resolves to a served asset', () => {
  for (const singer of singerOrder) {
    checkAsset('choir', `/models/${singers[singer].model}.glb`)
    const members = choirSamples(singer)
    assert.equal(members.length, 4)
    for (const takes of members) for (const sample of takes) {
      assert.ok(Number.isFinite(sample.root))
      checkAsset('choir', sample.url)
    }
  }
})

test('every Jazz Trio model, bass bank, piano sample, and drum layer resolves', () => {
  for (const [, file] of instrumentModels) checkAsset('jazz-trio', `/models/${file}.glb`)
  for (const sample of [...pianoSamples, ...Object.values(bassBanks).flat()]) {
    for (const value of [sample.root, sample.gainDb, sample.tuningCents]) assert.ok(Number.isFinite(value))
    checkAsset('jazz-trio', sample.url)
  }
  for (const [drum, layers] of Object.entries(drumSampleBanks)) {
    assert.equal(layers.at(-1).through, 127, `${drum}: covers maximum velocity`)
    for (const layer of layers) for (const take of layer.takes) {
      checkAsset('jazz-trio', drumSampleUrl(`${drum}-${take}`))
    }
  }
})
