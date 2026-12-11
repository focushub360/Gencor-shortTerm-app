import { lazy, Suspense, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, ArrowRight, Boxes, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Download, Filter, Percent, Search, TriangleAlert, Users } from 'lucide-react';
import { columns, reportCell, shifts } from './report-fields.js';
import { api, message, useQuery } from './api.js';
import { Empty, Field, Heading, Loading, Modal, Notice, Select } from './ui.jsx';
const Charts = lazy(() => import('./Charts.jsx'));

const fields = [
  ['inspectorName', 'Employee / Inspector Name'], ['shift', 'Shift'], ['rejectionArea', 'Area of Rejection'],
  ['productionArea', 'Production Area / Machine'], ['partName', 'Part Name'],
];
const filters = ['from', 'to', ...fields.map(([key]) => key), 'search'];
function Filters({ employee = false, children }) {
  const [params, setParams] = useSearchParams();
  const [expanded, setExpanded] = useState(false);
  const filterKey = filters.map(key => params.get(key) || '').join('\u0000');
  return <FilterForm key={filterKey} params={params} setParams={setParams} employee={employee}
    expanded={expanded} setExpanded={setExpanded}>{children}</FilterForm>;
}
function FilterForm({ params, setParams, employee, expanded, setExpanded, children }) {
  const { data, error } = useQuery(employee ? '/master-data/shifts' : '/admin/filter-options', undefined, !employee);
  const count = filters.filter(key => params.get(key)).length;
  function apply(event) {
    event.preventDefault();
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (value.trim()) next.set(key, value.trim());
      else next.delete(key);
    }
    setExpanded(false);
    setParams(next);
  }
  return <form className="panel p-3 sm:p-5 mb-5" onSubmit={apply}>
    <div className="flex flex-wrap items-center justify-between gap-2 sm:mb-4">
      <div className="hidden sm:flex items-center gap-3"><span className="section-icon"><Filter size={18}/></span><h2>Filters</h2></div>
      <button type="button" className="mobile-filter-toggle button secondary" aria-expanded={expanded} aria-controls="report-filters"
        onClick={() => setExpanded(!expanded)}><Filter size={16}/>Filters{count > 0 && <span>({count})</span>}<ChevronDown size={16} className={expanded ? 'rotate-180' : ''}/></button>
      {children}
    </div>
    <div id="report-filters" className={expanded ? 'mt-3 sm:mt-0' : 'hidden sm:block'}>
    {error && !employee && <Notice>{error}</Notice>}
    <div className="mb-4">
      <Field label="Search submissions">
        <div className="report-search">
          <Search size={18} aria-hidden="true"/>
          <input type="search" name="search" placeholder="Employee ID, name, machine…"
            aria-describedby="report-search-help" maxLength={160} defaultValue={params.get('search') || ''}/>
        </div>
      </Field>
      <p id="report-search-help" className="mt-1.5 text-xs text-slate-600">Also matches submission ID, part, shift, rejection area, and email.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Field label="From Date"><input aria-label="From Date" type="date" name="from" defaultValue={params.get('from') || ''}/></Field>
      <Field label="To Date"><input aria-label="To Date" type="date" name="to" defaultValue={params.get('to') || ''}/></Field>
      {!employee && fields.map(([key,label]) => {
        const current = params.get(key) || '';
        const options = [...new Set([...(key === 'shift' ? shifts : data?.[key] ?? []), ...(current ? [current] : [])])];
        return <Field key={key} label={label}><Select name={key} defaultValue={current} placeholder="All" options={options}/></Field>;
      })}
    </div>
    <div className="flex flex-wrap gap-2 mt-4"><button className="button primary">Apply Filters</button>
      <button type="button" className="button secondary" onClick={event => { event.currentTarget.form.reset(); setParams({}); }}>Reset Filters</button></div>
    </div>
  </form>;
}
const summaryFields = [
  ['submissions','Total Submissions',ClipboardList,'bg-blue-50 text-blue-700'],
  ['produced','Total Produced Quantity',Boxes,'bg-indigo-50 text-indigo-700'],
  ['rejected','Total Rejection Quantity',TriangleAlert,'bg-amber-50 text-amber-800'],
  ['percentage','Overall Rejection Percentage',Percent,'bg-violet-50 text-violet-700'],
  ['employees','Total Employees Reporting',Users,'bg-emerald-50 text-emerald-700'],
];
export function Dashboard() {
  const [params] = useSearchParams();
  const query = useQuery('/admin/dashboard', Object.fromEntries(params), true);
  return <><Heading title="Rejection Dashboard" description="Track production output, rejection quantities, and defect trends.">
    <Link className="button secondary" to={{ pathname: '/admin/reports', search: params.toString() }}>View reports <ArrowRight size={16}/></Link>
  </Heading><Filters/>
    {query.error && <Notice>{query.error}</Notice>}
    {query.loading && <Loading/>}
    {query.data && <>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 mb-5">{summaryFields.map(([key,label,Icon,tint]) =>
        <div key={key} className="panel p-3 sm:p-4"><span className={'grid size-9 place-items-center rounded-lg mb-3 ' + tint}><Icon size={18}/></span>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">{label}</p>
          <p className="mt-1 break-words text-xl sm:text-3xl tracking-tight font-bold">{key === 'percentage' ? query.data.summary[key].toFixed(2) + '%' : query.data.summary[key].toLocaleString()}</p>
        </div>)}</div>
      <Suspense fallback={<Loading/>}><Charts charts={query.data.charts}/></Suspense>
    </>}
  </>;
}

