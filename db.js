import { DatabaseSync } from 'node:sqlite'

export const MAX_SEATS = 60

export class SeatError extends Error {}

export function createStore(file = 'sinfxona.db') {
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS seats (
    number  INTEGER PRIMARY KEY,
    student TEXT
  )`)

  const list = () => db.prepare('SELECT number, student FROM seats ORDER BY number').all()
  const find = (number) => {
    const seat = db.prepare('SELECT number, student FROM seats WHERE number = ?').get(number)
    if (!seat) throw new SeatError('Bunday joy yo\'q')
    return seat
  }

  
  const add = (amount) => {
    const insert = db.prepare('INSERT INTO seats (number) VALUES (?)')
    let last = db.prepare('SELECT COALESCE(MAX(number), 0) AS n FROM seats').get().n
    for (let i = 0; i < amount; i++) insert.run(++last)
  }

  const setCount = (count) => {
    if (!Number.isInteger(count) || count < 1 || count > MAX_SEATS) {
      throw new SeatError(`Joylar soni 1 dan ${MAX_SEATS} gacha butun son bo'lsin`)
    }
    const seats = list()
    const busy = seats.filter((s) => s.student !== null).length
    if (count < busy) {
      throw new SeatError(`${busy} ta joy band. Band joyni olib tashlab bo'lmaydi — avval joyni bo'shating`)
    }

    if (count > seats.length) {
      add(count - seats.length)
    } else if (count < seats.length) {
      // Faqat bo'sh joylar o'chadi, eng katta raqamlisidan boshlab
      db.prepare(`DELETE FROM seats WHERE number IN (
        SELECT number FROM seats WHERE student IS NULL ORDER BY number DESC LIMIT ?
      )`).run(seats.length - count)
    }
    return list()
  }

  const remove = (number) => {
    if (find(number).student !== null) {
      throw new SeatError(`${number}-joy band, uni olib tashlab bo'lmaydi`)
    }
    db.prepare('DELETE FROM seats WHERE number = ? AND student IS NULL').run(number)
    return list()
  }

  const book = (number, student) => {
    const name = String(student ?? '').trim().slice(0, 30)
    if (!name) throw new SeatError('O\'quvchi ismini yozing')
    if (find(number).student !== null) throw new SeatError(`${number}-joy allaqachon band`)
    db.prepare('UPDATE seats SET student = ? WHERE number = ?').run(name, number)
    return list()
  }

  const free = (number) => {
    find(number)
    db.prepare('UPDATE seats SET student = NULL WHERE number = ?').run(number)
    return list()
  }

  if (list().length === 0) add(12)

  return { list, setCount, remove, book, free }
}
