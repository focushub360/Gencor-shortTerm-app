import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, NavLink, Outlet, useSearchParams } from 'react-router-dom';
import { ClipboardList, FilePlus2, History, LayoutDashboard, LogOut, Settings2 } from 'lucide-react';
import { api, useReportUpdates } from './api.js';
import { Brand, Loading } from './ui.jsx';
import Login from './Login.jsx';
import Entry from './Entry.jsx';
import { Dashboard, Reports } from './Admin.jsx';
import Settings from './Settings.jsx';

export default function App() {
  const [user, setUser] = useState(undefined);
  useReportUpdates(user?.role === 'admin');
  useEffect(() => {
    function expire() { setUser(null); }
    window.addEventListener('session-expired', expire);
    if (sessionStorage.getItem('report-token')) api.get('/auth/me').then(({ data }) => setUser(data)).catch(expire);
    else expire();
    return () => window.removeEventListener('session-expired', expire);
  }, []);
  if (user === undefined) return <Loading/>;
  if (!user) return <Login onLogin={({ user, token }) => {
    sessionStorage.setItem('report-token', token);
    setUser(user);
  }}/>;
  const admin = user.role === 'admin';
  return <Routes>
    <Route element={<Shell user={user} signOut={() => { sessionStorage.removeItem('report-token'); setUser(null); }}/>}>
      {admin ? <>
        <Route path="/admin/dashboard" element={<Dashboard/>}/>
        <Route path="/admin/reports" element={<Reports/>}/>
        <Route path="/admin/settings" element={<Settings/>}/>
      </> : <>
        <Route path="/employee/entry" element={<Entry user={user}/>}/>
        <Route path="/employee/history" element={<Reports employee/>}/>
      </>}
      <Route path="*" element={<Navigate to={admin ? '/admin/dashboard' : '/employee/entry'} replace/>}/>
    </Route>
  </Routes>;
}
function Shell({ user, signOut }) {
  const [params] = useSearchParams();
  const admin = user.role === 'admin';
  const nav = admin ? [
    ['/admin/dashboard','Dashboard',LayoutDashboard], ['/admin/reports','Rejection Reports',ClipboardList], ['/admin/settings','Master Data',Settings2],
  ] : [['/employee/entry','New Report',FilePlus2], ['/employee/history','My Records',History]];
  function destination(path) {
    if (!admin || path.endsWith('settings')) return path;
    const filters = new URLSearchParams(params);
    filters.delete('page');
    return { pathname: path, search: filters.toString() };
  }
  return <div className="portal-shell">
    <header className="topbar">
      <div className="topbar-brand">
        <Brand/>
        <div className="min-w-0">
          <div className="topbar-title">Rejection Tracker</div>
          <div className="topbar-role">{admin ? 'Admin portal' : 'Employee portal'}</div>
        </div>
      </div>
      <div className="account">
        <span className="avatar" aria-hidden="true">{user.name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase()}</span>
        <span className="account-name" title={user.name}>{user.name}</span>
        <button type="button" className="topbar-signout" onClick={signOut} aria-label="Sign out" title="Sign out">
          <LogOut size={17} aria-hidden="true"/><span className="hidden lg:inline">Sign out</span>
        </button>
      </div>
    </header>
    <div className="workspace">
      <aside className="sidebar"><nav aria-label="Portal navigation">{nav.map(([path,label,Icon]) =>
        <NavLink key={path} to={destination(path)}><Icon size={18} aria-hidden="true"/>{label}</NavLink>)}</nav>
      </aside>
      <main className="content min-w-0 w-full"><Outlet/></main>
    </div>
  </div>;
}
