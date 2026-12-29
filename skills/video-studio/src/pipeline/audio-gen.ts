/**
 * Procedural Studio Audio Generator (Zero External Assets, 100% Royalty-Free)
 * Generates crisp UI SFX (whoosh, click, chime, pop, riser) and a warm modern
 * ambient synth pad BGM as 44.1kHz 16-bit stereo WAV -> encoded to MP3 via ffmpeg.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { SfxKind } from '../schema/storyboard.js';

const SAMPLE_RATE = 44100;

function writeWavStereo(filePath: string, left: Float32Array, right: Float32Array): void {
  const numSamples = left.length;
  const buffer = Buffer.alloc(44 + numSamples * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 4, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(2, 22); // Stereo
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 4, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filePath, buffer);
}

function wavToMp3(wavPath: string, mp3Path: string, extraAudioFilter?: string): void {
  const args = ['-y', '-loglevel', 'error', '-i', wavPath];
  if (extraAudioFilter) {
    args.push('-af', extraAudioFilter);
  }
  args.push('-ar', '48000', '-codec:a', 'libmp3lame', '-b:a', '192k', mp3Path);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  fs.unlinkSync(wavPath);
}

function genWhoosh(): [Float32Array, Float32Array] {
  const dur = 0.42;
  const n = Math.floor(SAMPLE_RATE * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  // Deterministic PRNG for noise
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = t / dur;
    const env = Math.sin(Math.PI * Math.pow(u, 0.85)) * 0.45;
    // Sweep low-pass alpha up then down
    const cutoff = 250 + 2600 * Math.sin(Math.PI * u);
    const alpha = Math.min(0.85, (2 * Math.PI * cutoff) / SAMPLE_RATE);
    lpL += alpha * (rand() - lpL);
    lpR += alpha * (rand() - lpR);
    const sub = Math.sin(2 * Math.PI * (90 + 180 * u) * t) * env * 0.25;
    // Slight stereo sweep left -> right
    left[i] = (lpL * env + sub) * (1.0 - 0.25 * u);
    right[i] = (lpR * env + sub) * (0.75 + 0.25 * u);
  }
  return [left, right];
}

function genClick(): [Float32Array, Float32Array] {
  const dur = 0.08;
  const n = Math.floor(SAMPLE_RATE * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 85);
    const body = Math.sin(2 * Math.PI * (1400 * Math.exp(-t * 25) + 420) * t);
    const transient = Math.sin(2 * Math.PI * 3600 * t) * Math.exp(-t * 240);
    const s = (body * 0.45 + transient * 0.3) * env;
    left[i] = s;
    right[i] = s;
  }
  return [left, right];
}

function genPop(): [Float32Array, Float32Array] {
  const dur = 0.14;
  const n = Math.floor(SAMPLE_RATE * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.min(1, t / 0.01) * (Math.PI / 2)) * Math.exp(-t * 36);
    const freq = 320 + 520 * Math.exp(-t * 32);
    const s = Math.sin(2 * Math.PI * freq * t) * env * 0.5;
    left[i] = s;
    right[i] = s;
  }
  return [left, right];
}

function genChime(): [Float32Array, Float32Array] {
  const dur = 0.85;
  const n = Math.floor(SAMPLE_RATE * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  // Crisp major-9th two-note glass chime (C6 -> G6)
  const notes = [
    { freq: 1046.5, start: 0.0, amp: 0.28 },
    { freq: 1318.5, start: 0.06, amp: 0.24 },
    { freq: 1567.98, start: 0.11, amp: 0.26 },
  ];
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let sL = 0;
    let sR = 0;
    for (const note of notes) {
      const dt = t - note.start;
      if (dt < 0) continue;
      const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 4.8);
      const tone =
        Math.sin(2 * Math.PI * note.freq * dt) +
        0.22 * Math.sin(2 * Math.PI * note.freq * 2 * dt) * Math.exp(-dt * 8);
      sL += tone * env * note.amp;
      sR += tone * env * note.amp * (note.freq > 1200 ? 1.05 : 0.95);
    }
    left[i] = sL;
    right[i] = sR;
  }
  return [left, right];
}

function genRiser(): [Float32Array, Float32Array] {
  const dur = 0.7;
  const n = Math.floor(SAMPLE_RATE * dur);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const freq = 180 + 700 * u * u;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.pow(u, 1.5) * Math.sin(Math.PI * Math.min(1, (1 - u) * 8)) * 0.28;
    const s = Math.sin(phase) * env;
    left[i] = s;
    right[i] = s;
  }
  return [left, right];
}

/**
 * Generates a warm, modern tech-launch ambient BGM (subtle rhythmic pulse + lush chord progression)
 * Progression: Cmaj9 -> Am9 -> Fmaj9 -> G6sus4 at 104 BPM
 */
