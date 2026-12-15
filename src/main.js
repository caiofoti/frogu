import '@fontsource-variable/montserrat';
import './estilos/tema.css';
import './estilos/paletas.css';
import './estilos/componentes.css';
import './estilos/relatorio.css';
import { mount } from 'svelte';
import App from './App.svelte';
import Mini from './Mini.svelte';
import { iniciar } from './estado.svelte.js';

import { aplicarTema } from './tema.svelte.js';
aplicarTema();
mount(location.hash === '#mini' ? Mini : App, { target: document.getElementById('app') });
iniciar();
if ('serviceWorker' in navigator && import.meta.env.PROD && !navigator.userAgent.includes('Electron')) navigator.serviceWorker.register('/sw.js');
navigator.storage?.persist?.();
