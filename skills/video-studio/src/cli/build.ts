/**
 * One-Command Video Factory CLI v2
 *
 * Features:
 *   - Non-overwriting versioned outputs (`<project>-<format>-<timestamp>.mp4` + `latest-<format>.mp4` symlink)
 *   - `--format 16x9|9x16|both` (single storyboard -> horizontal + vertical editions!)
 *   - `--scene <id>` (5-second single-scene preview)
 *   - `--draft` (0.5x resolution fast iteration preview)
 *   - `--audition` (3-second multi-voice comparison MP3s)
 *   - `--cover` (exports high-res thumbnail `cover-<format>.png`)
 *   - `--only-capture id1,id2` (selective re-capture)
 *   - `--gif` (palette-optimized compact GIF)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SfxKind, Storyboard, VideoFormat } from '../schema/storyboard.js';
import { ensureStudioAudioAssets } from '../pipeline/audio-gen.js';
import { generateSceneTts, runVoiceAudition } from '../pipeline/tts.js';
import { runCaptures } from '../pipeline/capture.js';
import { compileTimeline, writeCompiledTimeline } from '../pipeline/compile.js';
import { exportCompactGif, renderCoverStill, renderVideo } from '../pipeline/render.js';
import { extractVerificationFrames } from '../pipeline/verify.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

function makeTimestampSlug(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function updateSymlink(targetFileName: string, linkPath: string): void {
  try {
    if (fs.existsSync(linkPath) || fs.lstatSync(linkPath).isSymbolicLink()) {
      fs.unlinkSync(linkPath);
    }
  } catch {}
  fs.symlinkSync(targetFileName, linkPath);
}

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  let formats: VideoFormat[] | undefined;
  let outputName: string | undefined;
  let onlySceneId: string | undefined;
  let onlyCaptureIds: Set<string> | undefined;
  let skipCapture = false;
  let skipTts = false;
  let draft = false;
  let audition = false;
  let exportCover = false;
  let exportGif = false;
  let verify = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--skip-capture') {
      skipCapture = true;
    } else if (arg === '--skip-tts') {
      skipTts = true;
    } else if (arg === '--draft') {
      draft = true;
    } else if (arg === '--audition') {
      audition = true;
    } else if (arg === '--cover') {
      exportCover = true;
    } else if (arg === '--gif') {
      exportGif = true;
    } else if (arg === '--no-verify') {
      verify = false;
    } else if (arg === '--output' && argv[i + 1]) {
      outputName = argv[++i];
    } else if (arg === '--scene' && argv[i + 1]) {
      onlySceneId = argv[++i];
    } else if (arg === '--only-capture' && argv[i + 1]) {
      onlyCaptureIds = new Set(argv[++i].split(',').map((s) => s.trim()).filter(Boolean));
    } else if (arg === '--format' && argv[i + 1]) {
      const f = argv[++i];
      if (f === 'both') {
        formats = ['16x9', '9x16'];
      } else if (f === '16x9' || f === '9x16') {
        formats = [f];
      } else {
        throw new Error(`Invalid --format "${f}", expected 16x9, 9x16, or both`);
      }
    } else if (!arg.startsWith('--')) {
      positional.push(arg);
    }
  }

  const projectName = positional[0];
  if (!projectName) {
    console.error(
      'Usage: npm run build:video -- <project> [--format 16x9|9x16|both] [--scene <id>] [--draft] [--cover] [--audition] [--gif] [--output file.mp4] [--skip-capture] [--skip-tts]'
    );
    process.exit(1);
  }
  return {
    projectName,
    formats,
    outputName,
    onlySceneId,
    onlyCaptureIds,
    skipCapture,
    skipTts,
    draft,
    audition,
    exportCover,
    exportGif,
    verify,
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const projectDir = path.join(ROOT_DIR, 'projects', args.projectName);
  const storyboardPath = path.join(projectDir, 'storyboard.json');
  if (!fs.existsSync(storyboardPath)) {
    throw new Error(`Storyboard not found: ${storyboardPath}`);
  }

  const storyboard = JSON.parse(fs.readFileSync(storyboardPath, 'utf-8')) as Storyboard;
  const publicProjectRel = `projects/${storyboard.project}`;
  const publicProjectDir = path.join(ROOT_DIR, 'public', publicProjectRel);
  const audioDir = path.join(publicProjectDir, 'audio');
  const studioAudioDir = path.join(ROOT_DIR, 'public', 'studio-audio');
  const outDir = path.join(ROOT_DIR, 'out', storyboard.project);

  fs.mkdirSync(publicProjectDir, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`\n🚀 Video Studio v2 -> project: ${storyboard.project}`);
  console.log(`   Title: ${storyboard.title}`);

  // Fast voice audition mode (no video render needed)
  if (args.audition) {
    const firstNarration =
      storyboard.scenes.find((s) => (s.narration || '').trim().length > 0)?.narration || storyboard.title;
    const isEn = (storyboard.tts?.voice || '').toLowerCase().startsWith('en-');
    const files = runVoiceAudition({
      sampleText: firstNarration,
      outDir: path.join(outDir, 'auditions'),
      lang: isEn ? 'en' : 'zh',
    });
    console.log('\n🎧 Voice audition files ready:');
    for (const f of files) console.log(`   • ${path.relative(ROOT_DIR, f)}`);
    return;
  }

  // 1. Studio SFX & BGM
  console.log('\n[1/5] Preparing studio SFX & ambient BGM...');
  const { bgmPath, sfxPaths } = ensureStudioAudioAssets(studioAudioDir, 90);
  const sfxPublicPaths = Object.fromEntries(
    (Object.entries(sfxPaths) as [SfxKind, string][]).map(([k, v]) => [k, `studio-audio/${path.basename(v)}`])
  ) as Record<SfxKind, string>;
  const bgmPublicPath = `studio-audio/${path.basename(bgmPath)}`;

  // 2. TTS & subtitle alignment
  console.log('\n[2/5] Generating voiceover TTS & caption timestamps...');
  const ttsResults = await generateSceneTts(storyboard, audioDir, {
    skipIfExists: args.skipTts,
    onlySceneId: args.onlySceneId,
  });

  // 3. Captures
  console.log('\n[3/5] Capturing / verifying media assets...');
  const captureAssets = runCaptures(storyboard, projectDir, publicProjectDir, {
    skipIfExists: args.skipCapture,
    onlyCaptureIds: args.onlyCaptureIds,
  });

  const targetFormats: VideoFormat[] = args.formats || [storyboard.format || '16x9'];
  const stamp = makeTimestampSlug();

  for (const fmt of targetFormats) {
    console.log(`\n[4/5] Compiling synchronized timeline (${fmt})...`);
    const timeline = compileTimeline({
      rootDir: ROOT_DIR,
      storyboard,
      formatOverride: fmt,
      onlySceneId: args.onlySceneId,
      ttsResults,
      captureAssets,
      bgmPublicPath,
      sfxPublicPaths,
      publicProjectRel,
    });

    const timelineJsonPath = path.join(outDir, `timeline-${fmt}.json`);
    writeCompiledTimeline(timeline, timelineJsonPath);
    writeCompiledTimeline(timeline, path.join(ROOT_DIR, 'public', 'active-timeline.json'));

    console.log(
      `   Duration: ${timeline.totalDurationSec}s (${timeline.totalFrames} frames @ ${timeline.fps}fps, ${timeline.width}x${timeline.height})`
    );
    for (const s of timeline.scenes) {
      const rateInfo = s.resolvedVideo ? ` | videoRate: ${s.resolvedPlaybackRate}x` : '';
      console.log(
        `   • [${s.type.padEnd(8)}] ${s.id.padEnd(20)} ${s.durationSec.toFixed(2)}s (voice: ${s.audioDurationSec.toFixed(2)}s${rateInfo})`
      );
    }

    // Export high-res cover thumbnail if requested
    if (args.exportCover) {
      const coverPath = path.join(outDir, `cover-${fmt}.png`);
      renderCoverStill({
        rootDir: ROOT_DIR,
        timeline,
        timelineJsonPath,
        outputPngPath: coverPath,
      });
      console.log(`✅ Cover ready: ${path.relative(ROOT_DIR, coverPath)} (${formatBytes(fs.statSync(coverPath).size)})`);
    }

    // 5. Render video (versioned filename by default -> never overwrites old renders!)
    console.log(`\n[5/5] Rendering video (${fmt})...`);
    let mp4FileName: string;
    if (args.outputName && targetFormats.length === 1) {
      mp4FileName = args.outputName;
    } else if (args.onlySceneId) {
      mp4FileName = `preview-${args.onlySceneId}-${fmt}-${stamp}.mp4`;
    } else if (args.draft) {
      mp4FileName = `${storyboard.project}-${fmt}-draft-${stamp}.mp4`;
    } else {
      mp4FileName = `${storyboard.project}-${fmt}-${stamp}.mp4`;
    }

    const mp4Path = path.join(outDir, mp4FileName);
    renderVideo({
      rootDir: ROOT_DIR,
      timeline,
      timelineJsonPath,
      outputMp4Path: mp4Path,
      draft: args.draft,
    });

    // Update `latest-<fmt>.mp4` symlink for convenient playback without overwriting history
    if (!args.onlySceneId) {
      const latestLink = path.join(outDir, args.draft ? `latest-${fmt}-draft.mp4` : `latest-${fmt}.mp4`);
      updateSymlink(mp4FileName, latestLink);
    }

    console.log(`✅ MP4 ready: ${path.relative(ROOT_DIR, mp4Path)} (${formatBytes(fs.statSync(mp4Path).size)})`);

    if (args.exportGif && !args.onlySceneId) {
      const gifPath = path.join(outDir, `${storyboard.project}-${fmt}-${stamp}.gif`);
      exportCompactGif({
        inputMp4Path: mp4Path,
        outputGifPath: gifPath,
        width: fmt === '16x9' ? 720 : 390,
        fps: 10,
      });
      console.log(`✅ GIF ready: ${path.relative(ROOT_DIR, gifPath)} (${formatBytes(fs.statSync(gifPath).size)})`);
    }

    if (args.verify) {
      const verifyDir = path.join(outDir, args.onlySceneId ? `frames-scene-${args.onlySceneId}-${fmt}` : `frames-${fmt}`);
      const { contactSheetPath } = extractVerificationFrames({
        mp4Path,
        timeline,
        outDir: verifyDir,
      });
      console.log(`🔍 Verification contact sheet: ${path.relative(ROOT_DIR, contactSheetPath)}`);
    }
  }
}

main().catch((err) => {
  console.error('\n❌ Video build failed:', err);
  process.exit(1);
});
