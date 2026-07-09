import * as vscode from 'vscode';
import { Constants } from '../config/Constants';
import { BranchStatus } from '../models/BranchStatus';

export class NotificationService {
  public notifyBranchStatus(status: BranchStatus | null): void {
    if (!status || status.behind <= 0) {
      return;
    }

    vscode.window.showWarningMessage(
      `${Constants.WARNING_MESSAGE_PREFIX} (${status.branch}) está ${status.behind} commits atrás da ${status.defaultBranch}`
    );
  }
}
