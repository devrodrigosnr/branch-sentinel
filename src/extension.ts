import * as vscode from 'vscode';
import { Constants } from './config/Constants';
import { GitService } from './services/GitService';
import { NotificationService } from './services/NotificationService';
import { SchedulerService } from './services/SchedulerService';
import { ProcessUtils } from './utils/ProcessUtils';

export function activate(context: vscode.ExtensionContext) {
  console.log('Ativado');

  const processUtils = new ProcessUtils();
  const gitService = new GitService(processUtils);
  const notificationService = new NotificationService();

  const checkBranchStatus = async () => {
    try {
      const workspaceFolders = vscode.workspace.workspaceFolders;

      if (!workspaceFolders) {
        console.log('Nenhum workspace aberto');
        return;
      }

      const cwd = workspaceFolders[0].uri.fsPath;
      const status = await gitService.getBranchStatus(cwd);

      notificationService.notifyBranchStatus(status);
    } catch (error) {
      console.error('Erro real:', error);
    }
  };

  const scheduler = new SchedulerService(() => {
    void checkBranchStatus();
  }, Constants.CHECK_INTERVAL_MS);

  context.subscriptions.push(scheduler);
  scheduler.start();
}

export function deactivate() {
  // Intentionally left empty.
}
