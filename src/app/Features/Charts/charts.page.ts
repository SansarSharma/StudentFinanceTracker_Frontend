/**
 * Features/Charts/charts.page.ts
 *
 * The charts view (/worksheet/:id/charts). Renders the backend's pre-shaped
 * graph payloads with Chart.js: graphs[selectedType] is handed to the library
 * UNRESHAPED. A chart-type switcher (pie / bar / line / grouped / stacked)
 * and a groupBy switcher drive re-selection / re-request. The chart re-renders
 * whenever the data, the selected graph or the canvas changes.
 *
 * Backend limitation, mitigated: the charts under-report gain-only / net-zero-only
 * categories (they show 0). So we show the /analytics totals (which are correct)
 * ABOVE the chart, with a note — the full picture, still zero client-side math.
 *
 * The numbers are never transformed: we shallow-copy the {labels, datasets}
 * structure only so Chart.js's internal mutations don't touch the stored
 * snapshot (defensive copy), and pass the data arrays through by reference.
 * Guarded by authGuard.
 *
 * The chart's look comes from the design tokens, read once from the page root:
 * a dataset or slice named after a category takes that category's colour,
 * gains are blue, expenses orange, anything else neutral. Legend, axis and
 * tooltip text show the friendly labels; the data itself is untouched.
 * Animation is off when the user prefers reduced motion.
 *
 * A 404 (missing / not yours) shows a not-found view; any other failed load
 * shows the error with a Retry button that loads again.
 */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';

import { MoneyPipe } from '../../Shared/Pipes/money.pipe';
import { GROUP_BY_OPTIONS, GroupBy } from '../../Enums/enums';
import { ChartGraph } from '../../DataToObject/Charts/charts.respond';
import { ChartsFacade } from './charts.facade';
import { StudentShellComponent } from '../../Shared/Ui/student-shell';
import { EnumLabelPipe, enumLabel } from '../../Shared/Pipes/enum-label.pipe';

Chart.register(...registerables);

/** The selectable graph variants (keys into graphs{}). Not a backend vocabulary —
 *  a detail of the /charts response shape, so it lives with this module. */
type GraphKey = 'pie' | 'bar' | 'line' | 'groupedBar' | 'stackedBar';
const GRAPH_CHOICES: { key: GraphKey; label: string }[] = [
  { key: 'bar', label: 'Bar' },
  { key: 'line', label: 'Line' },
  { key: 'pie', label: 'Pie' },
  { key: 'groupedBar', label: 'Grouped' },
  { key: 'stackedBar', label: 'Stacked' },
];

/** Colours and type for Chart.js, taken from the design tokens. */
interface ChartTheme {
  text: string;
  muted: string;
  grid: string;
  surface: string;
  tooltip: string;
  border: string;
  gain: string;
  expense: string;
  neutral: string;
  categories: Record<string, string>;
  font: string;
  radius: number;
  hairline: number;
  stroke: number;
  legendBox: number;
}

/** Reads the tokens the charts need from the document's custom properties. */
function readChartTheme(): ChartTheme {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) || 0;
  const rem = parseFloat(css.fontSize) || 16;
  return {
    text: token('--c-text-2'),
    muted: token('--c-text-3'),
    grid: token('--c-border'),
    surface: token('--c-surface-1'),
    tooltip: token('--c-surface-2'),
    border: token('--c-border-strong'),
    gain: token('--c-blue'),
    expense: token('--c-orange'),
    neutral: token('--c-neutral'),
    categories: {
      FOOD: token('--c-cat-food'),
      SCHOOL: token('--c-cat-school'),
      RENT: token('--c-cat-rent'),
      MISCELLANEOUS: token('--c-cat-misc'),
    },
    font: token('--font-body'),
    radius: px('--radius-stamp'),
    hairline: px('--hairline'),
    stroke: px('--focus-width'),
    legendBox: px('--swatch') * rem,
  };
}

