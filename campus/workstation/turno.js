const $ = s => document.querySelector(s)
const key = 'secure-t.guard.v1'
let cases, current, remote = false, writable = true
let progress = {}
try {
  const local = JSON.parse(localStorage.getItem(key) || '{}')
  if (local && typeof local === 'object' && !Array.isArray(local)) progress = local
} catch { writable = false }
const total = () => cases.filter(c => progress[c.id]?.passed).length
function update() {
  $('#count').textContent = total() + ' / ' + cases.length + ' resueltos'
  $('nav').replaceChildren(...cases.map(c => {
    const b = document.createElement('button')
    b.textContent = (progress[c.id]?.passed ? '✓ ' : '0' + c.id + '   ') + c.app
    if (c === current) b.setAttribute('aria-current','step')
    b.onclick = () => openCase(c,true)
    return b
  }))
  const b = $('nav [aria-current]')
  $('nav').scrollLeft = b.offsetLeft - $('nav').offsetLeft
  $('#save').hidden = false
  $('#status').textContent = 'EXP. 0' + current.id + ' / ' + current.app + ' · ' +
    (remote ? 'Evaluación en servidor' : 'Práctica local') + (writable ? ' · Progreso en este dispositivo' : ' · Sin guardado')
}
function openCase(c,focus) {
  current = c
  update()
  $('h2').textContent = c.title
  $('#question').textContent = c.question
  $('#lesson').textContent = c.lesson
  $('details').open = false
  $('section').hidden = true
  $('form').hidden = false
  $('#check').disabled = false
  for (const name of ['records','options']) {
    const box = $('#'+name)
    box.querySelectorAll('label').forEach(l => l.remove())
    c[name].forEach((value,i) => {
      const l = document.createElement('label')
      const radio = Object.assign(document.createElement('input'),{type:'radio',name,value:i,required:true})
      l.append(radio,value)
      box.append(l)
    })
  }
  if (focus) $('h2').focus()
}
$('form').onsubmit = async event => {
  event.preventDefault()
  const c = current
  const data = new FormData(event.target)
  const evidence = Number(data.get('records')), action = Number(data.get('options'))
  $('#check').disabled = true
  let result
  try {
    const r = await fetch('/api/guard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:c.id,evidence,action}),signal:AbortSignal.timeout(3000)})
    if (!r.ok) throw Error()
    result = await r.json()
    if (typeof result.proof !== 'boolean' || typeof result.decision !== 'boolean') throw Error()
    remote = true
  } catch {
    remote = false
    result = {proof:evidence === c.evidence, decision:action === c.action}
  }
  if (current !== c) return
  const passed = result.proof && result.decision
  progress[c.id] = {passed:passed || !!progress[c.id]?.passed, attempts:(Number(progress[c.id]?.attempts)||0)+1}
  try { localStorage.setItem(key,JSON.stringify(progress)) } catch { writable = false }
  update()
  $('form').hidden = true
  $('section').hidden = false
  $('h3').textContent = passed ? (total() === cases.length ? 'Turno completado' : 'Caso resuelto') :
    [!result.proof && 'Revisa la prueba',!result.decision && 'Revisa la actuación'].filter(Boolean).join(' · ')
  $('#why').textContent = c.why + ' Solución: ' + c.options[c.action] + '.'
  $('#course').href = '../cursos/'+c.course+'/index.html'
  const next = cases.find(item => !progress[item.id]?.passed)
  $('#next').textContent = !passed ? 'Reintentar' : next ? 'Siguiente caso →' : 'Descargar parte ↓'
  $('#next').onclick = () => !passed ? openCase(c,true) : next ? openCase(next,true) : $('#save').click()
  $('section').focus()
}
$('#save').onclick = () => {
  const report = cases.map(c => [c.title,progress[c.id]?.passed ? 'Resuelto' : 'Pendiente','Intentos: '+(progress[c.id]?.attempts || 0)].join(' · '))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['Secure T / Práctica sin acreditación\n',report.join('\n')],{type:'text/plain;charset=utf-8'}))
  a.download = 'turno-secure-t.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
try {
  cases = await (await fetch('turno.json')).json()
  openCase(cases.find(c=>!progress[c.id]?.passed) || cases[0],false)
} catch { $('#status').textContent = 'No se pudo abrir el turno. Recarga la página para volver a intentarlo.' }