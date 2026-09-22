/**
 * Shared/Ui/error-page.spec.ts
 *
 * Proves when the error page offers "Try again": only for a failed request the
 * app navigated here from one of its own pages, where it goes back one step. A
 * first visit straight to /error, and the page-not-found variant, show no such
 * button. Uses mocked browser location, with the interceptor's error payload
 * stubbed into history state.
 */
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ErrorPage } from './error-page';

@Component({ standalone: true, template: '<p>home</p>' })
class HomeStub {}

const SERVER_ERROR = { error: { status: 503, message: 'Service unavailable', details: [] } };

describe('ErrorPage', () => {
  let stateSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'home', component: HomeStub },
          { path: 'error', component: ErrorPage },
          { path: '**', component: ErrorPage },
        ]),
        provideLocationMocks(),
      ],
    });
    stateSpy = spyOnProperty(window.history, 'state', 'get').and.returnValue(SERVER_ERROR);
  });

  function tryAgain(root: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Try again');
  }

  it('after a failed request from another app page, Try again goes back one step', async () => {
    const harness = await RouterTestingHarness.create('/home');
    await harness.navigateByUrl('/error', ErrorPage);
    const back = spyOn(TestBed.inject(Location), 'back');

    const button = tryAgain(harness.routeNativeElement as HTMLElement);
    expect(button).toBeDefined();
    button!.click();

    expect(back).toHaveBeenCalledTimes(1);
  });

  it('a first visit straight to /error shows no Try again', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/error', ErrorPage);

    expect(harness.routeNativeElement?.textContent).toContain('Service unavailable');
    expect(tryAgain(harness.routeNativeElement as HTMLElement)).toBeUndefined();
  });

  it('the page-not-found variant shows no Try again, even after other pages', async () => {
    stateSpy.and.returnValue(null);
    const harness = await RouterTestingHarness.create('/home');
    await harness.navigateByUrl('/nowhere', ErrorPage);

    expect(harness.routeNativeElement?.textContent).toContain('Page not found');
    expect(tryAgain(harness.routeNativeElement as HTMLElement)).toBeUndefined();
  });
});
