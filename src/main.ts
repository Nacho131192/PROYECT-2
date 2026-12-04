import './ui/styles.css';
import { startApp } from './ui/app';

const root = document.getElementById('app') as HTMLElement;
const app = startApp(root);
if (new URLSearchParams(location.search).has('depurar')) (window as unknown as { transmuta: unknown }).transmuta = app;
