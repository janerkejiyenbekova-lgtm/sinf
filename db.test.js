import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStore } from './db.js'

const store = () => createStore(':memory:')

test('ko\'paytirilsa yangi joylar qo\'shiladi', () => {
  assert.equal(store().setCount(15).length, 15)
})

test('kamaytirilsa faqat bo\'sh joylar o\'chadi', () => {
  const s = store()
  s.book(12, 'Ali')
  const seats = s.setCount(3)
  assert.deepEqual(seats.map((x) => x.number), [1, 2, 12])
  assert.equal(seats.at(-1).student, 'Ali')
})

test('band joylardan kam songa tushirib bo\'lmaydi', () => {
  const s = store()
  s.book(1, 'Ali')
  s.book(2, 'Vali')
  assert.throws(() => s.setCount(1), /band/)
  assert.equal(s.list().length, 12)
})

test('band joyni o\'chirib bo\'lmaydi', () => {
  const s = store()
  s.book(5, 'Ali')
  assert.throws(() => s.remove(5), /band/)
  assert.equal(s.list().length, 12)
})

test('noto\'g\'ri son rad etiladi', () => {
  for (const bad of [0, -1, 61, 2.5, 'ikki']) assert.throws(() => store().setCount(bad))
})
