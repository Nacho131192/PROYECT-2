import './ui/styles.css';
import { startApp } from './ui/app';

const root = document.getElementById('app') as HTMLElement;
const app = startApp(root);
if (new URLSearchParams(location.search).has('depurar')) (window as unknown as { transmuta: unknown }).transmuta = app;

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => { /* sin conexión sin caché: no pasa nada */ });
  });
}
