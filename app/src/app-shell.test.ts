import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fixture, html } from '@open-wc/testing';
import type { AppShell } from './app-shell.js';

const mockOnAuthStateChanged = vi.fn();

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({})),
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signOut: vi.fn(() => Promise.resolve()),
  GoogleAuthProvider: class {},
  signInWithPopup: vi.fn(() => Promise.resolve()),
  signInWithEmailAndPassword: vi.fn(() => Promise.resolve()),
  createUserWithEmailAndPassword: vi.fn(() => Promise.resolve()),
}));

import './app-shell.js';

describe('<app-shell>', () => {
  beforeEach(() => {
    mockOnAuthStateChanged.mockReset();
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ id: 'usr_123', email: 'ada@lectory.dev' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      )
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows auth-gate-card when user is signed out', async () => {
    mockOnAuthStateChanged.mockImplementation((_auth, cb: (user: null) => void) => {
      cb(null);
      return () => {};
    });

    const el = await fixture<AppShell>(html`<app-shell></app-shell>`);
    await el.updateComplete;

    expect(el.shadowRoot!.querySelector('.auth-gate-card')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('.workspace-card')).toBeNull();
  });

  it('opens auth-modal when gate Sign In button is clicked', async () => {
    mockOnAuthStateChanged.mockImplementation((_auth, cb: (user: null) => void) => {
      cb(null);
      return () => {};
    });

    const el = await fixture<AppShell>(html`<app-shell></app-shell>`);
    await el.updateComplete;

    const gateBtn = el.shadowRoot!.querySelector<HTMLButtonElement>('.gate-signin-btn')!;
    gateBtn.click();
    await el.updateComplete;

    const modal = el.shadowRoot!.querySelector('auth-modal') as (HTMLElement & { open: boolean }) | null;
    expect(modal).not.toBeNull();
    expect(modal!.open).toBe(true);
  });

  it('unlocks workspace-card when user is authenticated', async () => {
    mockOnAuthStateChanged.mockImplementation(
      (
        _auth,
        cb: (user: {
          uid: string;
          displayName: string;
          email: string;
          providerData: Array<{ providerId: string }>;
          getIdToken: () => Promise<string>;
        }) => void
      ) => {
        cb({
          uid: 'usr_123',
          displayName: 'Ada Lovelace',
          email: 'ada@lectory.dev',
          providerData: [{ providerId: 'google.com' }],
          getIdToken: async () => 'fake-jwt',
        });
        return () => {};
      }
    );

    const el = await fixture<AppShell>(html`<app-shell></app-shell>`);
    await el.updateComplete;

    const workspace = el.shadowRoot!.querySelector('.workspace-card');
    expect(workspace).not.toBeNull();
    expect(workspace!.textContent).toContain('Ada Lovelace');
    expect(workspace!.textContent).toContain('google.com');
    expect(el.shadowRoot!.querySelector('.auth-gate-card')).toBeNull();
  });
});
