import assert from 'node:assert/strict'
import test from 'node:test'
import { drawerImages } from '../../lib/drawer-data.ts'

function image(hash) {
  const entry = drawerImages.find((item) => item.src.endsWith(`-${hash}.webp`))
  assert(entry, hash)
  return entry
}

test('Drawer distinguishes a representative display year from uncertain source dating', () => {
  const edison = image('13c1acd5')
  assert.equal(edison.year, 1878)
  assert.match(edison.title, /around 1877–1878/)
})

test('Drawer retains reviewed creator, license, and source attribution', () => {
  for (const [hash, credit, source] of [
    [
      'ce62a2e5',
      'Marek Holzman · CC BY 4.0',
      'https://commons.wikimedia.org/wiki/File:Paul_Dirac_and_Richard_Feynman_at_Jab%C5%82onna_1962.png',
    ],
    [
      '7bc2a7a6',
      'Billy or Grace Tao · CC BY-SA 2.0',
      'https://commons.wikimedia.org/wiki/File:Paul_Erdos_with_Terence_Tao.jpg',
    ],
    [
      'ed14b0c9',
      'Janiara1 (image) · Linus Torvalds (text) · CC BY-SA 4.0',
      'https://commons.wikimedia.org/wiki/File:Linus_eka_email.png',
    ],
    [
      'e329cc2e',
      'Joe Melena · © Apple Computer, Inc. · CHM',
      'https://www.computerhistory.org/revolution/personal-computers/17/300/1052',
    ],
  ]) {
    const entry = image(hash)
    assert.equal(entry.credit, credit, entry.src)
    assert.equal(entry.source, source, entry.src)
  }
})
