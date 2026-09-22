/**
 * DataToObject/Charts/charts.respond.ts
 *
 * Response of GET /charts?worksheetId=&groupBy=. Each graph is already
 * Chart.js-shaped ({ labels, datasets:[{label, data}] }) — hand graphs[type]
 * straight to the chart library, NEVER reshape the numbers. groupedBar and
 * stackedBar carry identical data (render one grouped, one stacked).
 *
 * Known backend limitation: charts are expense/net-focused — a gain-only or
 * net-zero-only category shows 0. The charts page mitigates by showing the
 * /analytics totals (which ARE correct) alongside, with a note.
 */
import { GroupBy } from '../../Enums/enums';

/** One dataset series — matches Chart.js dataset shape. */
export interface ChartDataset {
  label: string;
  data: number[];
}

/** One graph — matches Chart.js `data` shape. */
export interface ChartGraph {
  labels: string[];
  datasets: ChartDataset[];
}

/** The five graph variants the backend returns. */
export interface ChartGraphs {
  pie: ChartGraph;
  bar: ChartGraph;
  line: ChartGraph;
  groupedBar: ChartGraph;
  stackedBar: ChartGraph;
}

export interface ChartsRespond {
  worksheetId: number;
  groupBy: GroupBy;
  graphs: ChartGraphs;
}