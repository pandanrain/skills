/**
 * Pluggable TTS Pipeline with Subtitle Alignment, Natural Mastering & Voice Auditioning
 *
 * Supported providers:
 *   - 'edge-tts'   (default, zero API key via `uvx edge-tts`, native SRT timestamps)
 *   - 'openai'     (OpenAI / MiniMax / Fish Audio / any OpenAI-compatible `/audio/speech` endpoint via OPENAI_API_KEY)
 *   - 'elevenlabs' (ElevenLabs REST API via ELEVENLABS_API_KEY)
 *   - 'none'       (silent / music-only video)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { CaptionCue, Storyboard } from '../schema/storyboard.js';

export interface TtsSceneResult {
  audioPath: string;
  durationSec: number;
  captions: CaptionCue[];
}

const MASTERING_FILTERS: Record<'natural' | 'raw' | 'broadcast', string | null> = {
  raw: null,
  natural:
    'highpass=f=85,equalizer=f=210:t=q:w=1.2:g=-2.0,equalizer=f=3000:t=q:w=1.0:g=1.8,treble=g=1.2:f=6000,loudnorm=I=-15:TP=-1.5:LRA=9',
  broadcast:
    'highpass=f=100,equalizer=f=230:t=q:w=1.2:g=-3.2,equalizer=f=3200:t=q:w=1.1:g=3.2,treble=g=2.4:f=6500,acompressor=threshold=-16dB:ratio=2.2:attack=10:release=110:makeup=1.5,loudnorm=I=-15:TP=-1.5:LRA=8',
};

function parseSrtOrVttTimestamp(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return Number(clean) || 0;
}

function parseSubtitleFile(subPath: string): CaptionCue[] {
  if (!fs.existsSync(subPath)) return [];
  const raw = fs.readFileSync(subPath, 'utf-8');
  const blocks = raw.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const cues: CaptionCue[] = [];
  for (const block of blocks) {
    const lines = block.trim().split('\n').filter(Boolean);
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;
    const [startStr, endStr] = lines[arrowIdx].split('-->');
    const text = lines
      .slice(arrowIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (!text) continue;
    cues.push({
      startSec: parseSrtOrVttTimestamp(startStr),
      endSec: parseSrtOrVttTimestamp(endStr),
      text,
    });
  }
  return cues;
}

function refineCaptions(rawCues: CaptionCue[], fallbackText: string, totalDurationSec: number): CaptionCue[] {
  const source: CaptionCue[] =
    rawCues.length > 0
      ? rawCues
      : [{ startSec: 0, endSec: totalDurationSec, text: fallbackText.trim() }];

  const result: CaptionCue[] = [];
  for (const cue of source) {
    const segments = cue.text
      .split(/(?<=[，。！？；、,.!?;])\s*/)
      .map((s) => s.replace(/[，。！？；、,.!?;]+$/g, '').trim())
      .filter(Boolean);

    if (segments.length <= 1) {
      const cleaned = cue.text.replace(/[，。！？；、,.!?;]+$/g, '').trim();
      if (cleaned) result.push({ ...cue, text: cleaned });
      continue;
    }

    const totalWeight = segments.reduce((acc, s) => acc + Math.max(1, s.length), 0);
    const span = Math.max(0.1, cue.endSec - cue.startSec);
    let cursor = cue.startSec;
    for (const seg of segments) {
      const segDur = (Math.max(1, seg.length) / totalWeight) * span;
      result.push({
        startSec: Number(cursor.toFixed(3)),
        endSec: Number((cursor + segDur).toFixed(3)),
        text: seg,
      });
      cursor += segDur;
    }
  }
  return result;
}

export function probeMediaDurationSec(filePath: string): number {
  if (!fs.existsSync(filePath)) return 0;
  const out = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf-8' }
  ).trim();
  const dur = Number.parseFloat(out);
  return Number.isFinite(dur) ? dur : 0;
}

export const probeAudioDurationSec = probeMediaDurationSec;

function applyMastering(rawPath: string, outPath: string, mastering: 'natural' | 'raw' | 'broadcast'): void {
  const filter = MASTERING_FILTERS[mastering];
  const args = ['-y', '-loglevel', 'error', '-i', rawPath];
  if (filter) {
    args.push('-af', filter);
  }
  args.push('-ar', '48000', '-b:a', '192k', outPath);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
  if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath);
}

