import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { employeeRequest } from './auth.js'
import { navigate, SpaLink } from './ui.jsx'
import { ErrorMessage } from './CrystalUI.jsx'
import { useDirectory } from './useDirectory.js'

const JOB_ROLES = ['Software Engineer', 'QA Engineer', 'Product Manager']
const TEAMS = ['Engineering', 'QA', 'Product']
const steps = ['Identity', 'Role & Team', 'Accounts', 'Review']

function initialHire() {
  return {
    employee_code: '', full_name: '', work_email: '', start_date: new Date().toLocaleDateString('sv-SE'),
    job_role: JOB_ROLES[0], department_team: TEAMS[0], manager_id: '', github_username: '',
  }
}

function Review({ form, manager, edit }) {
  const sections = [
    ['Identity & employment', [`${form.employee_code} · ${form.full_name}`, form.work_email, `Starts ${form.start_date}`]],
    ['Role & reporting', [`${form.job_role} · ${form.department_team}`, manager ? `Reports to ${manager.full_name}` : 'No manager assigned']],
    ['Connected accounts', [form.github_username ? `GitHub @${form.github_username}` : 'No GitHub username supplied']],
  ]
  return (
    <div className="space-y-3">
      {sections.map(([title, lines], index) => (
        <section key={title} className="crystal-subtle flex items-start justify-between gap-3 rounded-2xl p-4">
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-bold">{title}</h2>
            {lines.map((line, i) => <p key={i} className="text-sub text-sm">{line}</p>)}
          </div>
          <button type="button" className="accent text-sm font-semibold hover:underline"
            aria-label={`Edit ${title}`} onClick={() => edit(index + 1)}>Edit</button>
        </section>
      ))}
    </div>
  )
}

export function HireWizard() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(initialHire)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const directory = useDirectory(step >= 2 ? '?managers_only=true' : null)
  const managers = directory.items?.filter((item) => item.is_manager && item.employment_status !== 'EXITED')
  const manager = managers?.find((item) => item.id === form.manager_id)

  function field(name) {
    return {
      name, value: form[name], className: 'crystal-input field',
      onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    }
  }

  function goTo(next) {
    setError('')
    setStep(next)
    window.scrollTo(0, 0)
  }

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    if (step === 1 && (!form.full_name.trim() || !form.employee_code.trim())) {
      setError('Enter an employee code and full name.')
      return
    }
    if (step >= 2 && form.manager_id && !manager) {
      setError('Select an available manager or choose no manager.')
      return
    }
    if (step < 4) {
      goTo(step + 1)
      return
    }
    setPending(true)
    setError('')
    try {
      const employee = await employeeRequest('', {
        method: 'POST',
        body: {
          ...form,
          employee_code: form.employee_code.trim(),
          full_name: form.full_name.trim(),
          work_email: form.work_email.trim(),
          github_username: form.github_username.trim() || null,
          manager_id: manager?.id || null,
        },
      })
      navigate(`/employees/${employee.id}`, { replace: true })
    } catch (failure) {
      setError(failure.message)
      setPending(false)
    }
  }

  return (
    <section className="crystal-wizard mx-auto max-w-3xl space-y-6 rounded-3xl p-5 sm:p-8">
      <div>
        <p className="eyebrow accent">Step {step} of 4</p>
        <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">New Hire Provisioning Wizard</h1>
        <p className="hint mt-2">
          Register the employee and publish <code className="seq-pill">employee.hired</code> <code className="seq-pill">Seq v1</code> in one transaction.
        </p>
      </div>
      <nav aria-label="New hire steps" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {steps.map((label, index) => {
          const current = step === index + 1
          return (
            <button key={label} type="button" aria-current={current ? 'step' : undefined}
              disabled={pending || index + 1 > step} onClick={() => goTo(index + 1)}
              className={`rounded-xl px-2 py-2.5 text-xs font-bold ${current ? 'surge-cta' : 'crystal-btn-secondary'}`}>
              {index + 1}. {label}
            </button>
          )
        })}
      </nav>
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={pending} className="min-w-0">
          <legend className="sr-only">{steps[step - 1]}</legend>
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label"><span>Employee code</span>
                <input {...field('employee_code')} placeholder="EMP-1001" maxLength={40} required />
              </label>
              <label className="field-label"><span>Start date</span>
                <input {...field('start_date')} type="date" required />
              </label>
              <label className="field-label"><span>Full name</span>
                <input {...field('full_name')} maxLength={160} required />
              </label>
              <label className="field-label"><span>Work email</span>
                <input {...field('work_email')} type="email" maxLength={254} required />
              </label>
            </div>
          )}
          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label"><span>Job role</span>
                <select {...field('job_role')} required>
                  {JOB_ROLES.map((role) => <option key={role}>{role}</option>)}
                </select>
              </label>
              <label className="field-label"><span>Department / team</span>
                <select {...field('department_team')} required>
                  {TEAMS.map((team) => <option key={team}>{team}</option>)}
                </select>
              </label>
              <label className="field-label min-w-0 sm:col-span-2"><span>Reporting manager (optional)</span>
                <select {...field('manager_id')} disabled={!managers}>
                  <option value="">{!managers && !directory.error ? 'Loading managers…' : 'No manager'}</option>
                  {managers?.map((item) => (
                    <option key={item.id} value={item.id}>{item.full_name} · {item.department_team} · {item.employee_code}</option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2"><ErrorMessage message={directory.error} /></div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-4">
              <label className="field-label"><span>GitHub username (optional)</span>
                <input {...field('github_username')} maxLength={39} pattern="[A-Za-z0-9]+(-[A-Za-z0-9]+)*"
                  placeholder="GitHub handle without @" autoCapitalize="none" />
              </label>
              <p className="crystal-subtle hint rounded-2xl p-4">
                The GitHub connector uses this handle for the organization invitation. Workspace access follows the selected job role.
              </p>
            </div>
          )}
          {step === 4 && <Review form={form} manager={manager} edit={goTo} />}
        </fieldset>
        <ErrorMessage message={error} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          {step === 1 ? <SpaLink href="/employees" className="action crystal-btn-secondary">Cancel</SpaLink> : (
            <button type="button" className="action crystal-btn-secondary" onClick={() => goTo(step - 1)} disabled={pending}>
              <ArrowLeft size={16} />Back
            </button>
          )}
          <button type="submit" className="action surge-cta" disabled={pending || (step === 2 && !managers && !directory.error)}>
            {step < 4 ? <>Continue <ArrowRight size={16} /></> : <>{pending ? 'Registering…' : 'Register hire'} <Check size={16} /></>}
          </button>
        </div>
      </form>
    </section>
  )
}
