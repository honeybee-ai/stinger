import { describe, it, expect } from 'vitest';
import { StingerField } from '../../components/field.js';

if (!customElements.get('stinger-field')) {
  customElements.define('stinger-field', StingerField);
}

describe('StingerField', () => {
  it('renders text input with label', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'text', label: 'Name' });

    const label = el.shadowRoot!.querySelector('label');
    const input = el.shadowRoot!.querySelector('input');
    expect(label?.textContent).toBe('Name');
    expect(input?.getAttribute('type')).toBe('text');
  });

  it('renders email input', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'email', label: 'Email', placeholder: 'you@example.com' });

    const input = el.shadowRoot!.querySelector('input');
    expect(input?.getAttribute('type')).toBe('email');
    expect(input?.getAttribute('placeholder')).toBe('you@example.com');
  });

  it('renders select with options', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'select', label: 'Country', options: ['US', 'UK', 'CA'] });

    const select = el.shadowRoot!.querySelector('select');
    expect(select).not.toBeNull();
    const opts = select!.querySelectorAll('option');
    expect(opts.length).toBe(3);
    expect(opts[0].textContent).toBe('US');
  });

  it('renders textarea', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'textarea', label: 'Bio', placeholder: 'Tell us about yourself' });

    const textarea = el.shadowRoot!.querySelector('textarea');
    expect(textarea).not.toBeNull();
    expect(textarea?.getAttribute('placeholder')).toBe('Tell us about yourself');
  });

  it('renders checkbox', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'checkbox', label: 'Agree to terms' });

    const input = el.shadowRoot!.querySelector('input[type="checkbox"]');
    expect(input).not.toBeNull();
  });

  it('renders radio buttons', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'radio', label: 'Plan', options: ['Free', 'Pro', 'Enterprise'] });

    const radios = el.shadowRoot!.querySelectorAll('input[type="radio"]');
    expect(radios.length).toBe(3);
  });

  it('adds required class to label', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'text', label: 'Required Field', required: true });

    const label = el.shadowRoot!.querySelector('label.required');
    expect(label).not.toBeNull();
  });

  it('adds required attribute to input', () => {
    const el = document.createElement('stinger-field') as StingerField;
    el.setData({ type: 'text', label: 'Name', required: true });

    const input = el.shadowRoot!.querySelector('input');
    expect(input?.hasAttribute('required')).toBe(true);
  });
});
