import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { drawerImages } from '../../lib/drawer-data.ts'
import { INITIAL_EAGER_IMAGE_COUNT } from '../../lib/drawer-loading.ts'

const read = (file) => fs.readFileSync(path.join('out', file), 'utf8')
const images = drawerImages.toSorted((a, b) => b.year - a.year)
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

test('Drawer exports ordered local images with accessible, attributed source links', () => {
  const html = read('drawer/index.html')
  const figures = [...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)]
  assert.equal(figures.length, images.length)
  const captionIds = new Set()
  for (const [index, entry] of images.entries()) {
    const [, figure] = figures[index]
    const image = figure.match(/<img\b[^>]*>/)?.[0] ?? ''
    const caption = figure.match(/<figcaption\b[^>]*>[\s\S]*?<\/figcaption>/)?.[0] ?? ''
    const source = caption.match(/<a\b[^>]*>/)?.[0] ?? ''
    const id = attribute(caption, 'id')
    assert(id && !captionIds.has(id), entry.src)
    captionIds.add(id)
    assert.equal(attribute(figure, 'aria-describedby'), id, entry.src)
    assert.equal(attribute(image, 'src'), entry.src)
    assert.equal(attribute(image, 'width'), String(entry.width), entry.src)
    assert.equal(attribute(image, 'height'), String(entry.height), entry.src)
    assert(attribute(image, 'alt')?.trim(), entry.src)
    assert.equal(
      attribute(image, 'loading'),
      index < INITIAL_EAGER_IMAGE_COUNT ? 'eager' : 'lazy',
      entry.src,
    )
    assert.equal(attribute(source, 'href'), entry.source.replaceAll('&', '&amp;'), entry.src)
    assert.match(attribute(source, 'aria-label') ?? '', /^Source: .+ \(opens in a new tab\)$/)
    assert.equal(attribute(source, 'target'), '_blank', entry.src)
    assert.equal(attribute(source, 'rel'), 'noopener noreferrer', entry.src)
    assert(
      fs.readFileSync(`out${entry.src}`).equals(fs.readFileSync(`public${entry.src}`)),
      entry.src,
    )
  }
  assert.deepEqual(
    fs
      .readdirSync('out/drawer')
      .filter((file) => file.endsWith('.webp'))
      .sort(),
    images.map((entry) => path.posix.basename(entry.src)).sort(),
  )
  assert(html.includes('<noscript>'))
  assert(!html.includes('<iframe'))
  assert(!html.includes('img.youtube.com'))
  assert(read('sitemap.xml').includes('<loc>https://cs-giung.github.io/drawer/</loc>'))
})

test('main navigation keeps About, Blog, CV, and Drawer in that order', () => {
  for (const route of ['index.html', 'blog/index.html', 'cv/index.html', 'drawer/index.html']) {
    const html = read(route)
    const navigation = html.match(
      /<nav\b[^>]*aria-label="Main navigation"[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1]
    assert(navigation, route)
    assert.deepEqual(
      [...navigation.matchAll(/>(ABOUT|BLOG|CV|DRAWER)<\/a>/g)].map((match) => match[1]),
      ['ABOUT', 'BLOG', 'CV', 'DRAWER'],
    )
  }
})
