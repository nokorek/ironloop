import sharp from 'sharp'
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/icon.svg')
await sharp(svg).resize(192, 192).png().toFile('public/icon-192.png')
await sharp(svg).resize(512, 512).png().toFile('public/icon-512.png')
// maskable: full-bleed background with the loop shrunk into the safe zone
const bg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0b0e13"/></svg>'
const inner = await sharp(svg).resize(360, 360).png().toBuffer()
await sharp(Buffer.from(bg)).composite([{ input: inner, left: 76, top: 76 }]).png().toFile('public/icon-maskable-512.png')
console.log('icons done')