/** The colour a dataset or slice gets from its label: category, gain, expense or neutral. */
function colourFor(label: string, theme: ChartTheme): string {
  const category = theme.categories[label];
  if (category) return category;
  const lower = label.toLowerCase();
  if (lower.includes('gain')) return theme.gain;
  if (lower.includes('expense')) return theme.expense;
  return theme.neutral;
}

@Component({
  selector: 'app-charts-page',
  standalone: true,
  imports: [RouterLink, MoneyPipe, EnumLabelPipe, StudentShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-student-shell />
    <main class="page page--wide ch">
      <a [routerLink]="['/worksheet', worksheetId]" class="backlink">← Back to worksheet</a>

      <header class="page-head">
        <h1 class="page-title">Charts</h1>
        <label class="field field--inline">
          Group by
          <select class="select select--sm" (change)="onGroupBy($event)">
            @for (g of groupings; track g) { <option [value]="g" [selected]="g === facade.groupBy()">{{ g | enumLabel }}</option> }
          </select>
        </label>
      </header>

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else {
        @if (facade.charts(); as data) {
          @if (facade.totals(); as t) {
            <section class="summary">
              <div class="summary__item">
                <span class="summary__label">Gain</span>
                <span class="summary__value tone--pos">{{ t.totalGain | money }}</span>
              </div>
              <div class="summary__item">
                <span class="summary__label">Expense</span>
                <span class="summary__value tone--neg">{{ t.totalExpense | money }}</span>
              </div>
              <div class="summary__item summary__item--lead">
                <span class="summary__label">Net</span>
                <span
                  class="summary__value"
                  [class.tone--pos]="t.netBalance > 0"
                  [class.tone--neg]="t.netBalance < 0"
                  [class.tone--zero]="t.netBalance === 0"
                >{{ t.netBalance | money }}</span>
              </div>
              <div class="summary__item">
                <span class="summary__label">Net-zero</span>
                <span class="summary__value tone--zero">{{ t.totalNetZero | money }}</span>
              </div>
            </section>
            <p class="ch__note">
              Charts emphasize expenses — gains and net-zero amounts are reflected in the totals above.
            </p>
          }

          <div class="segmented" role="group" aria-label="Chart type">
            @for (c of choices; track c.key) {
              <button
                type="button"
                class="segmented__btn"
                [attr.aria-pressed]="selected() === c.key"
                (click)="select(c.key)"
              >
                {{ c.label }}
              </button>
            }
          </div>

          @if (hasData(data.graphs[selected()])) {
            <div class="panel ch__canvas-wrap">
              <canvas #chartCanvas></canvas>
            </div>
          } @else {
            <p class="empty">No data to chart yet. Add some transactions first.</p>
          }
        } @else {
          @if (facade.error(); as err) {
            @if (err.status === 404) {
              <div class="empty">
                <p>{{ err.message }}</p>
                <a routerLink="">Back to your worksheets</a>
              </div>
            } @else {
              <div class="alert alert--error alert--action" role="alert">
                <div class="alert__body">
                  <p>{{ err.message }}</p>
                  @if (err.details.length) {
                    <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
                  }
                </div>
                <button type="button" class="btn btn--secondary btn--sm" (click)="facade.load(worksheetId)">Retry</button>
              </div>
            }
          } @else {
            <div class="empty">
              <p>Worksheet not found.</p>
              <a routerLink="">Back to your worksheets</a>
            </div>
          }
        }
      }
    </main>
  `,
  styles: [
    `
      .ch { display: flex; flex-direction: column; gap: var(--sp-4); }
      .ch .backlink, .ch .page-head { margin-bottom: 0; }
      .ch .page-head { align-items: center; }
      .ch__note { margin: 0; color: var(--c-text-3); font-size: var(--fs-sm); }
      .ch .segmented { align-self: flex-start; }
      .ch__canvas-wrap { position: relative; height: var(--chart-h); padding: var(--sp-4); }
    `,
  ],
})
export class ChartsPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly facade = inject(ChartsFacade);

  readonly groupings = GROUP_BY_OPTIONS;
  readonly choices = GRAPH_CHOICES;
  readonly selected = signal<GraphKey>('bar');

  /** Captured for the back link + facade load. */
  worksheetId = 0;

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private chart: Chart | null = null;

  /** The token colours, read on the first render and reused after that. */
  private theme: ChartTheme | null = null;

  constructor() {
    effect(() => {
      const data = this.facade.charts();
      const key = this.selected();
      const canvas = this.canvasRef();
      if (!data || !canvas || !this.hasData(data.graphs[key])) {
        this.destroyChart();
        return;
      }
      this.renderChart(canvas.nativeElement, key, data.graphs[key]);
    });
  }

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id <= 0) {
      this.router.navigate(['']);
      return;
    }
    this.worksheetId = id;
    this.facade.load(id);
  }

  ngOnDestroy(): void {
    this.destroyChart();
  }

  select(key: GraphKey): void {
    this.selected.set(key);
  }

  onGroupBy(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as GroupBy;
    this.facade.changeGroupBy(value);
  }

  /** A graph is renderable only if it has labels and at least one dataset. */
  hasData(graph: ChartGraph): boolean {
    return graph.labels.length > 0 && graph.datasets.length > 0;
  }

  private renderChart(canvas: HTMLCanvasElement, key: GraphKey, graph: ChartGraph): void {
    this.destroyChart();

    const type = key === 'pie' ? 'pie' : key === 'line' ? 'line' : 'bar';
    const stacked = key === 'stackedBar';
    const theme = (this.theme ??= readChartTheme());
    const font = { family: theme.font };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const legendLabels =
      type === 'pie'
        ? Chart.overrides.pie.plugins.legend.labels.generateLabels
        : Chart.defaults.plugins.legend.labels.generateLabels;
    const axis = (isStacked: boolean, isCategory: boolean) => ({
      stacked: isStacked,
      grid: { color: theme.grid },
      border: { color: theme.border },
      ticks: {
        color: theme.muted,
        font,
        callback(this: { getLabelForValue(v: number): string }, value: string | number) {
          return isCategory ? enumLabel(this.getLabelForValue(Number(value))) : value;
        },
      },
    });

    this.chart = new Chart(canvas, {
      type,
      data: {
        labels: graph.labels,
        datasets: graph.datasets.map((d) => {
          if (type === 'pie') {
            return {
              label: d.label,
              data: d.data,
              backgroundColor: graph.labels.map((l) => colourFor(l, theme)),
              borderColor: theme.surface,
              borderWidth: theme.stroke,
            };
          }
          const colour = colourFor(d.label, theme);
          return {
            label: d.label,
            data: d.data,
            backgroundColor: colour,
            borderColor: colour,
            borderWidth: type === 'line' ? theme.stroke : 0,
            borderRadius: type === 'bar' ? theme.radius : 0,
            pointBackgroundColor: colour,
          };
        }),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: reducedMotion ? false : undefined,
        plugins: {
          legend: {
            display: true,
            labels: {
              color: theme.text,
              font,
              boxWidth: theme.legendBox,
              boxHeight: theme.legendBox,
              generateLabels: (chart: Chart) =>
                legendLabels(chart as never).map((item) => ({ ...item, text: enumLabel(item.text) })),
            },
          },
          tooltip: {
            backgroundColor: theme.tooltip,
            borderColor: theme.border,
            borderWidth: theme.hairline,
            titleColor: theme.text,
            bodyColor: theme.text,
            titleFont: font,
            bodyFont: font,
            callbacks: {
              title: (items) => items.map((i) => enumLabel(i.label)),
              label: (item) => `${enumLabel(item.dataset.label)}: ${item.formattedValue}`,
            },
          },
        },
        scales: type === 'pie' ? undefined : { x: axis(stacked, true), y: axis(stacked, false) },
      },
    });
  }

  private destroyChart(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
  }
}