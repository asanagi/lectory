import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fixture, html, oneEvent } from '@open-wc/testing';
import type { UserMenu } from './user-menu.js';

const mockOnAuthStateChanged = vi.fn();
const mockSignOut = vi.fn((..._args: unknown[]) => Promise.resolve());

vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({})),
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
}));

import './user-menu.js';

describe('<user-menu>', () => {
  beforeEach(() => {
    mockOnAuthStateChanged.mockReset();
    mockSignOut.mockReset();
    mockSignOut.mockResolvedValue(undefined);
    document.cookie = 'lectory_auth=; path=/; max-age=0; SameSite=Lax';
  });

  it('renders Sign In button and dispatches open-auth-modal when signed out', async () => {
    mockOnAuthStateChanged.mockImplementation((_auth, cb: (user: null) => void) => {
      cb(null);
      return () => {};
    });

    const el = await fixture<UserMenu>(html`<user-menu></user-menu>`);
    await el.updateComplete;

    const btn = el.shadowRoot!.querySelector('button.signin-btn') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    expect(btn!.textContent).toContain('Sign In');

    const eventPromise = oneEvent(el, 'open-auth-modal');
    btn!.click();
    const event = await eventPromise;
    expect(event.type).toBe('open-auth-modal');
  });

  it('renders user initials and full name in dropdown when authenticated', async () => {
    mockOnAuthStateChanged.mockImplementation(
      (_auth, cb: (user: { displayName: string; email: string }) => void) => {
        cb({ displayName: 'Ada Lovelace', email: 'ada@lectory.dev' });
        return () => {};
      }
    );

    const el = await fixture<UserMenu>(html`<user-menu></user-menu>`);
    await el.updateComplete;

    const avatarBtn = el.shadowRoot!.querySelector('button.avatar-btn') as HTMLButtonElement | null;
    expect(avatarBtn).not.toBeNull();
    expect(avatarBtn!.textContent).toContain('AL');
    expect(avatarBtn!.textContent).toContain('Ada');

    // Open dropdown to verify full display name, email, and Sign Out action
    avatarBtn!.click();
    await el.updateComplete;

    const dropdown = el.shadowRoot!.querySelector('.dropdown');
    expect(dropdown).not.toBeNull();
    expect(dropdown!.textContent).toContain('Ada Lovelace');
    expect(dropdown!.textContent).toContain('ada@lectory.dev');
  });

  it('calls signOut and closes dropdown when Sign Out is clicked', async () => {
    mockOnAuthStateChanged.mockImplementation(
      (_auth, cb: (user: { displayName: string; email: string }) => void) => {
        cb({ displayName: 'Ada Lovelace', email: 'ada@lectory.dev' });
        return () => {};
      }
    );

    const el = await fixture<UserMenu>(html`<user-menu></user-menu>`);
    await el.updateComplete;

    (el.shadowRoot!.querySelector('button.avatar-btn') as HTMLButtonElement).click();
    await el.updateComplete;

    const signOutBtn = el.shadowRoot!.querySelector('button.signout') as HTMLButtonElement;
    expect(signOutBtn).not.toBeNull();
    signOutBtn.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await el.updateComplete;

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot!.querySelector('.dropdown')).toBeNull();
  });
});
