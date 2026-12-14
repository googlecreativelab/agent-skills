# Arranging for sampled ensembles

Pass the model two pitch constraints per part: the **allowed range** the
application can play and the **preferred pitches** backed by nearby recordings.
For a section with several sampled performers, calculate distance to the
nearest measured root for each performer. Use the worst of those distances
when deciding which pitches are preferred. Recompute when the performers
change. A small pitch shift is a useful preference for exposed or sustained
notes; choose a threshold by listening to the actual instrument.

Ask the model to preserve the melody, inspect the pitches sounding together
at each change, and keep inner parts out of a descending melody's way. Use
deliberate crossings, unisons, or close dissonances when the arrangement calls
for them. For legato, join adjacent notes, write a single long note across
chord changes when its pitch stays the same, and use gaps and repeated attacks
where phrasing calls for them. Provide size and part layout separately: adding
more people to the same section doesn't add new lines or extend its range.

Validate time, pitch, and per-part polyphony in code. If a transition sounds
wrong, inspect the simultaneous pitches, nearest sample roots, and sample
changes at that beat. Revoice if the parts collide; improve recording coverage
if the sound changes mainly with playback rate or a register switch. Change
one variable per comparison and match loudness before judging the result.
For an exposed note near the midpoint between two sample roots, try holding
the current take through the note if the shift is still small. The nearest
recording can change abruptly even when the written line moves by a step.
