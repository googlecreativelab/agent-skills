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

import type { TrioTrack } from './audio/transport'

// An original eight-bar swing chorus in F. Melody fragments sit above
// rootless piano voicings, leaving the low register for the walking bass.
const bars = [
  { bass: [41,45,48,46], chord: [63,67,69,74], melody: [[2,72],[2.67,74],[3,77]] },
  { bass: [46,50,53,59], chord: [62,65,68,72], melody: [[0,75],[1.67,72]] },
  { bass: [48,50,51,54], chord: [63,67,70,74], melody: [[2,67],[2.67,70]] },
  { bass: [41,45,48,49], chord: [63,67,69,74], melody: [[1,69],[1.67,72],[2,74]] },
  { bass: [50,53,57,56], chord: [60,64,65,69], melody: [[2,77],[2.67,76],[3,72]] },
  { bass: [43,46,48,47], chord: [62,65,69,70], melody: [[0,74],[2.67,70]],
    turnaround: [64,70,74,81] },
  { bass: [48,46,45,42], chord: [64,70,74,79], melody: [[1,76],[1.67,74],[2,72]] },
  { bass: [41,48,45,41], chord: [62,65,67,69], melody: [[0,74],[0.67,72],[2,77]] },
]

type Note = { id: string; pitch: number; velocity: number; startBeat: number; durationBeats: number; channel: number }
const notes: Note[] = []

function add(channel: number, pitch: number, startBeat: number, durationBeats: number, velocity: number) {
  notes.push({ id: `after-hours-${notes.length}`, channel, pitch, startBeat, durationBeats, velocity })
}

for (const [index, bar] of bars.entries()) {
  const start = index*4
  bar.bass.forEach((pitch, beat) => add(1,pitch,start+beat+.012,.79,[80,68,74,65][beat]))
  const stabs = index === 7 ? [0,2.67] : index%2 ? [.67,2.67] : [0,1.67,3.67]
  for (const beat of stabs) {
    const chord = beat >= 2 && bar.turnaround ? bar.turnaround : bar.chord
    const duration = beat === 3.67 ? .23 : .48
    chord.forEach((pitch, voice) => {
      const onset = beat+.007*voice
      if (bar.melody.some(([time, note]) => note === pitch && time < onset+duration && time+.26 > onset)) return
      add(0,pitch,start+onset,duration,55+voice*2)
    })
  }
  for (const [beat,pitch] of bar.melody) add(0,pitch,start+beat,.26,index === 7 && beat === 2 ? 85 : 76)

  const ride = index === 7 ? [0,1,1.67,2] : [0,1,1.67,2,3,3.67]
  ride.forEach((beat,i) => add(9,51,start+beat,.12,[57,65,40,54,66,43][i]))
  for (const beat of [1,3]) add(9,44,start+beat+.016,.12,64)
  if (index%2 === 0) add(9,36,start,.12,43)
  add(9,38,start+(index%2 ? 2.67 : 3.33),.12,index%2 ? 45 : 40)
}
add(9,36,30.67,.12,54)

export const afterHours = {
  id: 'after-hours',
  name: 'After Hours',
  bpm: 132,
  timeSignature: [4,4] as [number, number],
  key: 'F major',
  beats: bars.length*4,
  notes: notes.sort((a,b) => a.startBeat-b.startBeat),
}


type Event = [beat: number, pitch: number, duration: number, velocity: number]
type Bar = {
  bass: [root: number, secondNote: number]
  chord: number[]
  turnaround?: number[]
  melody: Event[]
}

const windowLight: Bar[] = [
  { bass: [43,50], chord: [59,62,66,69], melody: [[.5,71,1,73],[2,74,.75,69],[3,79,.8,76]] },
  { bass: [40,47], chord: [59,62,66,67], melody: [[0,78,1.4,71],[2,74,.75,65],[3,71,.8,65]] },
  { bass: [45,52], chord: [60,64,67,71], melody: [[.5,72,.9,72],[2,76,.8,74],[3,79,.8,74]] },
  { bass: [38,45], chord: [60,64,66,69], melody: [[0,76,1.6,70],[2,74,.9,68],[3,69,.7,64]] },
  { bass: [47,54], chord: [57,62,66,73], melody: [[0,78,1,75],[1.5,76,.5,66],[2.5,74,1,70]] },
  { bass: [40,47], chord: [59,62,66,67], melody: [[.5,71,.8,68],[1.5,74,.65,72],[2.5,78,1.2,76]] },
  { bass: [45,38], chord: [60,64,67,71], turnaround: [60,66,69,74], melody: [[.5,76,.9,73],[2,74,.7,67],[3,72,.75,65]] },
  { bass: [43,50], chord: [59,62,66,69], melody: [[0,71,.7,68],[1,67,2.7,72]] },
]

