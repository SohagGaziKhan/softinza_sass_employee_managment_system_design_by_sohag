import test from 'node:test'
import assert from 'node:assert/strict'
import { BOTTOM_NAV, CUSTOMER_MORE, CUSTOMER_SECTIONS } from '../src/data/customerNav.js'

test('customer dashboard has the 11 main sections with unique keys and routes', () => {
  assert.equal(CUSTOMER_SECTIONS.length, 11)
  assert.equal(new Set(CUSTOMER_SECTIONS.map((s) => s.key)).size, 11)
  assert.equal(new Set(CUSTOMER_SECTIONS.map((s) => s.to)).size, 11)
})
test('mobile bottom navigation has exactly the five required items', () => {
  assert.deepEqual(BOTTOM_NAV.map((n) => n.label), ['Dashboard', 'Orders', 'Book Table', 'Menu', 'Home'])
})
test('submenu tab keys are unique per section and extras are reachable', () => {
  for (const s of CUSTOMER_SECTIONS.filter((x) => x.tabs)) assert.equal(new Set(s.tabs.map(([k]) => k)).size, s.tabs.length, s.key)
  assert.ok(CUSTOMER_MORE.some((n) => n.to === '/customer/profile'))
})
