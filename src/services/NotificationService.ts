import * as vscode from "vscode";
import { Constants } from "../config/Constants";
import { BranchStatus } from "../models/BranchStatus";

export class NotificationService {
  public notifyBranchStatus(status: BranchStatus | null): void {
    if (!status || status.behind <= 0) {
      return;
    }

    vscode.window.showWarningMessage(this.buildMessage(status));
  }

  private buildMessage(status: BranchStatus): string {
    if (status.commonFiles.length === 0) {
      return `${Constants.WARNING_MESSAGE_PREFIX} (${status.branch}) está ${status.behind} commits atrás da ${status.defaultBranch}`;
    }

    const fileList = status.commonFiles.map((file) => `• ${file}`).join("\n");

    return `⚠ Sua branch (${status.branch}) está ${status.behind} commits atrás da ${status.defaultBranch}.

Foi detectado que ${status.commonFiles.length} arquivo(s) modificado(s) por você também foi(foram) alterado(s) na ${status.defaultBranch}.

${fileList}

Considere atualizar sua branch para reduzir a chance de conflitos de merge.`;
  }
}
