// Loudness of a clip over time, so a 3D mouth can follow the real voice.
// This decodes a separate copy. Playback itself is never rerouted.
const rate = 50;
export type SpokenClip = { clip: HTMLAudioElement; shape?: Float32Array };

export function loudness(samples: Float32Array, sampleRate: number) {
  const size = Math.max(1, Math.round(sampleRate / rate));
  const shape = new Float32Array(Math.ceil(samples.length / size));
  for (let i = 0; i < shape.length; i++) {
    const end = Math.min(samples.length, (i + 1) * size);
    let sum = 0;
    for (let j = i * size; j < end; j++) sum += samples[j] ** 2;
    shape[i] = Math.sqrt(sum / (end - i * size));
  }
  // Scale to a loud moment instead of the peak, so one click cannot flatten it.
  const loud = [...shape].sort((a, b) => a - b)[
    Math.floor(shape.length * 0.92)
  ];
  if (!(loud > 0.0005)) return shape.fill(0);
  return shape.map((value) => Math.min(1, value / loud));
}

export async function voiceShape(url: string) {
  const data = await (await fetch(url)).arrayBuffer();
  const audio = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(
    data,
  );
  return loudness(audio.getChannelData(0), audio.sampleRate);
}

export function mouthLevel(spoken: SpokenClip | undefined) {
  if (!spoken || spoken.clip.paused || spoken.clip.ended) return 0;
  const now = spoken.clip.currentTime;
  if (spoken.shape) return spoken.shape[Math.floor(now * rate)] ?? 0;
  // Until the copy is decoded, use a steady syllable-like rhythm.
  return Math.abs(Math.sin(now * 13) * Math.sin(now * 4.1));
}
