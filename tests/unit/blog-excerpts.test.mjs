import assert from 'node:assert/strict'
import test from 'node:test'
import { getBlogPostData } from '../../lib/blog-posts.ts'

const excerptAttributions = [
  [
    'a-cloud-shedding-a-shower-of-words',
    'Lev Vygotsky',
    'Thinking and Speech, Chapter 7: Thought and Word',
    'https://www.marxists.org/archive/vygotsky/works/words/ch07.htm',
  ],
  [
    'monadology',
    'Gottfried Wilhelm Leibniz',
    'Monadology, translated by Robert Latta (1898)',
    'https://en.wikisource.org/wiki/Monadology_%28Leibniz%2C_tr._Latta%29',
  ],
  [
    'the-book-of-the-machines',
    'Samuel Butler',
    'Erewhon, Chapters XXIII–XXV: The Book of the Machines',
    'https://www.gutenberg.org/files/1906/1906-h/1906-h.htm#chap23',
  ],
  [
    'the-threats-to-computing-science',
    'Edsger W. Dijkstra',
    'EWD898: The threats to computing science (transcribed by Michael Lugo)',
    'https://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD898.html',
  ],
  [
    'you-and-your-research',
    'Richard Hamming',
    'You and Your Research (lecture transcript edited by J. F. Kaiser)',
    'https://cs-giung.github.io/you-and-your-research.pdf',
  ],
  [
    'advice-to-a-young-mathematician',
    'Michael Atiyah et al.',
    'The Princeton Companion to Mathematics, VIII.6: Advice to a Young Mathematician',
    'https://cs-giung.github.io/advice-to-a-young-mathematician.pdf',
  ],
  [
    'the-hardware-lottery',
    'Sara Hooker',
    'The Hardware Lottery (2020, arXiv:2009.06489v2)',
    'https://cs-giung.github.io/the-hardware-lottery.pdf',
  ],
]

test('excerpts retain original author and edition, translator, or transcript attribution', () => {
  for (const [slug, author, title, url] of excerptAttributions) {
    const post = getBlogPostData(slug)
    assert.equal(post.type, 'excerpt', slug)
    assert.equal(post.author, author, slug)
    assert(
      post.sources.some((source) => source.title === title && source.url === url),
      slug,
    )
  }
})

test('multi-source excerpts retain original sources in reading order', () => {
  const expected = {
    'not-a-vox-populi-but-a-vox-expertorum': [
      'https://doi.org/10.1038/075450a0',
      'https://doi.org/10.1038/075509e0',
    ],
    'discussion-of-software-2-0': [
      'https://medium.com/@karpathy/software-2-0-a64152b37c35',
      'https://medium.com/@doganulus/i-think-this-post-makes-an-old-mistake-7b26519c0742',
    ],
    'why-mit-stopped-teaching-sicp': [
      'https://web.archive.org/web/20160504164044/http://www.posteriorscience.net/?p=206',
      'https://news.ycombinator.com/item?id=11628080',
    ],
    'the-limitations-of-deep-learning-and-its-future': [
      'https://blog.keras.io/the-limitations-of-deep-learning.html',
      'https://blog.keras.io/the-future-of-deep-learning.html',
    ],
  }
  for (const [slug, urls] of Object.entries(expected)) {
    assert.deepEqual(
      getBlogPostData(slug).sources.map((source) => source.url),
      urls,
      slug,
    )
  }
})
