import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fixture, html, oneEvent } from '@open-wc/testing';
import type { AuthModal } from './auth-modal.js';

const mockSignInWithEmailAndPassword = vi.fn();
const mockCreateUserWithEmailAndPassword = vi.fn();
const mockSignInWithPopup = vi.fn();

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({})),
  GoogleAuthProvider: class {},
  signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
  createUserWithEmailAndPassword: (...args: unknown[]) => mockCreateUserWithEmailAndPassword(...args),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
}));

import './auth-modal.js';

describe('<auth-modal>', () => {
  beforeEach(() => {
    mockSignInWithEmailAndPassword.mockReset();
    mockCreateUserWithEmailAndPassword.mockReset();
    mockSignInWithPopup.mockReset();
  });

  it('switches between Sign In and Create Account tabs', async () => {
    const el = await fixture<AuthModal>(html`<auth-modal .open="${true}"></auth-modal>`);
    await el.updateComplete;

    const heading = el.shadowRoot!.querySelector('h2')!;
    expect(heading.textContent).toContain('Welcome back');

    const tabs = el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.tab-btn');
    expect(tabs.length).toBe(2);

    tabs[1].click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('h2')!.textContent).toContain('Create account');

    tabs[0].click();
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('h2')!.textContent).toContain('Welcome back');
  });

  it('renders an inline error banner when email sign-in fails', async () => {
    mockSignInWithEmailAndPassword.mockRejectedValueOnce(new Error('Invalid login credentials'));

    const el = await fixture<AuthModal>(html`<auth-modal .open="${true}"></auth-modal>`);
    await el.updateComplete;

    const emailInput = el.shadowRoot!.querySelector<HTMLInputElement>('#email')!;
    const passwordInput = el.shadowRoot!.querySelector<HTMLInputElement>('#password')!;
    const form = el.shadowRoot!.querySelector<HTMLFormElement>('form')!;

    emailInput.value = 'ada@lectory.dev';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'wrong-password';
    passwordInput.dispatchEvent(new Event('input'));
    await el.updateComplete;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await el.updateComplete;

    expect(mockSignInWithEmailAndPassword).toHaveBeenCalledTimes(1);
    const errorBox = el.shadowRoot!.querySelector('.error-box');
    expect(errorBox).not.toBeNull();
    expect(errorBox!.textContent).toContain('Invalid login credentials');
  });

  it('triggers Google OAuth popup and emits close on success', async () => {
    mockSignInWithPopup.mockResolvedValueOnce({ user: { uid: 'usr_123' } });

    const el = await fixture<AuthModal>(html`<auth-modal .open="${true}"></auth-modal>`);
    await el.updateComplete;

    const googleBtn = el.shadowRoot!.querySelector<HTMLButtonElement>('.google-btn')!;
    const closePromise = oneEvent(el, 'close');
    googleBtn.click();

    await closePromise;
    await el.updateComplete;

    expect(mockSignInWithPopup).toHaveBeenCalledTimes(1);
    expect(el.open).toBe(false);
  });
});