export function Reports({ employee = false }) {
  const [params, setParams] = useSearchParams();
  const [record, setRecord] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const query = useQuery(employee ? '/rejections/my-records' : '/admin/rejections', Object.fromEntries(params), !employee);
  async function exportExcel() {
    setExporting(true); setExportError('');
    try {
      const { data } = await api.get('/admin/rejections/export', { params: Object.fromEntries(params), responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url; link.download = 'rejection-report.xlsx'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      const body = error.response?.data;
      let details;
      try { if (body instanceof Blob) details = JSON.parse(await body.text()).message; } catch { /* use default message */ }
      setExportError(details || message(error));
    } finally { setExporting(false); }
  }
  function update(key, value) {
    const next = new URLSearchParams(params);
    next.set(key, value);
    if (key !== 'page') next.delete('page');
    setParams(next);
  }
  return <><Heading title={employee ? 'My Records' : 'Rejection Reports'} description={employee ? 'Review your submitted rejection reports by date.' : 'Search, review, and export manufacturing rejection submissions.'}/>
    <Filters employee={employee}>{!employee && <button type="button" className="button secondary" disabled={exporting} onClick={exportExcel}><Download size={16}/>{exporting ? 'Exporting…' : 'Export Excel'}</button>}</Filters>
    {exportError && <Notice>{exportError}</Notice>}
    {query.error && <Notice>{query.error}</Notice>}
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div className="flex flex-wrap gap-2 items-center"><CalendarDays size={18} className="text-accent"/><h2>Submission History</h2>{query.data && <span className="text-sm text-slate-600">· {query.data.total.toLocaleString()} records</span>}</div>
        <div className="report-sort flex w-full sm:w-auto items-center gap-2"><label className="sr-only" htmlFor="sort">Sort records</label><Select id="sort" placeholder={null} value={params.get('sort') || 'date'} onChange={e => update('sort', e.target.value)}>
          <option value="date">Submission date</option><option value="submissionId">Submission ID</option>
        </Select><button className="button secondary px-2" title="Reverse sort order" aria-label={'Reverse sort order (currently ' + (params.get('direction') === 'asc' ? 'ascending' : 'descending') + ')'} onClick={() => update('direction', params.get('direction') === 'asc' ? 'desc' : 'asc')}><ArrowDownUp size={16}/></button></div>
      </div>
      {query.loading && <Loading/>}
      {query.data && (query.data.records.length ? <>
        <ul className="grid gap-3 px-3 sm:px-4 md:hidden" aria-label="Rejection submissions">
          {query.data.records.map(row => <li key={row._id}>
            <button type="button" className="w-full rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => setRecord(row)}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><span className="block break-words font-bold">{row.partName}</span>
                  <span className="block break-words text-sm text-slate-600">{row.inspectorName} · {row.shift}</span>
                  {row.employeeCode && <span className="block break-words text-sm text-slate-600">Employee ID {row.employeeCode}</span>}</div>
                <ChevronRight size={18} className="mt-1 shrink-0 text-accent" aria-hidden="true"/>
              </div>
              <span className="mt-1 block break-words text-sm text-slate-600">{row.productionArea} · {row.completionTime || row.date}</span>
              <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <span>Produced <strong>{row.producedQuantity.toLocaleString()}</strong></span>
                <span>Rejected <strong className="text-accent">{row.totalRejectionQuantity.toLocaleString()}</strong></span>
              </span>
            </button>
          </li>)}
        </ul>
        <div className="hidden overflow-x-auto md:block" tabIndex={0} role="region" aria-label="Rejection report table">
          <table><thead><tr>{columns.map(([key,label]) => <th key={key} scope="col" className="report-column">{label}</th>)}</tr></thead>
            <tbody>{query.data.records.map(row => <tr key={row._id}>{columns.map(([key]) => <td key={key}>
              {key === 'submissionId' ? <button title={row.submissionId} className="text-accent font-semibold hover:underline" onClick={() => setRecord(row)}>{row.submissionId.slice(0,17)}…</button> : reportCell(row,key)}
            </td>)}</tr>)}</tbody></table>
        </div>
        <div className="p-4 flex items-center justify-between text-sm gap-3"><span>Page {query.data.page} of {query.data.pages}</span><div className="flex gap-2">
          <button className="button secondary px-2" disabled={query.data.page <= 1} onClick={() => update('page', query.data.page - 1)} aria-label="Previous page"><ChevronLeft size={18}/></button>
          <button className="button secondary px-2" disabled={query.data.page >= query.data.pages} onClick={() => update('page', query.data.page + 1)} aria-label="Next page"><ChevronRight size={18}/></button>
        </div></div>
      </> : <Empty>No submissions match the current filters.</Empty>)}
    </section>
    {record && <Modal title="Submission Details" close={() => setRecord(null)}><dl className="grid sm:grid-cols-2 gap-3">
      {columns.map(([key,label]) => <div className="rounded-lg bg-slate-50 p-3 min-w-0" key={key}><dt className="text-xs font-semibold text-slate-600">{label}</dt><dd className="mt-1 text-sm break-words">{reportCell(record,key)}</dd></div>)}
    </dl></Modal>}
  </>;
}
