import { spawn } from 'child_process';
import puppeteer from 'puppeteer-core';
import path from 'path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.log('Starting preview server...');
  const preview = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], {
    stdio: 'ignore',
  });

  await sleep(1500);

  const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const width = 1280;
  const height = 800;

  console.log('Launching Chrome...');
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

  const outputMp4 = path.resolve(process.cwd(), 'spliteasy-demo.mp4');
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

  console.log('Starting 30-second demonstration...');

  async function typeHuman(selector, text, delay = 100) {
    const el = await page.$(selector);
    if (!el) throw new Error(`Element ${selector} not found`);
    await el.click();
    for (const char of text) {
      await page.keyboard.type(char);
      await sleep(delay);
    }
  }

  // 1. Initial overview (0s - 3s)
  await sleep(3000);

  // 2. Adding Members (3s - 10s)
  console.log('[1/4] Adding Members...');
  await typeHuman('input[placeholder="Enter friend\'s name..."]', 'Rahul', 100);
  await sleep(600);
  await page.click('form.group-input-row button[type="submit"]');
  await sleep(1500);

  await typeHuman('input[placeholder="Enter friend\'s name..."]', 'Sneha', 100);
  await sleep(600);
  await page.click('form.group-input-row button[type="submit"]');
  await sleep(2000);

  // 3. Adding an Expense (10s - 19s)
  console.log('[2/4] Adding Expense...');
  await typeHuman('input[placeholder*="Dinner, Snacks"]', 'Beach Resort Dinner', 80);
  await sleep(600);
  await typeHuman('input[placeholder="0.00"]', '1500', 90);
  await sleep(600);
  await page.select('select.select-box', 'Aman');
  await sleep(1000);
  await page.click('form button[type="submit"].btn-primary');
  await sleep(2500);

  // 4. Verifying Real-time Balance Calculations with another expense (19s - 24s)
  console.log('[3/4] Verifying Real-time Balances with another expense...');
  await typeHuman('input[placeholder*="Dinner, Snacks"]', 'Cab to Beach', 80);
  await sleep(500);
  await typeHuman('input[placeholder="0.00"]', '500', 80);
  await sleep(500);
  await page.select('select.select-box', 'Riya');
  await sleep(800);
  await page.click('form button[type="submit"].btn-primary');
  await sleep(3000);

  // 5. Deleting an Expense (24s - 28s)
  console.log('[4/4] Deleting Expense to show instant recalculation...');
  const deleteButtons = await page.$$('button.btn-delete');
  if (deleteButtons.length > 0) {
    await deleteButtons[0].click();
  }
  await sleep(3000);

  // 6. Final pause to reach ~30 seconds (28s - 31s)
  console.log('Final showcase pause...');
  await sleep(3000);

  recording = false;
  await frameLoop;

  console.log(`Finished capture. Total frames: ${totalFrames} (${(totalFrames / FPS).toFixed(1)} seconds)`);

  await browser.close();
  preview.kill();

  ffmpeg.stdin.end();
  await new Promise((resolve) => ffmpeg.on('close', resolve));

  console.log(`MP4 generated: ${outputMp4}`);

  console.log('Generating optimized GIF...');
  const outputGif = path.resolve(process.cwd(), 'spliteasy-demo.gif');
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
