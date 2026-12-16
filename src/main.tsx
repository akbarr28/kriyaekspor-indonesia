import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register Service Worker immediately for offline-first mobile capability
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[KriyaEkspor PWA] Siap digunakan 100% offline.');
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
