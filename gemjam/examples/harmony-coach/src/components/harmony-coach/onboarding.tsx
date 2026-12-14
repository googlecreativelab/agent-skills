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

'use client'

import { useState } from 'react'

import type { Experience, LearnerProfile, LessonIntent, PracticeMinutes } from '@/lib/types'

const EXPERIENCE: Array<{ value: Experience; label: string; detail: string }> = [
  { value: 'new', label: 'Completely new', detail: 'Start with the shape and the sound.' },
  { value: 'some-chords', label: 'I know a few chords', detail: 'Build on familiar major and minor shapes.' },
  { value: 'progressions', label: 'I can play progressions', detail: 'Explore voicing and smoother movement.' },
  { value: 'comfortable', label: 'Comfortable with harmony', detail: 'Use richer colors and less explanation.' },
]

const GENRES = ['R&B and soul', 'Pop', 'Jazz', 'Hip-hop', 'Gospel', 'Indie and alternative', 'Electronic', 'Classical']

const INTENTS: Array<{ value: LessonIntent; label: string }> = [
  { value: 'one-chord', label: 'Learn one new chord' },
  { value: 'progression', label: 'Learn a progression' },
  { value: 'noodle', label: 'Explore new chord sounds' },
  { value: 'concept', label: 'Understand a concept' },
  { value: 'voice-leading', label: 'Move smoothly between chords' },
  { value: 'surprise', label: 'Surprise me' },
]

export function Onboarding({ profile, onChange, onClose }: {
  profile: LearnerProfile
  onChange: (profile: LearnerProfile) => void
  onClose: () => void
}) {
  const [step, setStep] = useState(0)

  return (
    <div className="onboarding-backdrop" role="presentation">
      <section className="onboarding-card" aria-labelledby="onboarding-title" role="dialog" aria-modal="true">
        <div className="onboarding-topline">
          <span>Personalize your lesson</span>
          <button onClick={onClose} type="button">Skip</button>
        </div>
        <div className="onboarding-progress" aria-label={`Step ${step + 1} of 4`}>
          {[0, 1, 2, 3].map((value) => <span data-active={value <= step} key={value} />)}
        </div>

        {step === 0 ? (
          <div className="onboarding-step">
            <h2 id="onboarding-title">How comfortable are you with chords?</h2>
            <div className="choice-grid">
              {EXPERIENCE.map((choice) => (
                <button
                  data-selected={profile.experience === choice.value}
                  key={choice.value}
                  onClick={() => onChange({ ...profile, experience: choice.value })}
                  type="button"
                >
                  <strong>{choice.label}</strong><small>{choice.detail}</small>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="onboarding-step">
            <h2 id="onboarding-title">What kind of music do you enjoy?</h2>
            <p>Pick up to three.</p>
            <div className="genre-grid">
              {GENRES.map((genre) => {
                const selected = profile.genres.includes(genre)
                return (
                  <button
                    data-selected={selected}
                    key={genre}
                    onClick={() => onChange({
                      ...profile,
                      genres: selected ? profile.genres.filter((value) => value !== genre) : [...profile.genres, genre].slice(-3),
                    })}
                    type="button"
                  >{genre}</button>
                )
              })}
            </div>
            <label className="context-field">Any artists or sounds in mind?
              <input
                onChange={(event) => onChange({ ...profile, context: event.target.value })}
                placeholder="Warm neo-soul, dreamy late-night chords…"
                value={profile.context}
              />
            </label>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="onboarding-step">
            <h2 id="onboarding-title">How much time do you have?</h2>
            <div className="time-grid">
              {([3, 5, 10, 15] as PracticeMinutes[]).map((minutes) => (
                <button
                  data-selected={profile.minutes === minutes}
                  key={minutes}
                  onClick={() => onChange({ ...profile, minutes })}
                  type="button"
                ><strong>{minutes}</strong><small>minutes</small></button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="onboarding-step">
            <h2 id="onboarding-title">What sounds good today?</h2>
            <div className="intent-grid">
              {INTENTS.map((choice) => (
                <button
                  data-selected={profile.intent === choice.value}
                  key={choice.value}
                  onClick={() => onChange({ ...profile, intent: choice.value })}
                  type="button"
                >{choice.label}</button>
              ))}
            </div>
          </div>
        ) : null}

        <footer className="onboarding-actions">
          <button disabled={step === 0} onClick={() => setStep((value) => Math.max(0, value - 1))} type="button">Back</button>
          <button className="primary-action" onClick={() => {
            if (step === 3) onClose()
            else setStep((value) => Math.min(3, value + 1))
          }} type="button">{step === 3 ? 'Save preferences' : 'Continue'}</button>
        </footer>
      </section>
    </div>
  )
}
