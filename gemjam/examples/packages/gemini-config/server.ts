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

import 'server-only'

// Server-side configuration shared by the example API routes.
export const missingGeminiKeyMessage =
  'Gemini API key is missing. Set GEMINI_API_KEY in this app’s .env.local file or server environment, then restart the app.'

export const defaultGeminiModel = 'gemini-4-hydrogen'

export function readGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined
}

export function readGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || defaultGeminiModel
}

export function missingGeminiKeyResponse(): Response | null {
  return readGeminiApiKey() ? null : Response.json(
    { error: missingGeminiKeyMessage, code: 'MISSING_GEMINI_API_KEY' },
    { status: 503 },
  )
}
