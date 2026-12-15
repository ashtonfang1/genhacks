/** The film plan: scene order, voiceover file, voice lead-in (seconds) and scene length (seconds). */
export const FADE = 0.6;

export const SCENES = [
  { name: 'hook', vo: '01', lead: 1.4, dur: 14.3, kind: 'stage', scene: 'hook' },
  { name: 'problem', vo: '02', lead: 0.9, dur: 24.3, kind: 'stage', scene: 'problem' },
  { name: 'idea', vo: '03', lead: 1.1, dur: 15.5, kind: 'stage', scene: 'idea' },
  { name: 'plan', vo: '04', lead: 1.0, dur: 29.2, kind: 'app', hash: '/plan' },
  { name: 'conditions', vo: '05', lead: 1.0, dur: 21.5, kind: 'app', hash: '/plan' },
  { name: 'job', vo: '06', lead: 1.0, dur: 21.6, kind: 'app', hash: '/plan' },
  { name: 'ask', vo: '07', lead: 1.0, dur: 18.9, kind: 'app', hash: '/plan' },
  { name: 'guide', vo: '08a', lead: 1.0, dur: 8.8, kind: 'app', hash: '/plan' },
  { name: 'print', vo: '08b', lead: 1.0, dur: 11.2, kind: 'stage', scene: 'print' },
  { name: 'close', vo: '09', lead: 1.5, dur: 9.9, kind: 'stage', scene: 'close' },
];
