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

import { PianoKeySurface } from '@gemjam/ui/music'
import { pitchName, singerOrder, singers, type Ensemble, type Voicing } from '../../lib/choir/singers'

import { keys } from '../../lib/keyboard-pitch'

export function ChoirKeys({ ensemble, held, sounding, highlights, disabled, start, end }: {
  ensemble: Ensemble
  held: number[]
  sounding: Voicing
  highlights?: number[]
  disabled: boolean
  start: (id: string, pitch: number) => void
  end: (id: string) => void
}) {
  return (
    <div className="keyboard-area">
      <div className="singer-ranges" aria-label="Comfortable singing ranges"
        style={{ gridTemplateRows: `repeat(${singerOrder.length}, 3px)` }}>
        {singerOrder.map((singer, index) => {
          if (!ensemble[singer]) return null
          const { label, color, range: [low, high] } = singers[singer]
          const first = keys.find(key => key.pitch >= low)
          const last = keys.findLast(key => key.pitch <= high)
          if (!first || !last || first.pitch > last.pitch) return null
          const width = last.position + last.width - first.position
          const description = `${label} range: ${pitchName(low)}–${pitchName(high)}`
          return <div className="singer-range" key={singer} role="img" aria-label={description} title={description}
            style={{ gridRow: index + 1 }}>
            <span style={{ left: `${first.position}%`, width: `${width}%`, backgroundColor: color }} />
          </div>
        })}
      </div>
      <PianoKeySurface className="choir-keys" label="Piano keyboard" disabled={disabled} start={start} end={end}
        keys={keys.map(({ pitch, label, black, position, width }) => {
          const voices = singerOrder.filter(singer => sounding[singer] === pitch)
          const colors = voices.map(singer => singers[singer].color)
          const fill = colors.length > 1
            ? `linear-gradient(to right, ${colors.map((color, i) =>
              `${color} ${i / colors.length * 100}% ${(i + 1) / colors.length * 100}%`).join(', ')})`
            : colors[0]
          return {
            value: pitch, black, position, width, fill,
            label: `Play ${label}`, contents: label,
            active: held.includes(pitch), highlight: highlights?.includes(pitch), sounding: voices.length > 0,
            title: voices.length ? `${pitchName(pitch)} · ${voices.map(singer => singers[singer].label).join(', ')}`
              : highlights?.includes(pitch) ? pitchName(pitch) : undefined,
          }
        })} />
    </div>
  )
}
