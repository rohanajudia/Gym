import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@astryxdesign/core/theme';
import { App } from './App';
import { readySheet } from './components/bits';
import { route, toast } from './store';
import { gymTheme } from './themes/gym/gym';
import './styles.css';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './themes/gym/gym.css';

/** If a screen breaks, the workouts are still safe on the phone, so say that and offer a way back. */
class Safety extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  render() {
    if (!this.state.broken) return this.props.children;
    return <section className="wrap" style={{ paddingTop: 48 }}><h1>Something went wrong</h1><p>Your workouts are still saved on this phone.</p><button onClick={() => { location.hash = 'train'; location.reload(); }}>Reload the app</button></section>;
  }
}

// Listening starts before the first screen is drawn, so an early change of address isn't missed.
addEventListener('hashchange', route);
route();
createRoot(document.getElementById('root')!).render(<StrictMode><Safety><Theme theme={gymTheme} mode="dark"><App /></Theme></Safety></StrictMode>);

try {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) throw 0;
  const updating = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) toast('New version ready', { label: 'Update', run: () => location.reload() }); });
} catch { /* no offline support here, such as in a private window */ }
// Ask the browser not to clear saved workouts when storage is low.
navigator.storage?.persist?.().catch(() => {});
setTimeout(readySheet, 1500);
