import { exec } from 'node:child_process';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

export interface ProcessResult {
  stdout: string;
  stderr: string;
}

export interface ProcessExecutor {
  execute(command: string, cwd: string): Promise<ProcessResult>;
}

export class ProcessUtils implements ProcessExecutor {
  public async execute(command: string, cwd: string): Promise<ProcessResult> {
    const { stdout, stderr } = await execAsync(command, { cwd });

    return {
      stdout,
      stderr,
    };
  }
}
