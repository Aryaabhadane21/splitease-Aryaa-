import { spawn } from 'child_process';
import puppeteer from '../client/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log('Starting Express server on port 5001...');
  const server = spawn('node', ['server/server.js'], {
    cwd: projectRoot,
    stdio: 'ignore',
  });

  console.log('Starting Vite preview server on port 4173...');
  const preview = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], {
    cwd: path.resolve(projectRoot, 'client'),
    stdio: 'ignore',
  });

  await sleep(2500);

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const width = 1280;
  const height = 800;

  console.log('Launching Chrome for 45-second recording...');
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: [
      `--window-size=${width},${height}`,
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
    ],
    defaultViewport: {
      width,
      height,
      deviceScaleFactor: 1.5,
    },
  });

  const page = await browser.newPage();
  await page.goto('http://localhost:4173', { waitUntil: 'networkidle0' });

  const outputMp4 = path.resolve(projectRoot, 'spliteasy-week2-demo.mp4');
  console.log(`Setting up ffmpeg output: ${outputMp4}`);

  const FPS = 10;
  const FRAME_INTERVAL_MS = 1000 / FPS; // 100ms per frame

  const ffmpeg = spawn(
    '/opt/homebrew/bin/ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(FPS),
      '-i', '-',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'veryfast',
      '-movflags', '+faststart',
      outputMp4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const client = await page.target().createCDPSession();

  let recording = true;
  let totalFrames = 0;

  // Frame capture loop in background
  const frameLoop = (async () => {
    while (recording) {
      const startTime = Date.now();
      try {
        const { data } = await client.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality: 85,
        });
        if (ffmpeg.stdin.writable) {
          ffmpeg.stdin.write(Buffer.from(data, 'base64'));
          totalFrames++;
        }
      } catch (err) {
        // ignore
      }
      const elapsed = Date.now() - startTime;
      const waitTime = Math.max(5, FRAME_INTERVAL_MS - elapsed);
      await sleep(waitTime);
    }
  })();

  console.log('🎬 Starting 45-second Week 2 Demonstration...');

  async function typeHuman(selector, text, delay = 90) {
    const el = await page.$(selector);
    if (!el) throw new Error(`Element ${selector} not found`);
    await el.click();
    for (const char of text) {
      await page.keyboard.type(char);
      await sleep(delay);
    }
  }

  // 1. Initial overview (0s - 4s)
  await sleep(4000);

  // 2. Step 1: Send a request in Postman (4s - 17s)
  console.log('[1/3] Demonstrating sending a request via Postman API Tester...');
  const postmanBtn = await page.$('button::-p-text(Postman)');
  if (postmanBtn) {
    await postmanBtn.click();
  }
  await sleep(3000);

  // Click Send button in Postman
  const sendBtn = await page.$('button::-p-text(Send)');
  if (sendBtn) {
    await sendBtn.click();
  }
  await sleep(4000);

  // Close Postman modal
  const closeBtn = await page.$('button::-p-text(Close Postman)');
  if (closeBtn) {
    await closeBtn.click();
  }
  await sleep(2500);

  // 3. Step 2: Add an expense in the app (17s - 32s)
  console.log('[2/3] Adding an expense directly in the React app...');
  await typeHuman('input[placeholder*="Dinner, Snacks"]', 'Snacks & Drinks', 80);
  await sleep(600);

  await typeHuman('input[placeholder="0.00"]', '300', 80);
  await sleep(600);

  await page.select('select.select-box', 'Riya');
  await sleep(1000);

  // Submit expense
  const addExpenseBtn = await page.$('button::-p-text(Save Expense)');
  if (addExpenseBtn) {
    await addExpenseBtn.click();
  }
  await sleep(4500);

  // 4. Step 3: Refresh the page and show it is STILL THERE! (32s - 42s)
  console.log('[3/3] Refreshing the page to verify data survives the reload...');
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(5500);

  // 5. Final showcase pause (42s - 46s)
  console.log('Final showcase pause...');
  await sleep(4000);

  recording = false;
  await frameLoop;

  console.log(`Finished capture. Total frames: ${totalFrames} (~${(totalFrames / FPS).toFixed(1)} seconds)`);

  await browser.close();
  preview.kill();
  server.kill();

  ffmpeg.stdin.end();
  await new Promise((resolve) => ffmpeg.on('close', resolve));

  console.log(`MP4 generated: ${outputMp4}`);

  console.log('Generating optimized GIF preview...');
  const outputGif = path.resolve(projectRoot, 'spliteasy-week2-demo.gif');
  const ffmpegGif = spawn(
    '/opt/homebrew/bin/ffmpeg',
    [
      '-y',
      '-i', outputMp4,
      '-vf', 'fps=10,scale=800:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse',
      outputGif,
    ],
    { stdio: 'ignore' }
  );

  await new Promise((resolve) => ffmpegGif.on('close', resolve));
  console.log(`GIF updated: ${outputGif}`);
}

main().catch((err) => {
  console.error('Recording error:', err);
  process.exit(1);
});
