import * as vscode from 'vscode';
import { Constants } from '../config/Constants';

export class SchedulerService implements vscode.Disposable {
  private interval: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly callback: () => void | Promise<void>,
    private readonly intervalMs: number = Constants.CHECK_INTERVAL_MS
  ) {}

  public start(): void {
    void this.callback();

    if (!this.interval) {
      this.interval = setInterval(() => {
        void this.callback();
      }, this.intervalMs);
    }
  }

  public dispose(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }
}