function genAmbientBgm(durationSec = 64): [Float32Array, Float32Array] {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const left = new Float32Array(n);
  const right = new Float32Array(n);

  const bpm = 104;
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;

  // 4-bar chord loop in Hz
  const chords = [
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
    [110.0, 164.81, 220.0, 246.94, 261.63],  // Am9
    [87.31, 174.61, 220.0, 261.63, 329.63],  // Fmaj9
    [98.0, 196.0, 246.94, 293.66, 392.0],    // G6
  ];
  const arpNotes = [
    [523.25, 659.25, 783.99, 987.77],
    [440.0, 523.25, 659.25, 783.99],
    [349.23, 440.0, 523.25, 659.25],
    [392.0, 493.88, 587.33, 783.99],
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const barPos = (t % barSec) / barSec;
    const beatPos = (t % beatSec) / beatSec;

    const chord = chords[barIdx];
    const arp = arpNotes[barIdx];

    // Smooth crossfade envelope at bar boundaries
    const barEnv =
      Math.min(1, barPos / 0.08) * Math.min(1, (1 - barPos) / 0.08);

    // Warm detuned pad
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < chord.length; k++) {
      const f = chord[k];
      const w = k === 0 ? 0.22 : 0.11;
      padL += Math.sin(2 * Math.PI * f * 0.999 * t + k) * w;
      padR += Math.sin(2 * Math.PI * f * 1.001 * t + k * 1.3) * w;
    }
    // Gentle sidechain pulse on quarter notes
    const sidechain = 0.72 + 0.28 * Math.min(1, beatPos / 0.35);
    padL *= barEnv * sidechain;
    padR *= barEnv * sidechain;

    // Subtle soft pluck arpeggio (eighth notes)
    const stepDur = beatSec / 2;
    const stepIdx = Math.floor(t / stepDur);
    const stepT = t - stepIdx * stepDur;
    const arpFreq = arp[stepIdx % arp.length];
    const pluckEnv = Math.min(1, stepT / 0.006) * Math.exp(-stepT * 10.5);
    const pluck =
      (Math.sin(2 * Math.PI * arpFreq * stepT) +
        0.25 * Math.sin(2 * Math.PI * arpFreq * 2 * stepT)) *
      pluckEnv *
      0.085;

    // Subtle warm kick on beats 1 and 3
    const twoBeatT = t % (beatSec * 2);
    const kickEnv = Math.exp(-twoBeatT * 18);
    const kickFreq = 46 + 90 * Math.exp(-twoBeatT * 38);
    const kick = Math.sin(2 * Math.PI * kickFreq * twoBeatT) * kickEnv * 0.16;

    // Fade in first 1.5s, fade out last 2.5s
    const masterEnv =
      Math.min(1, t / 1.5) * Math.min(1, (durationSec - t) / 2.5);

    const panPluck = stepIdx % 2 === 0 ? 0.65 : 0.35;
    left[i] = (padL + kick + pluck * panPluck) * masterEnv * 0.65;
    right[i] = (padR + kick + pluck * (1 - panPluck)) * masterEnv * 0.65;
  }
  return [left, right];
}

export function ensureStudioAudioAssets(outDir: string, bgmDurationSec = 65): {
  bgmPath: string;
  sfxPaths: Record<SfxKind, string>;
} {
  fs.mkdirSync(outDir, { recursive: true });

  const sfxGenerators: Record<SfxKind, () => [Float32Array, Float32Array]> = {
    whoosh: genWhoosh,
    click: genClick,
    chime: genChime,
    pop: genPop,
    riser: genRiser,
  };

  const sfxPaths = {} as Record<SfxKind, string>;
  for (const [kind, gen] of Object.entries(sfxGenerators) as [SfxKind, () => [Float32Array, Float32Array]][]) {
    const mp3Path = path.join(outDir, `sfx-${kind}.mp3`);
    if (!fs.existsSync(mp3Path)) {
      const wavPath = path.join(outDir, `sfx-${kind}.wav`);
      const [l, r] = gen();
      writeWavStereo(wavPath, l, r);
      wavToMp3(wavPath, mp3Path);
    }
    sfxPaths[kind] = mp3Path;
  }

  const bgmPath = path.join(outDir, 'bgm-ambient.mp3');
  if (!fs.existsSync(bgmPath)) {
    const wavPath = path.join(outDir, 'bgm-ambient.wav');
    const [l, r] = genAmbientBgm(bgmDurationSec);
    writeWavStereo(wavPath, l, r);
    // Keep BGM light and airy (cut sub-130Hz boominess so voiceover stays crystal clear)
    wavToMp3(wavPath, bgmPath, 'highpass=f=135,equalizer=f=220:t=q:w=1.1:g=-3.0,treble=g=2.5:f=5500');
  }

  return { bgmPath, sfxPaths };
}
