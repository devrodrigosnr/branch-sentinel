import * as vscode from 'vscode';
import { exec } from 'child_process';
import * as util from 'util';

const execAsync = util.promisify(exec);

async function checkBranchStatus() {
  try {
    const workspaceFolders = vscode.workspace.workspaceFolders;

    if (!workspaceFolders) {
      console.log("Nenhum workspace aberto");
      return;
    }

    const cwd = workspaceFolders[0].uri.fsPath;

    const { stdout: branchStdout } = await execAsync(
      'git rev-parse --abbrev-ref HEAD',
      { cwd }
    );

    const branch = branchStdout.trim();

    console.log("Branch:", branch);

    if (branch === 'main' || branch === 'master') {
      return;
    }

    // 🔥 NOVA LÓGICA CORRETA
    const remote = await getRemoteName(cwd);

    if (!remote) {
      console.log("Nenhum remote encontrado");
      return;
    }

    console.log("Remote:", remote);

    await execAsync(`git fetch ${remote}`, { cwd });

    const defaultBranch = await resolveDefaultBranch(cwd, remote);

    if (!defaultBranch) {
      console.log("Nenhuma branch remota encontrada");
      return;
    }

    console.log("Default branch:", defaultBranch);

    const { stdout: behindStdout } = await execAsync(
      `git rev-list --count HEAD..${remote}/${defaultBranch}`,
      { cwd }
    );

    const behind = parseInt(behindStdout.trim(), 10);

    console.log("Behind:", behind);

    if (behind > 0) {
      vscode.window.showWarningMessage(
        `⚠️ Sua branch (${branch}) está ${behind} commits atrás da ${defaultBranch}`
      );
    }

  } catch (error) {
    console.error("Erro real:", error);
  }
}

let interval: NodeJS.Timer | undefined;

export function activate(context: vscode.ExtensionContext) {
  console.log("🚀 Ativado");

  checkBranchStatus();


  if (!interval) {
    interval = setInterval(() => {
      checkBranchStatus();
    }, 1000 * 60 * 2); // 2 min
  }
}

async function getDefaultBranch(cwd: string): Promise<string> {
  try {
    const { stdout } = await execAsync(
      'git symbolic-ref refs/remotes/origin/HEAD',
      { cwd }
    );

    const match = stdout.trim().match(/origin\/(.+)/);

    return match ? match[1] : 'main';
  } catch {
    return 'main'; // fallback
  }
}

async function getRemoteName(cwd: string): Promise<string | null> {
  const { stdout } = await execAsync('git remote', { cwd });

  const remotes = stdout
    .split('\n')
    .map(r => r.trim())
    .filter(Boolean);

  return remotes[0] || null;
}

async function resolveDefaultBranch(cwd: string, remote: string): Promise<string | null> {
  const { stdout } = await execAsync(`git branch -r`, { cwd });

  const branches = stdout
    .split('\n')
    .map(b => b.trim())
    .filter(b => b.startsWith(`${remote}/`))
    .map(b => b.replace(`${remote}/`, ''));

  if (branches.includes('main')) return 'main';
  if (branches.includes('master')) return 'master';

  return branches[0] || null;
}