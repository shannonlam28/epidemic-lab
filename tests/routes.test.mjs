import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pages, readRoute, routeHref } from '../src/navigation/routes.ts'

test('all five pages have distinct refresh-safe hash routes', () => {
  assert.equal(pages.length, 5)
  for (const [page] of pages) {
    const url = new URL(routeHref(page), 'https://example.test/epidemic-lab/')
    assert.equal(url.pathname, '/epidemic-lab/')
    assert.equal(readRoute(url.hash).page, page)
  }
  assert.equal(readRoute('').page, 'workspace')
  assert.equal(readRoute('#/unknown').page, 'workspace')
  assert.equal(readRoute('#experiment').page, 'experiment')
})

test('lesson and save routes keep their intended destinations', () => {
  assert.deepEqual(readRoute(routeHref('learn', 'chance')), { page: 'learn', detail: 'chance' })
  assert.deepEqual(readRoute(routeHref('compare', 'timing')), { page: 'compare', detail: 'timing' })
  assert.deepEqual(readRoute(routeHref('workspace', 'save')), { page: 'workspace', detail: 'save' })
  assert.equal(readRoute('#/learn/%ZZ').detail, undefined)
})