async function synthesizeExternalTts(opts: {
  provider: 'openai' | 'elevenlabs';
  voice: string;
  model?: string;
  baseUrl?: string;
  text: string;
  outPath: string;
}): Promise<void> {
  if (opts.provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY env var is required for tts.provider="openai"');
    const base = (opts.baseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const res = await fetch(`${base}/audio/speech`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: opts.model || 'gpt-4o-mini-tts',
        voice: opts.voice || 'alloy',
        input: opts.text,
        response_format: 'mp3',
      }),
    });
    if (!res.ok) throw new Error(`OpenAI-compatible TTS failed (${res.status}): ${await res.text()}`);
    fs.writeFileSync(opts.outPath, Buffer.from(await res.arrayBuffer()));
    return;
  }

  if (opts.provider === 'elevenlabs') {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) throw new Error('ELEVENLABS_API_KEY env var is required for tts.provider="elevenlabs"');
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(opts.voice)}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: opts.text,
        model_id: opts.model || 'eleven_multilingual_v2',
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs TTS failed (${res.status}): ${await res.text()}`);
    fs.writeFileSync(opts.outPath, Buffer.from(await res.arrayBuffer()));
  }
}

export async function generateSceneTts(
  storyboard: Storyboard,
  outDir: string,
  opts?: { skipIfExists?: boolean; onlySceneId?: string }
): Promise<Map<string, TtsSceneResult>> {
  fs.mkdirSync(outDir, { recursive: true });
  const results = new Map<string, TtsSceneResult>();

  const provider = storyboard.tts?.provider ?? 'edge-tts';
  if (provider === 'none') {
    return results;
  }

  const voice = storyboard.tts?.voice || 'zh-CN-YunxiNeural';
  const rate = storyboard.tts?.rate || '+20%';
  const pitch = storyboard.tts?.pitch || '+2Hz';
  const mastering = storyboard.tts?.mastering || 'natural';

  for (const scene of storyboard.scenes) {
    if (opts?.onlySceneId && scene.id !== opts.onlySceneId) continue;
    const text = (scene.narration || '').trim();
    if (!text) continue;

    const audioPath = path.join(outDir, `voice-${scene.id}.mp3`);
    const subPath = path.join(outDir, `voice-${scene.id}.srt`);
    const metaPath = path.join(outDir, `voice-${scene.id}.meta.json`);
    const signature = JSON.stringify({
      provider,
      voice,
      rate,
      pitch,
      text,
      mastering,
      model: storyboard.tts?.model || '',
    });

    let cacheHit = false;
    if (opts?.skipIfExists && fs.existsSync(audioPath) && fs.existsSync(metaPath)) {
      try {
        const cached = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
        if (cached.signature === signature) {
          cacheHit = true;
        }
      } catch {}
    }

    if (!cacheHit) {
      console.log(`🎙️  [TTS:${provider}/${voice}] Scene "${scene.id}": ${text.slice(0, 44)}...`);
      const rawAudioPath = path.join(outDir, `voice-${scene.id}.raw.mp3`);
      if (provider === 'edge-tts') {
        execFileSync(
          'uvx',
          [
            'edge-tts',
            '--voice',
            voice,
            `--rate=${rate}`,
            `--pitch=${pitch}`,
            '--text',
            text,
            '--write-media',
            rawAudioPath,
            '--write-subtitles',
            subPath,
          ],
          { stdio: 'inherit' }
        );
      } else {
        await synthesizeExternalTts({
          provider,
          voice,
          model: storyboard.tts?.model,
          baseUrl: storyboard.tts?.baseUrl,
          text,
          outPath: rawAudioPath,
        });
      }
      applyMastering(rawAudioPath, audioPath, mastering);
      fs.writeFileSync(metaPath, JSON.stringify({ signature }, null, 2));
    } else {
      console.log(`🎙️  [TTS:cache] Scene "${scene.id}"`);
    }

    const durationSec = probeMediaDurationSec(audioPath);
    const rawCues = parseSubtitleFile(subPath);
    const captions = refineCaptions(rawCues, text, durationSec);

    results.set(scene.id, {
      audioPath,
      durationSec,
      captions,
    });
  }

  return results;
}

/**
 * Generates quick 4-second voice auditions so creators can pick the best voice before rendering video.
 */
export function runVoiceAudition(opts: {
  sampleText: string;
  outDir: string;
  lang: 'zh' | 'en';
}): string[] {
  fs.mkdirSync(opts.outDir, { recursive: true });
  const presets =
    opts.lang === 'en'
      ? [
          { name: 'andrew-natural', voice: 'en-US-AndrewNeural', rate: '+16%', pitch: '+1Hz', mastering: 'natural' as const },
          { name: 'brian-casual', voice: 'en-US-BrianNeural', rate: '+16%', pitch: '+1Hz', mastering: 'natural' as const },
          { name: 'aria-female', voice: 'en-US-AriaNeural', rate: '+14%', pitch: '+1Hz', mastering: 'natural' as const },
        ]
      : [
          { name: 'yunxi-bright', voice: 'zh-CN-YunxiNeural', rate: '+26%', pitch: '+2Hz', mastering: 'natural' as const },
          { name: 'yunxi-raw', voice: 'zh-CN-YunxiNeural', rate: '+26%', pitch: '+2Hz', mastering: 'raw' as const },
          { name: 'xiaoxiao-female', voice: 'zh-CN-XiaoxiaoNeural', rate: '+22%', pitch: '+2Hz', mastering: 'natural' as const },
        ];

  const outputs: string[] = [];
  for (const p of presets) {
    const rawPath = path.join(opts.outDir, `audition-${p.name}.raw.mp3`);
    const outPath = path.join(opts.outDir, `audition-${p.name}.mp3`);
    console.log(`🎧 [Audition] Generating ${p.name} (${p.voice}, ${p.rate}, ${p.pitch}, EQ=${p.mastering})...`);
    execFileSync(
      'uvx',
      [
        'edge-tts',
        '--voice',
        p.voice,
        `--rate=${p.rate}`,
        `--pitch=${p.pitch}`,
        '--text',
        opts.sampleText,
        '--write-media',
        rawPath,
      ],
      { stdio: 'inherit' }
    );
    applyMastering(rawPath, outPath, p.mastering);
    outputs.push(outPath);
  }
  return outputs;
}
