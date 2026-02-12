import { describe, it, expect } from 'vitest';
import { StingerChart } from '../../components/chart.js';
import { StingerTable } from '../../components/table.js';
import { StingerFeature } from '../../components/feature.js';
import { StingerAction } from '../../components/action.js';
import { StingerColumn } from '../../components/column.js';
import { StingerCard } from '../../components/card.js';
import { StingerMessage } from '../../components/message.js';
import { StingerInput } from '../../components/input.js';
import { StingerTestimonial } from '../../components/testimonial.js';
import { StingerSection } from '../../components/section.js';
import { StingerStep } from '../../components/step.js';
import { StingerFilter } from '../../components/filter.js';
import { StingerSidebar } from '../../components/sidebar.js';

// Register all under unique tags
const defs: [string, CustomElementConstructor][] = [
  ['r-chart', StingerChart],
  ['r-table', StingerTable],
  ['r-feature', StingerFeature],
  ['r-action', StingerAction],
  ['r-column', StingerColumn],
  ['r-card', StingerCard],
  ['r-message', StingerMessage],
  ['r-input', StingerInput],
  ['r-testimonial', StingerTestimonial],
  ['r-section', StingerSection],
  ['r-step', StingerStep],
  ['r-filter', StingerFilter],
  ['r-sidebar', StingerSidebar],
];
for (const [tag, cls] of defs) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
}

describe('StingerChart', () => {
  it('renders bars for data array', () => {
    const el = document.createElement('r-chart') as StingerChart;
    el.setData({ type: 'bar', title: 'Revenue', data: [10, 20, 30], labels: ['Jan', 'Feb', 'Mar'] });
    expect(el.shadowRoot!.querySelector('figcaption')?.textContent).toBe('Revenue');
    expect(el.shadowRoot!.querySelectorAll('.bar').length).toBe(3);
  });

  it('renders labels', () => {
    const el = document.createElement('r-chart') as StingerChart;
    el.setData({ title: 'Test', data: [1, 2], labels: ['A', 'B'] });
    const labels = el.shadowRoot!.querySelectorAll('.labels span');
    expect(labels.length).toBe(2);
    expect(labels[0].textContent).toBe('A');
  });
});

describe('StingerTable', () => {
  it('renders table with headers and rows', () => {
    const el = document.createElement('r-table') as StingerTable;
    el.setData({
      columns: [{ key: 'name', label: 'Name' }, { key: 'age', label: 'Age' }],
      rows: [{ name: 'Alice', age: 30 }, { name: 'Bob', age: 25 }],
    });
    const ths = el.shadowRoot!.querySelectorAll('th');
    expect(ths.length).toBe(2);
    expect(ths[0].textContent).toBe('Name');
    const tds = el.shadowRoot!.querySelectorAll('td');
    expect(tds.length).toBe(4);
    expect(tds[0].textContent).toBe('Alice');
  });

  it('marks sortable columns', () => {
    const el = document.createElement('r-table') as StingerTable;
    el.setData({ columns: [{ key: 'x', label: 'X', sortable: true }], rows: [] });
    expect(el.shadowRoot!.querySelector('.sortable')).not.toBeNull();
  });
});

describe('StingerFeature', () => {
  it('renders title and description', () => {
    const el = document.createElement('r-feature') as StingerFeature;
    el.setData({ title: 'Fast', description: 'Really fast', icon: 'Z' });
    expect(el.shadowRoot!.querySelector('h3')?.textContent).toBe('Fast');
    expect(el.shadowRoot!.querySelector('p')?.textContent).toBe('Really fast');
    expect(el.shadowRoot!.querySelector('.icon')?.textContent).toBe('Z');
  });
});

describe('StingerAction', () => {
  it('renders button with variant', () => {
    const el = document.createElement('r-action') as StingerAction;
    el.setData({ label: 'Delete', variant: 'danger' });
    const btn = el.shadowRoot!.querySelector('button');
    expect(btn?.textContent).toBe('Delete');
    expect(btn?.classList.contains('danger')).toBe(true);
  });

  it('renders icon', () => {
    const el = document.createElement('r-action') as StingerAction;
    el.setData({ label: 'Add', icon: '+' });
    expect(el.shadowRoot!.querySelector('.icon')?.textContent).toBe('+');
  });
});

describe('StingerColumn', () => {
  it('renders column title', () => {
    const el = document.createElement('r-column') as StingerColumn;
    el.setData({ title: 'To Do' });
    expect(el.shadowRoot!.querySelector('h3')?.textContent).toBe('To Do');
  });

  it('renders color bar', () => {
    const el = document.createElement('r-column') as StingerColumn;
    el.setData({ title: 'Done', color: '#22c55e' });
    const bar = el.shadowRoot!.querySelector('.color-bar');
    expect(bar).not.toBeNull();
  });
});

