// Re-encode the landing photographs: landing/images/src/*.jpg -> landing/images/*.webp
// Needs sharp, which is not a project dependency:  npm i --no-save sharp   (or point NODE_PATH at a copy)
// The originals in src/ are never deployed; keep them so a re-encode never starts from a lossy file.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..', 'landing', 'images');
// max width = the widest the photo is ever drawn at 1x; the hero slides cap out near 1100 css px
const JOBS = [
  ['galeri-hulu', 1100],
  ['galeri-lanskap', 1100],
  ['galeri-hutan', 1200],
];

(async () => {
  for (const [name, width] of JOBS) {
    const out = path.join(root, `${name}.webp`);
    const info = await sharp(path.join(root, 'src', `${name}.jpg`))
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 74, effort: 6 })
      .toFile(out);
    console.log(`${name}.webp  ${info.width}x${info.height}  ${info.size} bytes`);
  }
})();
