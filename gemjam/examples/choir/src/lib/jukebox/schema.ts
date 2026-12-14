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

import { Type, type Schema } from '@google/genai'
import { singerOrder } from '../choir/singers'

export const responseSchema: Schema = {
        type: Type.OBJECT, required: ['name', 'bpm', 'notes'],
        properties: {
          name: { type: Type.STRING },
          bpm: { type: Type.INTEGER },
          notes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT, required: ['singer', 'pitch', 'startBeat', 'durationBeats'],
              properties: {
                singer: { type: Type.STRING, enum: singerOrder },
                pitch: { type: Type.INTEGER },
                startBeat: { type: Type.NUMBER },
                durationBeats: { type: Type.NUMBER },
              },
            },
          },
        },
      }