describe('StingerCard', () => {
  it('renders title and description', () => {
    const el = document.createElement('r-card') as StingerCard;
    el.setData({ title: 'Fix bug', description: 'Login page broken', tags: ['urgent'] });
    expect(el.shadowRoot!.querySelector('h4')?.textContent).toBe('Fix bug');
    expect(el.shadowRoot!.querySelector('p')?.textContent).toBe('Login page broken');
    expect(el.shadowRoot!.querySelector('.tag')?.textContent).toBe('urgent');
  });

  it('renders assignee', () => {
    const el = document.createElement('r-card') as StingerCard;
    el.setData({ title: 'Task', assignee: 'Alice' });
    expect(el.shadowRoot!.querySelector('.assignee')?.textContent).toBe('Alice');
  });
});

describe('StingerMessage', () => {
  it('renders user message', () => {
    const el = document.createElement('r-message') as StingerMessage;
    el.setData({ role: 'user', content: 'Hello!', timestamp: '10:30' });
    expect(el.shadowRoot!.querySelector('.bubble')?.textContent).toBe('Hello!');
    expect(el.shadowRoot!.querySelector('.user')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('.timestamp')?.textContent).toBe('10:30');
  });

  it('renders assistant message', () => {
    const el = document.createElement('r-message') as StingerMessage;
    el.setData({ role: 'assistant', content: 'Hi there' });
    expect(el.shadowRoot!.querySelector('.assistant')).not.toBeNull();
  });
});

describe('StingerInput', () => {
  it('renders textarea with placeholder', () => {
    const el = document.createElement('r-input') as StingerInput;
    el.setData({ placeholder: 'Ask a question...' });
    const textarea = el.shadowRoot!.querySelector('textarea');
    expect(textarea?.getAttribute('placeholder')).toBe('Ask a question...');
  });

  it('renders disabled textarea', () => {
    const el = document.createElement('r-input') as StingerInput;
    el.setData({ disabled: true });
    expect(el.shadowRoot!.querySelector('textarea')?.hasAttribute('disabled')).toBe(true);
  });
});

describe('StingerTestimonial', () => {
  it('renders quote and author', () => {
    const el = document.createElement('r-testimonial') as StingerTestimonial;
    el.setData({ quote: 'Amazing product!', author: 'Jane', role: 'CEO' });
    expect(el.shadowRoot!.querySelector('p')?.textContent).toBe('Amazing product!');
    expect(el.shadowRoot!.querySelector('cite')?.textContent).toBe('Jane');
    expect(el.shadowRoot!.querySelector('.role')?.textContent).toBe('CEO');
  });

  it('renders blockquote', () => {
    const el = document.createElement('r-testimonial') as StingerTestimonial;
    el.setData({ quote: 'Great', author: 'X' });
    expect(el.shadowRoot!.querySelector('blockquote')).not.toBeNull();
  });
});

describe('StingerSection', () => {
  it('renders title and description', () => {
    const el = document.createElement('r-section') as StingerSection;
    el.setData({ title: 'Profile', description: 'Manage your profile', icon: 'U' });
    expect(el.shadowRoot!.querySelector('h2')?.textContent).toBe('Profile');
    expect(el.shadowRoot!.querySelector('p')?.textContent).toBe('Manage your profile');
    expect(el.shadowRoot!.querySelector('.icon')?.textContent).toBe('U');
  });
});

describe('StingerStep', () => {
  it('renders step number and title', () => {
    const el = document.createElement('r-step') as StingerStep;
    el.setAttribute('slot-id', 'step.2');
    el.setData({ title: 'Review', description: 'Check everything' });
    expect(el.shadowRoot!.querySelector('.number')?.textContent).toBe('3');
    expect(el.shadowRoot!.querySelector('h3')?.textContent).toBe('Review');
  });
});

describe('StingerFilter', () => {
  it('renders text filter', () => {
    const el = document.createElement('r-filter') as StingerFilter;
    el.setData({ key: 'search', type: 'text', label: 'Search' });
    expect(el.shadowRoot!.querySelector('label')?.textContent).toBe('Search');
    expect(el.shadowRoot!.querySelector('input')).not.toBeNull();
  });

  it('renders select filter with options', () => {
    const el = document.createElement('r-filter') as StingerFilter;
    el.setData({ key: 'status', type: 'select', label: 'Status', options: ['Active', 'Archived'] });
    const select = el.shadowRoot!.querySelector('select');
    expect(select).not.toBeNull();
    expect(select!.querySelectorAll('option').length).toBe(2);
  });
});

describe('StingerSidebar', () => {
  it('renders title and items', () => {
    const el = document.createElement('r-sidebar') as StingerSidebar;
    el.setData({ title: 'Settings', items: ['General', { label: 'Security', active: true }] });
    expect(el.shadowRoot!.querySelector('h3')?.textContent).toBe('Settings');
    const items = el.shadowRoot!.querySelectorAll('li');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toBe('General');
    expect(items[1].classList.contains('active')).toBe(true);
  });
});
