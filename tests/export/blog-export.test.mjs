import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { getAllBlogPosts, getBlogPostData } from '../../lib/blog-posts.ts'
import { getBlogLinks } from '../../lib/blog-links.ts'
import { blogRedirects, resolveBlogSlug } from '../../lib/blog-redirects.ts'

const read = (path) => fs.readFileSync(`out/${path}`, 'utf8')
const posts = getAllBlogPosts()
const baseUrl = 'https://cs-giung.github.io'
const escapeHtml = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;')

// Inspect the actual static artifacts; visual layout and interaction belong to browser tests.
test('the Blog lists published posts and curated links in their groups and date order', () => {
  const html = read('blog/index.html')
  const groups = [...html.matchAll(/<ul\b[^>]*data-blog-group="([^"]+)"[^>]*>([\s\S]*?)<\/ul>/g)]
  const postUrls = (type) =>
    posts.filter((post) => post.type === type).map((post) => `/blog/${post.slug}/`)
  const hrefsIn = (content) =>
    [...content.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(
    groups.map(([, id, content]) => [id, hrefsIn(content)]),
    [
      ['articles', postUrls('article')],
      ['notes', postUrls('note')],
      ['reading', postUrls('excerpt')],
      [
        'links',
        getBlogLinks()
          .toSorted((a, b) => new Date(b.date) - new Date(a.date))
          .map((link) => escapeHtml(link.url)),
      ],
    ],
  )
  assert(!html.includes('href="/reading'))
  assert(!html.includes('testing-blog-post'))
  assert(!fs.existsSync('out/reading/testing-blog-post/index.html'))
})

test('each Blog entry has a single title link and plain metadata', () => {
  const html = read('blog/index.html')
  const rows = [...html.matchAll(/<li\b[^>]*data-link-kind="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)]
  assert.equal(rows.length, posts.length + getBlogLinks().length)
  for (const [, kind, row] of rows) {
    const heading = row.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1]
    assert(heading?.includes('<a '))
    assert.equal((row.match(/<a\b/g) ?? []).length, 1)
    assert.match(row, /<time\b/)
    if (kind === 'internal') {
      assert(!heading.includes('target="_blank"'))
      assert(heading.includes('href="/blog/'))
    } else {
      assert(heading.includes('target="_blank"'))
      assert(heading.includes('rel="noopener noreferrer"'))
      assert(heading.includes('opens in a new tab'))
    }
  }
})

test('canonical article PDFs are exported without altering the source files', () => {
  for (const url of [
    '/you-and-your-research.pdf',
    '/advice-to-a-young-mathematician.pdf',
    '/the-hardware-lottery.pdf',
  ]) {
    const exported = fs.readFileSync(`out${url}`)
    assert.equal(exported.subarray(0, 5).toString(), '%PDF-', url)
    assert(exported.equals(fs.readFileSync(`public${url}`)), url)
  }
})

test('article pages expose canonical URLs, authors, citations, and one main heading', () => {
  for (const post of posts) {
    const html = read(`blog/${post.slug}/index.html`)
    assert(html.includes(`rel="canonical" href="${baseUrl}/blog/${post.slug}/"`), post.slug)
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, post.slug)
    const envelope = html.match(/<dl\b[^>]*data-post-envelope=""[^>]*>([\s\S]*?)<\/dl>/)?.[1]
    assert(envelope, post.slug)
    assert(envelope.includes(`<dt>From:</dt><dd>${escapeHtml(post.author)}</dd>`), post.slug)
    const sources = [...envelope.matchAll(/<li\b[^>]*data-post-source=""[^>]*>([\s\S]*?)<\/li>/g)]
    assert.equal(sources.length, post.sources.length, post.slug)
    post.sources.forEach((source, index) => {
      assert(sources[index][1].includes(escapeHtml(source.title)), post.slug)
      if (source.url)
        assert(sources[index][1].includes(`href="${escapeHtml(source.url)}"`), post.slug)
      else assert(!sources[index][1].includes('<a'), post.slug)
    })
  }
})

test('contents and footnotes have unique working fragment targets and no duplicated notes', () => {
  for (const post of posts) {
    const html = read(`blog/${post.slug}/index.html`)
    assert(!html.includes('class="katex-error"'), `Invalid math in ${post.slug}`)
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1])
    assert.equal(new Set(ids).size, ids.length, post.slug)
    for (const [, target] of html.matchAll(/href="#([^"]+)"/g))
      assert(ids.includes(decodeURIComponent(target)), `${post.slug}: ${target}`)
    const body = html.match(/<div\b[^>]*data-post-body=""[^>]*>([\s\S]*?)<\/article>/)?.[1]
    assert(body, post.slug)
    assert.equal(html.includes('aria-label="Table of contents"'), /<h[23]\b/.test(body), post.slug)
    const hasNotes = /^\[\^[^\]]+\]:/m.test(getBlogPostData(post.slug).content)
    assert.equal(
      (html.match(/<section\b[^>]*data-footnotes/g) ?? []).length,
      hasNotes ? 1 : 0,
      post.slug,
    )
    assert(!body.includes('data-footnotes'), post.slug)
    if (hasNotes) {
      assert.match(html, /<a\b[^>]*data-footnote-ref\b/, post.slug)
      assert.match(html, /<a\b[^>]*data-footnote-backref\b/, post.slug)
    }
  }
})