const sideStreet: Bar[] = [
  { bass: [38,45], chord: [60,64,65,69], melody: [[.5,77,.5,78],[1.5,76,.9,73],[3,74,.5,68],[3.5,72,.4,66]] },
  { bass: [43,50], chord: [59,64,65,69], melody: [[.5,71,.65,70],[1.5,74,1,77],[3,76,.8,74]] },
  { bass: [43,50], chord: [58,62,65,69], melody: [[0,77,.85,77],[1.5,81,.5,79],[2.5,79,1,73]] },
  { bass: [45,40], chord: [61,65,67,70], melody: [[.5,77,.55,72],[1.5,73,.6,74],[2.5,70,1,70]] },
  { bass: [38,45], chord: [60,64,65,69], melody: [[0,69,.8,71],[1,72,.55,76],[2,77,.55,78],[3,76,.7,74]] },
  { bass: [46,41], chord: [57,60,62,65], melody: [[.5,74,1,75],[2,72,.8,71],[3,69,.8,67]] },
  { bass: [40,45], chord: [58,62,67,69], turnaround: [61,65,67,70], melody: [[.5,67,.65,69],[1.5,70,.65,74],[2.5,73,1,78]] },
  { bass: [38,45], chord: [60,64,65,69], melody: [[0,76,.65,76],[1,74,2.6,80]] },
]

function arrange(id: string, name: string, bpm: number, key: string, bars: Bar[], feel: 'ballad' | 'bossa'): TrioTrack {
  const notes: TrioTrack['notes'] = []
  for (const [index, bar] of bars.entries()) {
    const add = (channel: number, [beat, pitch, duration, velocity]: Event) => {
      notes.push({ id: `${id}-${notes.length}`, channel, pitch, startBeat: index*4+beat, durationBeats: duration, velocity })
    }
    const ending = index === bars.length-1
    const [root, secondNote] = bar.bass
    const bass: Event[] = ending ? [[0,root,3.25,70]] : feel === 'ballad'
      ? [[0,root,1.75,67],[2,secondNote,1.55,58]]
      : [[0,root,1.15,74],[1.5,root,.4,56],[2,secondNote,1.15,67],[3.5,secondNote,.4,54]]
    const comp = ending ? [0] : feel === 'ballad' ? [0,2.5] : [.5,1.5,2.5,3.5]
    for (const event of bass) add(1,event)
    for (const beat of comp) {
      const duration = ending ? 3.2 : feel === 'ballad' ? 1.15 : .28
      const voicing = beat >= 2 && bar.turnaround ? bar.turnaround : bar.chord
      voicing.forEach((pitch, voice) => {
        const onset = beat + voice*.015
        if (bar.melody.some(([at, note, length]) => note === pitch && at < onset+duration && at+length > onset)) return
        add(0,[onset,pitch,duration,feel === 'ballad' ? 51+voice : 58+voice])
      })
    }
    for (const event of bar.melody) add(0,event)

    const percussion: Event[] = feel === 'ballad'
      ? [[0,51,.12,38],[1,44,.12,45],[2,51,.12,42],[3,38,.12,37]]
      : [[0,36,.12,59],[0,42,.12,44],[.5,42,.12,37],[1,42,.12,45],[1.5,38,.12,47],
         [2,36,.12,54],[2,42,.12,44],[2.5,42,.12,38],[3,38,.12,45],[3.5,42,.12,41]]
    for (const event of ending ? percussion.slice(0,1) : percussion) add(9,event)
  }
  return { id, name, bpm, key, timeSignature: [4,4], beats: bars.length*4, notes: notes.sort((a,b) => a.startBeat-b.startBeat) }
}

export const jukeboxTracks: TrioTrack[] = [
  afterHours,
  arrange('window-light', 'Window Light', 74, 'G major', windowLight, 'ballad'),
  arrange('side-street', 'Side Street Bossa', 112, 'D minor', sideStreet, 'bossa'),
]
