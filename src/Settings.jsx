import { useState } from 'react';
import { Database, Users } from 'lucide-react';
import { masterLists } from './report-fields.js';
import { api, message, useQuery } from './api.js';
import { Field, Heading, Loading, Notice, Section } from './ui.jsx';

export default function Settings() {
  return <><Heading title="Master Data" description="Manage shop-floor dropdown options, part QR codes, and inspector accounts."/>
    <div className="grid gap-5 xl:grid-cols-3">{masterLists.map(([key,label]) => <MasterList key={key} list={key} label={label}/>)}
      <div className="xl:col-span-3"><Employees/></div></div>
  </>;
}
function MasterList({ list, label }) {
  const url = '/master-data/' + list;
  const { data, error } = useQuery(url);
  const [value, setValue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const parts = list === 'parts';
  async function submit(event) {
    event.preventDefault(); setBusy(true);
    try {
      const options = event.currentTarget.elements.options.value.split(/\r?\n/).filter(row => row.trim()).map(row => {
        const separator = parts ? row.indexOf('\t') : -1;
        return separator < 0 ? { name: row } : { name: row.slice(0, separator), qr: row.slice(separator + 1) };
      });
      const { data } = await api.put(url, options);
      setValue(asText(data)); setResult({ text: 'Options saved.', success: true });
    } catch (error) { setResult({ text: message(error) }); }
    finally { setBusy(false); }
  }
  return <Section title={label} icon={Database}>
    {error && <Notice>{error}</Notice>}
    {result && <Notice success={result.success}>{result.text}</Notice>}
    {data && <form onSubmit={submit} className="grid gap-3">
      <Field label="Options"><textarea name="options" rows="7" aria-describedby={list + '-help'} value={value ?? asText(data)} onChange={e => setValue(e.target.value)}/></Field>
      <p id={list + '-help'} className="text-xs text-slate-600">{parts ? 'One part per line. To map a QR code, paste a tab between the part name and the QR text.' : 'Enter one option per line.'}</p>
      <button className="button primary justify-self-start" disabled={busy}>Save options</button>
    </form>}
    {!data && !error && <Loading/>}
  </Section>;
}
const asText = options => options.map(({ name, qr }) => qr ? name + '\t' + qr : name).join('\n');
function Employees() {
  const [version, refresh] = useState(0);
  const { data, error } = useQuery('/admin/employees', { version });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  async function save(event, id) {
    event.preventDefault(); setBusy(true);
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      if (id) await api.patch('/admin/employees/' + id, values);
      else { await api.post('/admin/employees', values); form.reset(); }
      setResult({ text: 'Employee saved.', success: true }); refresh(version + 1);
    } catch (error) { setResult({ text: message(error) }); }
    finally { setBusy(false); }
  }
  return <Section title="Employee Accounts" icon={Users}>
    {error && <Notice>{error}</Notice>}
    {result && <Notice success={result.success}>{result.text}</Notice>}
    <form className="grid sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto] gap-3 items-end mb-5" onSubmit={save}>
      <Field label="Employee ID"><input name="employeeCode" required maxLength={64}/></Field>
      <Field label="Name of Inspector"><input name="name" required maxLength={160}/></Field>
      <Field label="Email"><input name="email" type="email" required/></Field>
      <Field label="Initial password"><input name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password"/></Field>
      <button className="button primary" disabled={busy}>Add employee</button>
    </form>
    {!data && !error && <Loading/>}
    {data?.map(employee => <form className="grid sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-3 border-t border-slate-200 py-3" key={employee.id} onSubmit={event => save(event, employee.id)}>
      <Field label="Employee ID"><input name="employeeCode" defaultValue={employee.employeeCode ?? ''} required maxLength={64}/></Field>
      <Field label="Name of Inspector"><input name="name" defaultValue={employee.name} required maxLength={160}/></Field>
      <Field label="Email"><input value={employee.email} readOnly/></Field>
      <button className="button secondary" disabled={busy}>Save employee</button>
    </form>)}
  </Section>;
}
