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

import { type Schema } from '@google/genai'
import { z } from 'zod'
import { generatedVibeSchema } from '../vibes'

function modelSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(modelSchema)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).flatMap(([key, entry]) => {
    if (['$schema', 'additionalProperties', 'pattern', 'minLength', 'maxLength',
      'minimum', 'maximum', 'minItems', 'maxItems'].includes(key)) return []
    if (key === 'const') return []
    if (key === 'type' && typeof entry === 'string') return [[key, entry.toUpperCase()]]
    return [[key, modelSchema(entry)]]
  }))
}

export const vibeResponseSchema = modelSchema(z.toJSONSchema(generatedVibeSchema, { io: 'input' })) as Schema
