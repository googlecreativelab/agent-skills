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

import { PlayButton, AppFrame, Workspace } from '@gemjam/ui'
import { HarmonyKeyboard } from './keyboard'
import { Onboarding } from './onboarding'
import { pitchLabel } from '@/lib/lesson'
import { useHarmonyCoach } from '@/hooks/use-harmony-coach'

const STARTERS = [
  'Teach me two warm chords for an R&B song',
  'Show me a simple ii–V–I progression',
  'Help me understand chord inversions',
  'Show me some modern R&B chord voicings',
]

function timingHitLabel(status: 'on-time' | 'early' | 'late' | 'missed', deltaBeats?: number) {
  if (status === 'missed') return 'Missed'
  if (status === 'on-time') return 'On time'
  return `${Math.abs(deltaBeats ?? 0).toFixed(2)} beat${Math.abs(deltaBeats ?? 0) === 1 ? '' : 's'} ${status}`
}

export function HarmonyCoach() {
  const {
    engine, profile, profileSource, showOnboarding, setShowOnboarding,
    draft, setDraft, lesson, stepIndex, loading, error,
    activePitches, attemptedPitches, countingIn, recording,
    metronomeEnabled, setMetronomeEnabled, attemptNotes,
    comparison, assessment, assessing, updateProfile, currentStep,
    detectedPitches, profileSummary, resetAttempt, generate,
    onNoteOn, onNoteOff, startAttempt, finishAttempt, selectStep, playTarget,
    attemptBeat, pulseIndex, countInRemaining, targetLengthBeats, startNewLesson,
  } = useHarmonyCoach()

  return (
    <AppFrame busy={false} className="harmony-frame" sidebarOpen={false}>
      <Workspace className="harmony-workspace" labelledBy="app-title">
        <header className="harmony-header">
          <div className="harmony-brand"><div><h1 id="app-title">Harmony Coach</h1><span>Learn harmony by playing it</span></div></div>
          {lesson ? <button className="profile-button" onClick={() => setShowOnboarding(true)} type="button">Preferences</button> : null}
        </header>

        {!lesson ? (
          <main className="lesson-entry">
            <div className="entry-copy">
              <span className="eyebrow">Personalized harmony lessons</span>
              <h2>What would you like to learn?</h2>
              <p>Describe a sound, an artist you like, or a harmony idea. No theory words required.</p>
            </div>
            <form className="lesson-prompt" data-busy={loading} onSubmit={(event) => { event.preventDefault(); if (draft.trim()) void generate(draft.trim()) }}>
              <textarea
                aria-label="Lesson request"
                onChange={(event) => setDraft(event.target.value)}
                placeholder="I want two warm chords with a spacious R&B feel…"
                value={draft}
              />
              <div className="prompt-actions">
                <button className="lucky-button" disabled={loading} onClick={() => { void generate('Surprise me with a useful, beginner-friendly harmony idea based on my profile.') }} type="button">
                  I’m feeling lucky
                </button>
                <button className="primary-action" disabled={!draft.trim() || loading} type="submit">Make my lesson</button>
              </div>
            </form>
            <div className="profile-context" data-source={profileSource}>
              <div><strong>Your preferences</strong><span>{profileSummary}</span></div>
              <span>{profile.context.trim() ? `Artist / sound: ${profile.context.trim()}` : 'No artist or sound reference added'}</span>
              <button onClick={() => setShowOnboarding(true)} type="button">Edit</button>
            </div>
            <div className="starter-grid" aria-label="Starter lesson prompts">
              {STARTERS.map((starter) => <button disabled={loading} key={starter} onClick={() => { void generate(starter) }} type="button">{starter}</button>)}
            </div>
            {error ? <p className="entry-error" role="alert">{error}</p> : null}
          </main>
        ) : currentStep ? (
          <main className="lesson-shell">
            <section className="lesson-stage">
              <div className="lesson-stage-heading">
                <div><span className="step-kicker">{currentStep.kind} · Step {stepIndex + 1} of {lesson.steps.length}</span><h2>{currentStep.title}</h2><p>{currentStep.instruction}</p></div>
                <PlayButton isPlaying={engine.activeClipId === currentStep.clip.id && engine.status === 'playing'} onClick={playTarget} />
              </div>
              <div className="concept-card">
                <div><span>Chord to play</span><strong>{currentStep.chordLabel}</strong></div>
                <p>{currentStep.concept}</p>
              </div>
              <div className="hand-voicings">
                <div data-hand="left"><span>Left hand</span><p>{currentStep.leftHandPitches.map(pitchLabel).join(' · ') || 'Listen first'}</p></div>
                <div data-hand="right"><span>Right hand</span><p>{currentStep.rightHandPitches.map(pitchLabel).join(' · ') || 'Listen first'}</p></div>
              </div>
              <HarmonyKeyboard
                activeUserPitches={activePitches}
                attemptedPitches={attemptedPitches}
                extraPitches={comparison?.extraPitches ?? []}
                leftTargets={currentStep.leftHandPitches}
                missingPitches={comparison?.missingPitches ?? []}
                onNoteOff={onNoteOff}
                onNoteOn={onNoteOn}
                playbackPitches={engine.playbackPitches}
                rightTargets={currentStep.rightHandPitches}
              />
              {currentStep.assessmentMode !== 'none' ? (
                <section className="timing-guide" aria-label="Metronome and timing guide">
                  <button
                    aria-pressed={metronomeEnabled}
                    disabled={countingIn || recording}
                    onClick={() => setMetronomeEnabled((enabled) => !enabled)}
                    type="button"
                  >
                    <span className="metronome-icon" aria-hidden="true">♩</span>
                    Metronome {metronomeEnabled ? 'on' : 'off'} · {lesson.bpm} BPM
                  </button>
                  <div className="beat-guide" aria-label={countingIn ? `Count in ${countInRemaining}` : recording ? `Recording beat ${attemptBeat.toFixed(1)}` : 'Four beat guide'}>
                    {[0, 1, 2, 3].map((beat) => <span data-active={(countingIn || recording) && beat === pulseIndex} key={beat}>{beat + 1}</span>)}
                  </div>
                  <strong>{countingIn ? `Count in · ${countInRemaining}` : recording && metronomeEnabled ? `Beat ${attemptBeat.toFixed(1)} / ${targetLengthBeats}` : currentStep.assessmentMode === 'timed' ? 'Timing is judged against the target pulses.' : 'Optional pulse for rehearsal.'}</strong>
                </section>
              ) : null}
              <div className="practice-bar">
                <div><strong>{countingIn ? 'Get ready…' : recording ? 'Listening to your attempt…' : currentStep.assessmentMode === 'none' ? 'Hear the idea, then continue.' : 'Rehearse freely, then record one attempt.'}</strong><span>{countingIn ? 'Recording starts after four clicks.' : attemptNotes.length ? `${attemptNotes.length} notes captured` : 'Use the keys above, QWERTY, or connect MIDI.'}</span></div>
                {currentStep.assessmentMode === 'none' ? (
                  <button className="primary-action" onClick={() => selectStep(Math.min(lesson.steps.length - 1, stepIndex + 1))} type="button">Continue</button>
                ) : countingIn ? (
                  <button className="stop-attempt" onClick={() => { engine.stop(); resetAttempt() }} type="button">Cancel</button>
                ) : recording ? (
                  <button className="stop-attempt" onClick={() => { void finishAttempt() }} type="button">Finish attempt</button>
                ) : (
                  <button className="primary-action" onClick={() => { void startAttempt() }} type="button">Start attempt</button>
                )}
              </div>
              {comparison ? (
                <div className="attempt-review" aria-label="Detected attempt notes">
                  <div className="detected-notes"><strong>Notes detected</strong><span>{detectedPitches.map(pitchLabel).join(' · ') || 'None'}</span></div>
                  <div className="local-feedback" aria-label="Immediate note comparison">
                    <span data-state="match">Matched: {comparison.exactMatches.map(pitchLabel).join(' · ') || 'None'}</span>
                    {comparison.missingPitches.length ? <span data-state="missing">Missing: {comparison.missingPitches.map(pitchLabel).join(' · ')}</span> : null}
                    {comparison.extraPitches.length ? <span data-state="extra">Extra: {comparison.extraPitches.map(pitchLabel).join(' · ')}</span> : null}
                  </div>
                </div>
              ) : null}
              {comparison?.timing ? (
                <section className="timing-review" aria-label="Timing result">
                  <div className="timing-review-heading">
                    <div><span>Timing</span><strong>{comparison.timing.onTime} of {comparison.timing.hits.length} pulses on time</strong></div>
                    <small>±{comparison.timing.toleranceBeats} beat window</small>
                  </div>
                  <div className="timing-hits">
                    {comparison.timing.hits.map((hit, index) => (
                      <div data-status={hit.status} key={`${hit.targetBeat}-${index}`}>
                        <span>Beat {hit.targetBeat + 1}</span>
                        <strong>{timingHitLabel(hit.status, hit.deltaBeats)}</strong>
                      </div>
                    ))}
                  </div>
                  {comparison.timing.meanAbsoluteOffsetBeats !== undefined ? <p>Average offset: {comparison.timing.meanAbsoluteOffsetBeats.toFixed(2)} beats.</p> : null}
                </section>
              ) : null}
              {error ? <p className="entry-error" role="alert">{error}</p> : null}
              {assessment ? (
                <section className="coach-feedback" data-passed={assessment.passed}>
                  <span>{assessing ? 'Gemini is listening…' : assessment.passed ? 'Ready to continue' : 'Try it once more'}</span>
                  <h3>{assessment.headline}</h3><p>{assessment.feedback}</p><small>{assessment.strength} {assessment.nextStep}</small>
                  <div className="feedback-actions"><button onClick={resetAttempt} type="button">Try again</button>{assessment.passed && stepIndex < lesson.steps.length - 1 ? <button className="primary-action" onClick={() => selectStep(stepIndex + 1)} type="button">Next step</button> : null}</div>
                </section>
              ) : null}
            </section>

            <aside className="lesson-rail">
              <div className="lesson-summary"><span>{lesson.key} · {lesson.bpm} BPM</span><h2>{lesson.title}</h2><p>{lesson.summary}</p></div>
              <nav aria-label="Lesson steps">
                {lesson.steps.map((step, index) => (
                  <button data-active={index === stepIndex} data-complete={index < stepIndex} key={step.id} onClick={() => selectStep(index)} type="button">
                    <span>{index < stepIndex ? '✓' : index + 1}</span><div><strong>{step.title}</strong><small>{step.kind}</small></div>
                  </button>
                ))}
              </nav>
              <button className="new-lesson" onClick={startNewLesson} type="button">Start a new lesson</button>
            </aside>
          </main>
        ) : null}
      </Workspace>
      {showOnboarding ? <Onboarding onChange={updateProfile} onClose={() => setShowOnboarding(false)} profile={profile} /> : null}
    </AppFrame>
  )
}
