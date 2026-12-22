import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createServer } from 'vite'
const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://localhost:5173/employees/new' })
for (const key of ['window','document','HTMLElement','HTMLInputElement','HTMLSelectElement','Event','MouseEvent','sessionStorage','localStorage']) globalThis[key] = key === 'window' ? dom.window : dom.window[key]
globalThis.IS_REACT_ACT_ENVIRONMENT = true
window.scrollTo = () => {}
sessionStorage.setItem('elh-dev-session','synthetic-test-token')
const requests = []
globalThis.fetch = async (url, options) => {
  requests.push([String(url),options.method])
  assert.equal(String(url), 'http://localhost:8000/api/employees?managers_only=true')
  assert.equal(options.method,'GET')
  return Response.json({ items: [
    {id:'active-manager',is_manager:true,employment_status:'ACTIVE',full_name:'Active Manager',department_team:'Engineering',employee_code:'MGR-T01'},
    {id:'exited-manager',is_manager:true,employment_status:'EXITED',full_name:'Exited Manager',department_team:'QA',employee_code:'MGR-T02'},
    {id:'non-manager',is_manager:false,employment_status:'ACTIVE',full_name:'Not a Manager',department_team:'Product',employee_code:'EMP-T01'}
  ], next_cursor:null })
}
const React = await import('react')
const { createRoot } = await import('react-dom/client')
const server = await createServer({ optimizeDeps: { noDiscovery:true, include:[] }, server:{ middlewareMode:true, hmr:false, watch:null }, appType:'custom' })
const { HireWizard } = await server.ssrLoadModule('/src/HireWizard.jsx')
const root = createRoot(document.getElementById('root'))
try {
  await React.act(async () => root.render(React.createElement(HireWizard)))
  const seq = Array.from(document.querySelectorAll('code.seq-pill')).find(e => e.textContent === 'Seq v1')
  assert.ok(seq,'Seq v1 is rendered in a code badge')
  assert.ok(!document.querySelector('.hint').textContent.includes('`'),'No literal Markdown backticks')
  console.log('PASS BUG-003: Seq v1 styled code badge, no raw backticks')
  for (const [name,value] of [['employee_code','QA-COMPONENT'],['full_name','Component Test'],['work_email','component@example.test']]) {
    await React.act(async () => {
      const input = document.querySelector('input[name="'+name+'"]')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value)
      input.dispatchEvent(new Event('input',{bubbles:true}))
      input.dispatchEvent(new Event('change',{bubbles:true}))
    })
  }
  await React.act(async () => document.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})))
  assert.equal(document.querySelector('.eyebrow').textContent,'Step 2 of 4')
  const job = document.querySelector('select[name="job_role"]')
  const team = document.querySelector('select[name="department_team"]')
  assert.ok(job && team)
  assert.deepEqual(Array.from(job.options).map(x=>x.value),['Software Engineer','QA Engineer','Product Manager'])
  assert.deepEqual(Array.from(team.options).map(x=>x.value),['Engineering','QA','Product'])
  assert.equal(document.querySelector('input[name="job_role"], input[name="department_team"], datalist'),null)
  job.value='sofware enginner'
  assert.equal(job.value,'')
  assert.equal(job.checkValidity(),false)
  console.log('PASS BUG-002: role/team native required selects; allowed mapping options only; invalid value cannot pass native form validation')
  const manager = document.querySelector('select[name="manager_id"]')
  assert.deepEqual(Array.from(manager.options).map(x=>x.value),['','active-manager'])
  assert.deepEqual(requests,[['http://localhost:8000/api/employees?managers_only=true','GET']])
  console.log('PASS BUG-004: component requests managers_only and excludes exited manager and regular employee')
  console.log('3 component regression checks passed; no external calls or hire submitted')
} finally {
  await React.act(async()=>root.unmount())
  await server.close()
  dom.window.close()
}
