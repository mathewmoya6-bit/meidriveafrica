// save as generate-icons.js
// Run: npm install sharp && node generate-icons.js

const sharp = require('sharp');
const fs = require('fs');

// Create icons directory
if (!fs.existsSync('./icons')) {
  fs.mkdirSync('./icons');
}

// SVG for 192x192
const svg192 = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0a192f;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0d2137;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00ff88;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#00cc66;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="192" height="192" rx="36" ry="36" fill="url(#bg)"/>
  <rect x="4" y="4" width="184" height="184" rx="32" ry="32" fill="none" stroke="#00ff88" stroke-width="2" stroke-opacity="0.3"/>
  <text x="96" y="78" font-family="Arial, sans-serif" font-size="52" font-weight="900" text-anchor="middle" fill="url(#grad)" letter-spacing="2">MDA</text>
  <text x="96" y="108" font-family="Arial, sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#ffffff" letter-spacing="1">DRIVE AFRICA</text>
  <text x="96" y="135" font-family="Arial, sans-serif" font-size="7" font-weight="400" text-anchor="middle" fill="#a0b3d9" letter-spacing="0.5">PRACTICE DAILY. REVISE SMARTER.</text>
  <rect x="66" y="148" width="60" height="14" rx="4" fill="none" stroke="#ffd700" stroke-width="1" stroke-opacity="0.5"/>
  <text x="96" y="159" font-family="Arial, sans-serif" font-size="7" font-weight="600" text-anchor="middle" fill="#ffd700" letter-spacing="0.5">NTSA PREP</text>
  <line x1="40" y1="175" x2="152" y2="175" stroke="#00ff88" stroke-width="1" stroke-opacity="0.2"/>
</svg>`;

// SVG for 512x512
const svg512 = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0a192f;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0d2137;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00ff88;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#00cc66;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" ry="64" fill="url(#bg)"/>
  <rect x="8" y="8" width="496" height="496" rx="56" ry="56" fill="none" stroke="#00ff88" stroke-width="4" stroke-opacity="0.3"/>
  <text x="256" y="210" font-family="Arial, sans-serif" font-size="140" font-weight="900" text-anchor="middle" fill="url(#grad)" letter-spacing="4">MDA</text>
  <text x="256" y="280" font-family="Arial, sans-serif" font-size="42" font-weight="700" text-anchor="middle" fill="#ffffff" letter-spacing="2">DRIVE AFRICA</text>
  <text x="256" y="340" font-family="Arial, sans-serif" font-size="18" font-weight="400" text-anchor="middle" fill="#a0b3d9" letter-spacing="1">PRACTICE DAILY. REVISE SMARTER.</text>
  <rect x="176" y="362" width="160" height="32" rx="6" fill="none" stroke="#ffd700" stroke-width="2" stroke-opacity="0.5"/>
  <text x="256" y="383" font-family="Arial, sans-serif" font-size="16" font-weight="600" text-anchor="middle" fill="#ffd700" letter-spacing="1">NTSA PREP</text>
  <line x1="80" y1="440" x2="432" y2="440" stroke="#00ff88" stroke-width="2" stroke-opacity="0.2"/>
  <text x="256" y="468" font-family="Arial, sans-serif" font-size="12" font-weight="300" text-anchor="middle" fill="#a0b3d9" letter-spacing="3">DRIVER • SAFETY • PSV • VEHICLE • ACADEMY</text>
</svg>`;

// Generate PNG icons
sharp(Buffer.from(svg192))
  .png()
  .toFile('./icons/icon-192.png')
  .then(() => console.log('✅ icon-192.png created'))
  .catch(err => console.error('Error creating icon-192.png:', err));

sharp(Buffer.from(svg512))
  .png()
  .toFile('./icons/icon-512.png')
  .then(() => console.log('✅ icon-512.png created'))
  .catch(err => console.error('Error creating icon-512.png:', err));
