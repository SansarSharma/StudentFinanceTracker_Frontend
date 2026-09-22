/**
 * Features/Auth/register.page.spec.ts
 *
 * Proves the registration username rule through the page's form: after trim +
 * lowercase the username must match ^[a-z0-9_]{3,30}$, so case and surrounding
 * spaces are accepted while bad lengths, inner spaces, symbols and non-ASCII
 * letters are rejected. A valid form sends the normalized username; an invalid
 * one sends nothing.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of } from 'rxjs';

import { AuthGateway } from '../../Client/Auth/auth.gateway';
import { SystemGateway } from '../../Client/System/system.gateway';
import { RegisterPage } from './register.page';

describe('RegisterPage username rule', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let page: RegisterPage;
  let gateway: jasmine.SpyObj<AuthGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AuthGateway>('AuthGateway', ['login', 'register']);
    gateway.register.and.returnValue(NEVER);
    TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        { provide: AuthGateway, useValue: gateway },
        { provide: SystemGateway, useValue: { health: () => of({ status: 'UP' }) } },
      ],
    });
    fixture = TestBed.createComponent(RegisterPage);
    page = fixture.componentInstance;
  });

  function formatError(value: string): boolean {
    const control = page.form.controls.username;
    control.setValue(value);
    return control.hasError('usernameFormat');
  }

  it('accepts lowercase letters, digits and underscores', () => {
    expect(formatError('alice')).toBeFalse();
    expect(formatError('user_01')).toBeFalse();
    expect(formatError('___')).toBeFalse();
  });

  it('accepts mixed case and surrounding spaces, which normalize to a valid name', () => {
    expect(formatError('Alice')).toBeFalse();
    expect(formatError('  alice  ')).toBeFalse();
    expect(formatError('ALICE_99')).toBeFalse();
  });

  it('accepts exactly 3 and exactly 30 characters', () => {
    expect(formatError('abc')).toBeFalse();
    expect(formatError('a'.repeat(30))).toBeFalse();
  });

  it('rejects fewer than 3 and more than 30 characters', () => {
    expect(formatError('ab')).toBeTrue();
    expect(formatError('a'.repeat(31))).toBeTrue();
  });

  it('rejects inner spaces, symbols and non-ASCII letters', () => {
    expect(formatError('al ice')).toBeTrue();
    expect(formatError('alice.b')).toBeTrue();
    expect(formatError('alice-b')).toBeTrue();
    expect(formatError('al@ce')).toBeTrue();
    expect(formatError('élan')).toBeTrue();
  });

  it('leaves an empty value to the required check', () => {
    expect(formatError('')).toBeFalse();
    expect(page.form.controls.username.hasError('required')).toBeTrue();
  });

  it('sends the trimmed, lowercased username when the form is valid', () => {
    page.form.setValue({ username: '  Alice_01 ', password: 'long enough' });

    page.submit();

    expect(gateway.register).toHaveBeenCalledOnceWith({ username: 'alice_01', password: 'long enough' });
  });

  it('sends nothing when the username breaks the rule', () => {
    page.form.setValue({ username: 'a b', password: 'long enough' });

    page.submit();

    expect(gateway.register).not.toHaveBeenCalled();
  });
});
