/**
 * Project Scaffolder CLI
 * Usage: npm run new:project -- <slug> [--lang zh|en]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith('--'));
const langIdx = args.indexOf('--lang');
const lang = langIdx >= 0 && args[langIdx + 1] === 'en' ? 'en' : 'zh';

if (!slug) {
  console.error('Usage: npm run new:project -- <project-slug> [--lang zh|en]');
  process.exit(1);
}

const projectDir = path.join(ROOT_DIR, 'projects', slug);
if (fs.existsSync(projectDir)) {
  console.error(`Project already exists: ${projectDir}`);
  process.exit(1);
}
fs.mkdirSync(projectDir, { recursive: true });

const isEn = lang === 'en';
const starter = {
  project: slug,
  title: isEn ? `${slug} — Product Launch Video` : `${slug} — 产品发布宣传片`,
  fps: 30,
  format: '16x9',
  showProgressBar: true,
  highlightWords: [slug],
  theme: {
    accent: '#38bdf8',
    accentSecondary: '#34d399',
    bg: '#060913',
  },
  tts: {
    provider: 'edge-tts',
    voice: isEn ? 'en-US-AndrewNeural' : 'zh-CN-YunxiNeural',
    rate: isEn ? '+16%' : '+26%',
    pitch: isEn ? '+1Hz' : '+2Hz',
    mastering: 'natural',
  },
  bgm: {
    enabled: true,
    volume: 0.13,
    duckedVolume: 0.04,
  },
  captures: [],
  scenes: [
    {
      id: 'hook',
      type: 'hook',
      chapterLabel: isEn ? 'Intro' : '开场',
      kicker: isEn ? 'PRODUCT LAUNCH' : '新品发布',
      headline: isEn ? `Meet ${slug}\nShip Faster Without Friction` : `认识 ${slug}\n把复杂工作流变成一条命令`,
      subheadline: isEn ? 'Replace with your crisp 1-line value proposition' : '替换为一句直击痛点的核心价值定位',
      tags: isEn ? ['Fast', 'Local-First', 'Open Source'] : ['极速', '本地优先', '开源'],
      narration: isEn
        ? `Stop fighting clunky workflows. Meet ${slug}, built to get out of your way.`
        : `别再把时间浪费在重复繁琐的操作上，试试开源的 ${slug}。`,
      sfx: [{ atPct: 0.02, kind: 'riser', volume: 0.35 }],
    },
    {
      id: 'highlights',
      type: 'bento',
      chapterLabel: isEn ? 'Core' : '核心能力',
      kicker: isEn ? 'WHY IT MATTERS' : '核心亮点',
      headline: isEn ? 'Built for Real Daily Workflows' : '为真实高频工程场景而生',
      cards: [
        { badge: '01', title: isEn ? 'Zero Friction' : '开箱即用', desc: isEn ? 'One command to launch everything locally.' : '一行命令即刻拉起全链路体验。', accent: 'cyan' },
        { badge: '02', title: isEn ? 'Real-Time Sync' : '实时联动', desc: isEn ? 'Seamless sync across desktop and mobile.' : '桌面与移动端无缝状态同步。', accent: 'emerald' },
        { badge: '03', title: isEn ? 'Safe by Default' : '默认安全', desc: isEn ? 'Code and credentials stay 100% local.' : '源码与凭据全程不出本机。', accent: 'amber' },
        { badge: '04', title: isEn ? 'Extensible' : '高度可扩展', desc: isEn ? 'Plugin-ready architecture for custom workflows.' : '开放插件协议，适配团队自定义流程。', accent: 'violet' },
      ],
      narration: isEn
        ? 'One command to launch, real-time sync across devices, safe by default, and endlessly extensible.'
        : '开箱即用、多端实时联动、默认本地安全，还支持插件灵活扩展。',
      sfx: [{ atPct: 0.0, kind: 'whoosh', volume: 0.35 }],
    },
    {
      id: 'outro',
      type: 'outro',
      chapterLabel: isEn ? 'Start' : '上手',
      headline: slug,
      subheadline: isEn ? 'Open source & ready in 2 minutes' : '现已开源 · 两分钟快速上手',
      command: `npx ${slug}`,
      ctaUrl: `github.com/your-org/${slug}`,
      narration: isEn ? `Try ${slug} today on GitHub.` : `现在去 GitHub 搜索 ${slug}，两分钟用起来。`,
      padAfterSec: 0.75,
      sfx: [
        { atPct: 0.0, kind: 'whoosh', volume: 0.32 },
        { atPct: 0.1, kind: 'chime', volume: 0.45 },
      ],
    },
  ],
};

fs.writeFileSync(path.join(projectDir, 'storyboard.json'), JSON.stringify(starter, null, 2), 'utf-8');
console.log(`✅ Created starter project: ${projectDir}/storyboard.json`);
console.log(`   Next: npm run build:video -- ${slug} --draft --cover`);