test('fonts and licenses are self-hosted, including interface faces and the CJK subset', () => {
  const css = fs
    .readdirSync('out/_next/static', { recursive: true })
    .filter((name) => name.endsWith('.css'))
    .map((name) => read(`_next/static/${name}`))
    .join('\n')
  for (const file of [
    'departure-mono/DepartureMono-Regular.woff2',
    'source-serif-4/SourceSerif4-Latin.woff2',
    'source-serif-4/SourceSerif4-Latin-Italic.woff2',
    'noto-serif-tc/NotoSerifTC-Blog.woff2',
  ]) {
    assert.equal(fs.readFileSync(`out/fonts/${file}`).subarray(0, 4).toString(), 'wOF2', file)
    assert(css.includes(`/fonts/${file}`), file)
  }
  for (const license of [
    'departure-mono/OFL.txt',
    'source-serif-4/OFL.txt',
    'noto-serif-tc/OFL.txt',
    'geist/OFL.txt',
    'geist/OFL-Mono.txt',
  ])
    assert(read(`fonts/${license}`).includes('SIL OPEN FONT LICENSE'), license)
  assert(!fs.existsSync('out/fonts/geist/Geist-Latin.woff2'))
  assert(!fs.existsSync('out/fonts/geist/GeistMono-Latin.woff2'))
})

test('legacy Reading and Blog URLs export direct no-JS redirects with fallback links', () => {
  const redirects = new Map([['reading/index.html', '/blog/']])
  for (const slug of posts.map((post) => post.slug))
    redirects.set(`reading/${slug}/index.html`, `/blog/${slug}/`)
  for (const [oldSlug, target] of Object.entries(blogRedirects)) {
    redirects.set(`reading/${oldSlug}/index.html`, `/blog/${resolveBlogSlug(oldSlug)}/`)
    redirects.set(`blog/${oldSlug}/index.html`, `/blog/${target}/`)
  }
  for (const [file, target] of redirects) {
    const html = read(file)
    assert(html.includes(`http-equiv="refresh" content="0;url=${target}"`), file)
    assert(html.includes(`href="${target}"`), file)
    assert(html.includes(`rel="canonical" href="${baseUrl}${target}"`), file)
    assert(html.includes('content="noindex, follow"'), file)
  }
})

test('the sitemap contains only canonical published article URLs', () => {
  const xml = read('sitemap.xml')
  const articleUrls = [...xml.matchAll(/<loc>([^<]+\/blog\/[^<]+)<\/loc>/g)].map(([, url]) => url)
  assert.deepEqual(articleUrls.sort(), posts.map((post) => `${baseUrl}/blog/${post.slug}/`).sort())
  assert(!xml.includes('/reading'))
  assert(read('sitemap_index.xml').includes(`<loc>${baseUrl}/sitemap.xml</loc>`))
})
