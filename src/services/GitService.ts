import { Constants } from '../config/Constants';
import { IGitService } from '../interfaces/IGitService';
import { BranchStatus } from '../models/BranchStatus';
import { ProcessExecutor } from '../utils/ProcessUtils';

interface ModifiedFilesAnalysis {
  currentBranchFiles: string[];
  defaultBranchFiles: string[];
  commonFiles: string[];
}

export class GitService implements IGitService {
  constructor(private readonly processExecutor: ProcessExecutor) {}

  public async getBranchStatus(cwd: string): Promise<BranchStatus | null> {
    try {
      const branch = await this.getCurrentBranch(cwd);

      if (
        !branch ||
        Constants.MAIN_BRANCH_NAMES.includes(
          branch as (typeof Constants.MAIN_BRANCH_NAMES)[number],
        )
      ) {
        return null;
      }

      console.log("Branch:", branch);

      const remote = await this.getRemoteName(cwd);

      if (!remote) {
        console.log("Nenhum remote encontrado");
        return null;
      }

      console.log("Remote:", remote);

      await this.fetchRemote(cwd, remote);

      const defaultBranch = await this.resolveDefaultBranch(cwd, remote);

      if (!defaultBranch) {
        console.log("Nenhuma branch remota encontrada");
        return null;
      }

      console.log("Default branch:", defaultBranch);

      const behind = await this.getBehindCount(cwd, remote, defaultBranch);

      const fileAnalysis = await this.analyzeModifiedFiles(
        cwd,
        remote,
        defaultBranch,
      );

      console.log("Current files:", fileAnalysis.currentBranchFiles);
      console.log("Default files:", fileAnalysis.defaultBranchFiles);
      console.log("Common files:", fileAnalysis.commonFiles);

      console.log("Behind:", behind);

      return new BranchStatus(
        branch,
        remote,
        defaultBranch,
        behind,
        fileAnalysis.currentBranchFiles,
        fileAnalysis.defaultBranchFiles,
        fileAnalysis.commonFiles,
      );
    } catch (error) {
      console.error("Erro real:", error);
      return null;
    }
  }

  private async getCurrentBranch(cwd: string): Promise<string | null> {
    const { stdout } = await this.processExecutor.execute(
      "git rev-parse --abbrev-ref HEAD",
      cwd,
    );
    const branch = stdout.trim();

    return branch || null;
  }

  private async getRemoteName(cwd: string): Promise<string | null> {
    const { stdout } = await this.processExecutor.execute("git remote", cwd);
    const remotes = stdout
      .split("\n")
      .map((remote) => remote.trim())
      .filter(Boolean);

    return remotes[0] || null;
  }

  private async fetchRemote(cwd: string, remote: string): Promise<void> {
    await this.processExecutor.execute(`git fetch ${remote}`, cwd);
  }

  private async resolveDefaultBranch(
    cwd: string,
    remote: string,
  ): Promise<string | null> {
    const { stdout } = await this.processExecutor.execute("git branch -r", cwd);
    const branches = stdout
      .split("\n")
      .map((branch) => branch.trim())
      .filter(Boolean)
      .filter((branch) => branch.startsWith(`${remote}/`))
      .map((branch) => branch.replace(`${remote}/`, ""));

    if (branches.includes("main")) {
      return "main";
    }

    if (branches.includes("master")) {
      return "master";
    }

    return branches[0] || null;
  }

  private async getBehindCount(
    cwd: string,
    remote: string,
    defaultBranch: string,
  ): Promise<number> {
    const { stdout } = await this.processExecutor.execute(
      `git rev-list --count HEAD..${remote}/${defaultBranch}`,
      cwd,
    );

    return Number.parseInt(stdout.trim(), 10);
  }

  private async getMergeBase(
    cwd: string,
    remote: string,
    defaultBranch: string,
  ): Promise<string> {
    const { stdout } = await this.processExecutor.execute(
      `git merge-base HEAD ${remote}/${defaultBranch}`,
      cwd,
    );

    return stdout.trim();
  }

  private async getCurrentBranchFiles(
    cwd: string,
    mergeBase: string,
  ): Promise<string[]> {
    const { stdout } = await this.processExecutor.execute(
      `git diff --name-only ${mergeBase} HEAD`,
      cwd,
    );

    const committedFiles = stdout
      .split("\n")
      .map((file) => file.trim())
      .filter(Boolean);

    const workingTreeFiles = await this.getWorkingTreeFiles(cwd);

    return [...new Set([...committedFiles, ...workingTreeFiles])];
  }

  private async getDefaultBranchFiles(
    cwd: string,
    mergeBase: string,
    remote: string,
    defaultBranch: string,
  ): Promise<string[]> {
    const { stdout } = await this.processExecutor.execute(
      `git diff --name-only ${mergeBase} ${remote}/${defaultBranch}`,
      cwd,
    );

    return stdout
      .split("\n")
      .map((file) => file.trim())
      .filter(Boolean);
  }

  private getCommonFiles(
    currentBranchFiles: string[],
    defaultBranchFiles: string[],
  ): string[] {
    const defaultFilesSet = new Set(defaultBranchFiles);

    return currentBranchFiles.filter((file) => defaultFilesSet.has(file));
  }

  private async analyzeModifiedFiles(
    cwd: string,
    remote: string,
    defaultBranch: string,
  ): Promise<ModifiedFilesAnalysis> {
    console.log(">>> analyzeModifiedFiles");
    const mergeBase = await this.getMergeBase(cwd, remote, defaultBranch);

    const currentBranchFiles = await this.getCurrentBranchFiles(cwd, mergeBase);

    const defaultBranchFiles = await this.getDefaultBranchFiles(
      cwd,
      mergeBase,
      remote,
      defaultBranch,
    );

    const commonFiles = this.getCommonFiles(
      currentBranchFiles,
      defaultBranchFiles,
    );

    return {
      currentBranchFiles,
      defaultBranchFiles,
      commonFiles,
    };
  }

  private async getWorkingTreeFiles(cwd: string): Promise<string[]> {
    const { stdout } = await this.processExecutor.execute(
      "git diff --name-only",
      cwd,
    );

    return stdout
      .split("\n")
      .map((file) => file.trim())
      .filter(Boolean);
  }
}
