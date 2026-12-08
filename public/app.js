const $ = (selector) => document.querySelector(selector)

function say(text, bad = false) {
  const box = $('#message')
  box.textContent = text
  box.className = bad ? 'bad' : 'ok'
}

function render(seats) {
  const busy = seats.filter((s) => s.student !== null).length
  $('#stats').textContent = `Jami: ${seats.length} · Band: ${busy} · Bo'sh: ${seats.length - busy}`
  $('#count').value = seats.length

  $('#seats').replaceChildren(...seats.map(({ number, student }) => {
    const item = document.createElement('li')
    item.className = student === null ? 'free' : 'busy'

    const desk = document.createElement('button')
    desk.className = 'desk'
    const title = document.createElement('b')
    title.textContent = number
    const name = document.createElement('span')
    name.textContent = student ?? "bo'sh"
    desk.append(title, name)
    desk.onclick = () => {
      if (student !== null) {
        if (confirm(`${number}-joy bo'shatilsinmi?`)) call('PATCH', `/${number}`)
        return
      }
      const input = prompt(`${number}-joyga kim o'tiradi?`)
      if (input !== null) call('POST', `/${number}`, { student: input })
    }

    const remove = document.createElement('button')
    remove.className = 'remove'
    remove.textContent = '×'
    remove.setAttribute('aria-label', `${number}-joyni olib tashlash`)
    remove.onclick = () => call('DELETE', `/${number}`)

    item.append(desk, remove)
    return item
  }))
}

async function call(method, path = '', body = {}) {
  try {
    const response = await fetch(`/api/seats${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body),
    })
    const data = await response.json()
    if (!response.ok) return say(data.error, true)
    render(data)
    say(method === 'GET' ? '' : 'Saqlandi')
  } catch {
    say('Server bilan aloqa yo\'q', true)
  }
}

$('#settings').addEventListener('submit', (event) => {
  event.preventDefault()
  call('PUT', '', { count: Number($('#count').value) })
})

call('GET')
