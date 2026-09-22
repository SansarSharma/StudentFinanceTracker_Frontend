/**
 * app.component.ts
 *
 * The app shell. Hosts the router outlet (every page renders here) and the
 * single app-wide <app-toast /> host, so toasts pushed by the error interceptor
 * (chiefly 429s) surface over any route.
 */
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './Shared/Ui/toast';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}