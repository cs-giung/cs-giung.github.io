import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseFrontmatter } from '../../lib/content-data.ts'
import test from 'node:test'
import {
  getAllBlogPosts,
  getBlogPostData,
  getAllBlogPostSlugs,
  getAdjacentBlogPosts,
  parseBlogPostData,
} from '../../lib/blog-posts.ts'
import { getBlogLinks } from '../../lib/blog-links.ts'
import { blogRedirects, resolveBlogSlug } from '../../lib/blog-redirects.ts'

const legacySlugs = [
  'Swift1726',
  'Galton1907',
  'Vygotsky1934',
  'Orwell1937',
  'Box1976',
  'Rubin1984',
  'Hawking1988',
  'Spolsky2001',
  'James2013',
  'LaFrance2015',
  'Katz2016',
  'Karpathy2017',
  'Chollet2017',
  'Sutton2019',
]

const posts = getAllBlogPosts()

test('former Reading URLs still resolve to published Blog posts', () => {
  for (const legacySlug of legacySlugs) {
    assert(Object.hasOwn(blogRedirects, legacySlug), legacySlug)
    assert(
      posts.some((post) => post.slug === resolveBlogSlug(legacySlug)),
      legacySlug,
    )
  }
})

test('every article has one static Blog route and is sorted newest-first', () => {
  const slugs = getAllBlogPostSlugs().map((path) => path.params.slug)
  assert.equal(new Set(slugs).size, posts.length)
  assert.deepEqual([...slugs].sort(), posts.map((post) => post.slug).sort())
  for (let index = 0; index < posts.length; index++) {
    const post = posts[index]
    assert(['Posts', 'Notes & Scribbles'].includes(post.category), post.slug)
    if (index > 0) assert(posts[index - 1].date >= post.date)
    const adjacent = getAdjacentBlogPosts(post.slug)
    assert.equal(adjacent.previous?.slug, posts[index + 1]?.slug)
    assert.equal(adjacent.next?.slug, posts[index - 1]?.slug)
  }
})

test('post types are explicit and drafts stay out of lists, routes and adjacent navigation', () => {
  const all = getAllBlogPosts({ includeDrafts: true })
  for (const post of all) {
    const { metadata: data } = parseFrontmatter(
      fs.readFileSync(`data/blog/${post.slug}.md`, 'utf8'),
    )
    assert(['article', 'note', 'excerpt'].includes(data.type), post.slug)
    assert.equal(post.type, data.type)
  }
  const draft = parseBlogPostData(
    'example-draft',
    fs.readFileSync('tests/fixtures/blog/draft.md', 'utf8'),
  )
  assert.equal(draft.draft, true)
  assert(!posts.some((post) => post.draft || post.slug === draft.slug))
  assert(!getAllBlogPostSlugs().some((path) => path.params.slug === draft.slug))
  assert.deepEqual(getAdjacentBlogPosts(draft.slug), { previous: null, next: null })
  assert(!all.some((post) => post.slug === draft.slug))
  assert(!fs.existsSync(`data/blog/${draft.slug}.md`))
})

test('canonical slugs use lowercase kebab-case and old slugs resolve without redirect chains', () => {
  const slugs = new Set(posts.map((post) => post.slug))
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  for (const [oldSlug, target] of Object.entries(blogRedirects)) {
    assert(!slugs.has(oldSlug), oldSlug)
    assert(slugs.has(target), target)
    assert(!Object.hasOwn(blogRedirects, target), target)
    assert.equal(resolveBlogSlug(oldSlug), target)
    assert.equal(resolveBlogSlug(target), target)
  }
  assert.equal(resolveBlogSlug('pppp'), 'programming-by-prompting-prompting-by-poking')
})

test('source lists are separate from the body and omitted for own posts', () => {
  for (const post of posts) {
    const detail = getBlogPostData(post.slug)
    assert.deepEqual(detail.sources, post.sources, post.slug)
    assert(Array.isArray(post.sources), post.slug)
    if (post.author === 'Giung Nam') {
      assert.equal(post.sources.length, 0, post.slug)
      continue
    }
    assert(post.sources.length > 0, post.slug)
    assert(!/^[^\n]+\n---(?:\n|$)/.test(detail.content.trimStart()), post.slug)
    assert(!/^\[.+\]\(.+\)\n---$/m.test(detail.content), post.slug)
    for (const source of post.sources) {
      assert(source.title.trim(), post.slug)
      if (source.url) assert(['http:', 'https:'].includes(new URL(source.url).protocol), post.slug)
    }
  }
  assert.deepEqual(getBlogPostData('aspects-of-scientific-method').sources, [
    {
      title: 'Science and Statistics',
      url: 'https://doi.org/10.1080/01621459.1976.10480949',
    },
  ])
  assert.deepEqual(getBlogPostData('what-a-scientific-theory-is').sources, [
    { title: 'A Brief History of Time' },
  ])
})

test('curated links have unique valid destinations and display metadata', () => {
  const links = getBlogLinks()
  assert.equal(new Set(links.map((link) => link.url)).size, links.length)
  for (const link of links) {
    assert(link.title && link.authors && link.url && link.note)
    assert.match(link.authors, /, \d{4}$/)
    assert.equal(typeof link.date, 'string')
    assert(Number.isFinite(new Date(link.date).getTime()), link.title)
    assert.equal(link.date.slice(0, 4), link.authors.slice(-4), link.title)
    assert(!link.url.startsWith('/reading'))
    if (link.url.startsWith('/')) {
      assert.match(link.url, /^\/[a-z0-9]+(?:-[a-z0-9]+)*\.pdf$/)
      assert(fs.existsSync(`public${link.url}`), link.url)
      assert.equal(
        fs.readFileSync(`public${link.url}`).subarray(0, 5).toString(),
        '%PDF-',
        link.url,
      )
    } else assert.equal(new URL(link.url).protocol, 'https:')
  }
})
