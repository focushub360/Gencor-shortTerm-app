import { useEffect, useRef } from 'react';
import { AlertCircle, ChevronDown, Inbox, LoaderCircle, X } from 'lucide-react';
import gencorLogo from './gencor-pacific.png';

export function Brand() {
  return <img className="brand-logo" src={gencorLogo} alt="Gencor Pacific"/>;
}

export function Heading({ title, description, children }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</div>;
}
export function Section({ title, icon: Icon, children }) {
  return <section className="panel p-3 sm:p-6"><div className="section-heading">{Icon && <span className="section-icon"><Icon size={18}/></span>}<h2>{title}</h2></div>{children}</section>;
}
export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}
export function Select({ options = [], placeholder = 'Select an option', children, ...props }) {
  return <span className="select-control">
    <select {...props}>
      {placeholder !== null && <option value="">{placeholder}</option>}
      {children ?? options.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
    <ChevronDown size={16} aria-hidden="true"/>
  </span>;
}
export function Notice({ children, success = false }) {
  return <div className={'notice ' + (success ? 'success' : 'error')} role={success ? 'status' : 'alert'}><AlertCircle size={17}/><span>{children}</span></div>;
}
export function Empty({ children }) {
  return <div className="empty"><Inbox size={25}/><p>{children}</p></div>;
}
export function Loading() {
  return <div className="empty" role="status"><LoaderCircle className="animate-spin" size={23}/>Loading…</div>;
}
export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); close(); }}>
    <div className="flex items-center justify-between gap-4 mb-5"><h2>{title}</h2><button className="icon-button" type="button" onClick={close} aria-label="Close"><X size={20}/></button></div>
    {children}
  </dialog>;
}
