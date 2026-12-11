import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Boxes, QrCode, RotateCcw, Send, UserRound } from 'lucide-react';
import { defects, shifts } from './report-fields.js';
import { api, message, useQuery } from './api.js';
import { Field, Heading, Loading, Modal, Notice, Section, Select } from './ui.jsx';

const initial = () => ({
  startedAt: new Date().toISOString(),
  shift: '', rejectionArea: '', productionArea: '', partName: '', producedQuantity: '',
  defects: Object.fromEntries(defects.map(([key]) => [key, 0])),
});
const quantityProps = { type: 'number', inputMode: 'numeric', min: 0, max: Number.MAX_SAFE_INTEGER, step: 1 };
function requestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [id.slice(0,8),id.slice(8,12),id.slice(12,16),id.slice(16,20),id.slice(20)].join('-');
}
export default function Entry({ user }) {
  const areas = useQuery('/master-data/rejection-areas');
  const machines = useQuery('/master-data/production-areas');
  const parts = useQuery('/master-data/parts');
  const [form, setForm] = useState(initial);
  const [partSearch, setPartSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const pending = useRef(null);
  const lock = useRef(false);
  const total = Object.values(form.defects).reduce((sum, value) => sum + (Number(value) || 0), 0);
  const change = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const names = query => query.data?.map(option => option.name);
  const partQuery = partSearch.trim().toLowerCase();
  const visibleParts = names(parts)?.filter(name => name === form.partName || name.toLowerCase().includes(partQuery)) ?? [];
  const configured = [areas, machines, parts].every(query => query.data?.length);
  const finishReset = () => { setForm(initial()); setPartSearch(''); setDialog(null); setError(''); setSaved(''); pending.current = null; };
  async function submit() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setSaved('');
    const payload = { ...form, producedQuantity: Number(form.producedQuantity),
      defects: Object.fromEntries(defects.map(([key]) => [key, Number(form.defects[key])])) };
    const signature = JSON.stringify(payload);
    if (pending.current?.signature !== signature) pending.current = { signature, id: requestId() };
    try {
      const { data } = await api.post('/rejections', { ...payload, requestId: pending.current.id });
      finishReset();
      setSaved(data.submissionId);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (error) { setError(message(error)); setDialog(null); }
    finally { lock.current = false; setBusy(false); }
  }
  const listError = areas.error || machines.error || parts.error;
  return <><Heading title="New Rejection Report" description="Enter production information and record defect quantities for your shift."/>
    {saved && <Notice success>Report saved. Submission ID {saved}</Notice>}
    {listError && <Notice>{listError}</Notice>}
    {[areas, machines, parts].some(query => query.loading) && <Loading/>}
    {!configured && !listError && [areas,machines,parts].every(query => query.data) && <Notice>Ask an admin to configure rejection areas, production areas, and parts in Master Data.</Notice>}
    <form className="entry-form grid gap-4 sm:gap-5" onSubmit={event => {
      event.preventDefault(); setError('');
      if (!parts.data?.some(part => part.name === form.partName)) { setError('Choose a configured Part Name.'); return; }
      if (!Number.isSafeInteger(total)) { setError('The total rejection quantity exceeds the supported range.'); return; }
      setDialog('confirm');
    }}>
      <Section title="Employee Information" icon={UserRound}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name of insp"><input value={user.name} readOnly/></Field>
          <Field label="Your Shift?"><Select options={shifts} value={form.shift} onChange={e => change('shift', e.target.value)} required/></Field>
        </div>
      </Section>
      <Section title="Production Information" icon={Boxes}>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Area of Rejection"><Select options={names(areas)} value={form.rejectionArea} onChange={e => change('rejectionArea', e.target.value)} required/></Field>
          <Field label="Which Area of Production?"><Select options={names(machines)} value={form.productionArea} onChange={e => change('productionArea', e.target.value)} required/></Field>
          <div className="grid min-w-0 gap-2">
            <Field label="Search parts"><input type="search" placeholder="Filter by part name" value={partSearch}
              onChange={e => setPartSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}/></Field>
            <div className="grid gap-2 min-[360px]:flex min-[360px]:items-end">
              <div className="grow min-w-0">
                <Field label="Part Name"><Select options={visibleParts}
                  placeholder={partQuery && !visibleParts.length ? 'No matching parts' : 'Select a part'}
                  value={form.partName} onChange={e => change('partName', e.target.value)} required/></Field>
              </div>
              {parts.data?.some(part => part.qr) && <button type="button" className="button secondary" onClick={() => setDialog('scan')}><QrCode size={16}/>Scan QR</button>}
            </div>
          </div>
          <Field label="Produced Quantity (Nos.)"><input {...quantityProps} required placeholder="Enter quantity" value={form.producedQuantity} onChange={e => change('producedQuantity', e.target.value)}/></Field>
        </div>
      </Section>
      <Section title="Defect Details" icon={AlertTriangle}>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-3 sm:gap-x-4 gap-y-4 items-end">{defects.map(([key,label]) =>
          <Field key={key} label={'How many ' + label + '?'}><input {...quantityProps} value={form.defects[key]} onFocus={e => e.target.select()}
            onBlur={() => { if (form.defects[key] === '') setForm(old => ({ ...old, defects: { ...old.defects, [key]: 0 } })); }}
            onChange={e => setForm(old => ({ ...old, defects: { ...old.defects, [key]: e.target.value } }))}/></Field>)}</div>
      </Section>
      <div className="entry-actions sticky bottom-0 bg-slate-100/95 pt-2">
        {error && <Notice>{error}</Notice>}
        <div className="panel p-3 sm:p-4 grid sm:flex sm:flex-wrap items-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex items-center justify-between gap-2 sm:block"><p className="text-sm font-semibold">Total Rejection Quantity?</p><output className="text-xl sm:text-2xl font-bold text-accent" aria-live="polite">{total.toLocaleString()}</output></div>
          <div className="grid grid-cols-2 sm:flex gap-2"><button type="button" className="button secondary" onClick={() => setDialog('reset')}><RotateCcw size={16}/>Reset Form</button>
            <button className="button primary" disabled={!configured || busy}><Send size={16}/>Submit Report</button></div>
        </div>
      </div>
    </form>
    {dialog === 'confirm' && <Modal title="Submit rejection report?" close={() => { if (!busy) setDialog(null); }}>
      <p className="mb-5 text-sm text-slate-600">Submit {form.producedQuantity} produced and {total} rejected for {form.partName} on {form.shift}?</p>
      <div className="flex flex-wrap justify-end gap-2"><button className="button secondary" disabled={busy} onClick={() => setDialog(null)}>Cancel</button>
        <button className="button primary" disabled={busy} onClick={submit}>{busy ? 'Saving…' : 'Confirm submission'}</button></div>
    </Modal>}
    {dialog === 'reset' && <Modal title="Reset this report?" close={() => setDialog(null)}>
      <p className="mb-5 text-sm text-slate-600">This clears the current form.</p>
      <div className="flex justify-end gap-2"><button className="button secondary" onClick={() => setDialog(null)}>Cancel</button>
        <button className="button primary" onClick={finishReset}>Reset Form</button></div>
    </Modal>}
    {dialog === 'scan' && <Modal title="Scan Part QR Code" close={() => setDialog(null)}>
      <Scanner onScan={value => {
        const part = parts.data.find(item => item.qr && item.qr === value.trim());
        if (!part) return false;
        change('partName', part.name); setPartSearch(''); setDialog(null); return true;
      }}/>
    </Modal>}
  </>;
}
function Scanner({ onScan }) {
  const video = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let stopped = false, controls;
    const preview = video.current;
    async function start() {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        if (stopped) return;
        controls = await new BrowserQRCodeReader().decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, preview,
          (result, scanError, scanner) => {
            if (stopped || !result) return;
            if (onScan(result.getText())) scanner.stop();
            else setError('This QR code is not mapped to a part.');
          });
        if (stopped) controls.stop();
      } catch { if (!stopped) setError('Camera unavailable. Allow camera access on HTTPS or localhost, or select a part manually.'); }
    }
    start();
    return () => { stopped = true; controls?.stop(); };
  }, [onScan]);
  return <>{error && <Notice>{error}</Notice>}<video ref={video} className="w-full rounded-xl bg-slate-900" muted playsInline/></>;
}
