import axios from 'axios';
import { useEffect, useState } from 'react';

const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
const apiBase = !configuredBase
  ? '/api'
  : configuredBase.endsWith('/api') ? configuredBase : configuredBase + '/api';
export const api = axios.create({ baseURL: apiBase });
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem('report-token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
    sessionStorage.removeItem('report-token');
    window.dispatchEvent(new Event('session-expired'));
  }
  return Promise.reject(error);
});
export function message(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.response?.status === 404) return 'API endpoint unavailable. Check the deployed backend URL.';
  return 'Unable to complete the request. Please try again.';
}
export function useQuery(path, params, live = false) {
  const key = JSON.stringify(params ?? {});
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data } = await api.get(path, { params: JSON.parse(key), signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, key, data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ path, key, error: message(error) });
      }
    }
    load();
    if (live) {
      window.addEventListener('focus', load);
      window.addEventListener('report-submitted', load);
    }
    const timer = live ? window.setInterval(load, 5000) : null;
    return () => {
      controller.abort();
      window.removeEventListener('focus', load);
      window.removeEventListener('report-submitted', load);
      clearInterval(timer);
    };
  }, [path, key, live]);
  return result?.key === key && result.path === path ? result : { loading: true };
}

export function useReportUpdates(enabled) {
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let retry;
    async function connect() {
      try {
        const response = await fetch(apiBase + '/admin/events', {
          signal: controller.signal,
          headers: { Authorization: 'Bearer ' + sessionStorage.getItem('report-token') },
        });
        if (!response.ok) return;
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        while (!controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          const events = (buffer + value).split('\n\n');
          buffer = events.pop();
          if (events.some(event => event === 'data: submission')) {
            window.dispatchEvent(new Event('report-submitted'));
          }
        }
      } catch { /* polling continues if streaming is unavailable */ }
      finally { if (!controller.signal.aborted) retry = setTimeout(connect, 5000); }
    }
    connect();
    return () => { controller.abort(); clearTimeout(retry); };
  }, [enabled]);
}
