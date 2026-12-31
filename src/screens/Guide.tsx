import { Points, Tabs } from '../components/bits';
import { guide } from '../data/guide';
import { useApp } from '../store';
import { LEARN } from './Library';

export const Guide = () => (
  <div className="wrap stack">
    <h1>Train smart</h1>
    <Tabs label="Guide" tabs={LEARN} now="guide" />
    <div className="guide">{guide(useApp().p.bw).map(([title, points], i) => <details className="card" key={title} open={i < 2}><summary>{title}</summary><Points list={points} /></details>)}</div>
  </div>
);
