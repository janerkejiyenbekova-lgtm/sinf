import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { createStore, SeatError } from './db.js'

const store = createStore()
const files = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript'],
}

const send = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

const readBody = async (req) => {
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (text.length > 1000) throw new SeatError('So\'rov juda katta')
  }
  try {
    return JSON.parse(text || '{}') ?? {}
  } catch {
    throw new SeatError('Noto\'g\'ri so\'rov')
  }
}

createServer(async (req, res) => {
  try {
    const { method, url } = req
    if (method === 'GET' && files[url]) {
      const [name, type] = files[url]
      res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` })
      return res.end(await readFile(new URL(`./public/${name}`, import.meta.url)))
    }
    if (method === 'GET' && url === '/api/seats') return send(res, 200, store.list())

    // Boshqa saytdan yuborilgan so'rovlarni qabul qilmaymiz
    if (method !== 'GET' && !req.headers['content-type']?.startsWith('application/json')) {
      return send(res, 415, { error: 'JSON kerak' })
    }
    if (method === 'PUT' && url === '/api/seats') {
      return send(res, 200, store.setCount((await readBody(req)).count))
    }

    const match = url.match(/^\/api\/seats\/(\d+)$/)
    if (match) {
      const number = Number(match[1])
      if (method === 'DELETE') return send(res, 200, store.remove(number))
      if (method === 'POST') return send(res, 200, store.book(number, (await readBody(req)).student))
      if (method === 'PATCH') return send(res, 200, store.free(number))
    }
    send(res, 404, { error: 'Topilmadi' })
  } catch (error) {
    if (error instanceof SeatError) return send(res, 400, { error: error.message })
    console.error(error)
    send(res, 500, { error: 'Serverda xato' })
  }
}).listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`))
