/**
 * Image Optimization Pipeline (WebP + compact OG JPEGs)
 *
 * Uses sharp to:
 * 1. Convert all src/assets/images/*.{jpg,jpeg,png} into right-sized .webp files:
 *    - avatar_* -> 256x256 cover/inside, WebP q78
 *    - banner_* / *_hero* / *_cover* / *_backdrop* / jungle_* -> max 1280px wide, WebP q76
 *    - feature/post photos -> max 960px wide, WebP q76
 *    Deletes original bloated JPGs after writing .webp.
 * 2. Convert all public/images/*.jpg into crisp .webp siblings (max 1200px wide, q76)
 *    AND compress the .jpg copies in-place to 1200x630 progressive mozjpeg (q76)
 *    for universal WhatsApp/Telegram/social og:image compatibility.
 *
 * Usage: node scripts/optimize-images.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC_IMAGES_DIR = path.join(ROOT, 'src', 'assets', 'images');
const PUBLIC_IMAGES_DIR = path.join(ROOT, 'public', 'images');

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function getTargetWidth(filename) {
  const lower = filename.toLowerCase();
  if (lower.startsWith('avatar_')) return { maxWidth: 256, maxHeight: 256, quality: 78 };
  if (
    lower.startsWith('banner_') ||
    lower.includes('_hero') ||
    lower.includes('_cover') ||
    lower.includes('_backdrop') ||
    lower.startsWith('jungle_')
  ) {
    return { maxWidth: 1280, maxHeight: 960, quality: 76 };
  }
  return { maxWidth: 960, maxHeight: 720, quality: 76 };
}

async function optimizeSrcAssets() {
  if (!fs.existsSync(SRC_IMAGES_DIR)) return { before: 0, after: 0, count: 0 };
  const files = fs
    .readdirSync(SRC_IMAGES_DIR)
    .filter((f) => /\.(jpe?g|png)$/i.test(f));

  let before = 0;
  let after = 0;
  for (const file of files) {
    const srcPath = path.join(SRC_IMAGES_DIR, file);
    const outName = file.replace(/\.(jpe?g|png)$/i, '.webp');
    const outPath = path.join(SRC_IMAGES_DIR, outName);
    const origBytes = fs.statSync(srcPath).size;
    before += origBytes;

    const { maxWidth, maxHeight, quality } = getTargetWidth(file);
    await sharp(srcPath)
      .resize({
        width: maxWidth,
        height: maxHeight,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality, effort: 5 })
      .toFile(outPath);

    const newBytes = fs.statSync(outPath).size;
    after += newBytes;
    fs.unlinkSync(srcPath);
    console.log(`src/assets/images/${file} (${formatBytes(origBytes)}) -> ${outName} (${formatBytes(newBytes)})`);
  }
  return { before, after, count: files.length };
}

async function optimizePublicImages() {
  if (!fs.existsSync(PUBLIC_IMAGES_DIR)) {
    return { before: 0, webpAfter: 0, jpgAfter: 0, count: 0 };
  }
  const files = fs
    .readdirSync(PUBLIC_IMAGES_DIR)
    .filter((f) => /\.(jpe?g)$/i.test(f));

  let before = 0;
  let webpAfter = 0;
  let jpgAfter = 0;
  for (const file of files) {
    const jpgPath = path.join(PUBLIC_IMAGES_DIR, file);
    const inputBuf = fs.readFileSync(jpgPath);
    before += inputBuf.length;

    const webpName = file.replace(/\.jpe?g$/i, '.webp');
    const webpPath = path.join(PUBLIC_IMAGES_DIR, webpName);

    // 1. UI WebP sibling (max 1200px wide)
    await sharp(inputBuf)
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 76, effort: 5 })
      .toFile(webpPath);
    webpAfter += fs.statSync(webpPath).size;

    // 2. Compact 1200x630 progressive JPEG for WhatsApp/OG previews
    const tmpJpg = `${jpgPath}.tmp`;
    await sharp(inputBuf)
      .resize({ width: 1200, height: 630, fit: 'cover', position: 'attention' })
      .jpeg({ quality: 76, progressive: true, mozjpeg: true })
      .toFile(tmpJpg);
    fs.renameSync(tmpJpg, jpgPath);
    const newJpgSize = fs.statSync(jpgPath).size;
    jpgAfter += newJpgSize;

    console.log(
      `public/images/${file} (${formatBytes(inputBuf.length)}) -> webp ${formatBytes(fs.statSync(webpPath).size)} | og-jpg ${formatBytes(newJpgSize)}`,
    );
  }
  return { before, webpAfter, jpgAfter, count: files.length };
}

function updateSourceAssetRefs(dir) {
  let updatedFiles = 0;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'images') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      updatedFiles += updateSourceAssetRefs(fullPath);
      continue;
    }
    if (!/\.(tsx?|mjs|css|html)$/i.test(entry.name)) continue;
    const original = fs.readFileSync(fullPath, 'utf8');
    const updated = original.replace(
      /(assets\/images\/[^"'`\s)]+)\.(jpe?g|png)\b/gi,
      '$1.webp',
    );
    if (updated !== original) {
      fs.writeFileSync(fullPath, updated, 'utf8');
      updatedFiles += 1;
    }
  }
  return updatedFiles;
}

async function main() {
  const srcRes = await optimizeSrcAssets();
  const pubRes = await optimizePublicImages();
  const updatedFiles = updateSourceAssetRefs(path.join(ROOT, 'src'));

  console.log('\n=== IMAGE OPTIMIZATION SUMMARY ===');
  console.log(
    `src/assets/images (${srcRes.count} files): ${formatBytes(srcRes.before)} -> ${formatBytes(srcRes.after)} (${(((srcRes.before - srcRes.after) / Math.max(1, srcRes.before)) * 100).toFixed(1)}% saved)`,
  );
  console.log(
    `public/images (${pubRes.count} files): ${formatBytes(pubRes.before)} -> webp ${formatBytes(pubRes.webpAfter)} | og-jpg ${formatBytes(pubRes.jpgAfter)}`,
  );
  console.log(`Updated ${updatedFiles} source files to reference .webp assets.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
