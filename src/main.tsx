import { render } from 'preact';
import { App } from './app';
import './theme.css';
import { iniciarSync } from './lib/sync';
import { db } from './lib/db';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });
navigator.storage?.persist?.().catch(() => {});
db.open().then(() => iniciarSync());
render(<App />, document.getElementById('app')!);
