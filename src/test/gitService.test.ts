import * as assert from 'assert';
import { GitService } from '../services/GitService';
import { BranchStatus } from '../models/BranchStatus';
import { ProcessExecutor } from '../utils/ProcessUtils';

class FakeProcessExecutor implements ProcessExecutor {
  constructor(private readonly responses: Map<string, string>) {}

  public async execute(command: string): Promise<{ stdout: string; stderr: string }> {
    const response = this.responses.get(command);

    if (response === undefined) {
      throw new Error(`Unexpected command: ${command}`);
    }

    return {
      stdout: response,
      stderr: '',
    };
  }
}

suite('GitService', () => {
  test('returns null for main branch', async () => {
    const executor = new FakeProcessExecutor(new Map([
      ['git rev-parse --abbrev-ref HEAD', 'main\n'],
    ]));
    const gitService = new GitService(executor);

    const status = await gitService.getBranchStatus('/tmp/repo');

    assert.strictEqual(status, null);
  });

  test('returns branch status for non-main branch', async () => {
    const executor = new FakeProcessExecutor(new Map([
      ['git rev-parse --abbrev-ref HEAD', 'feature\n'],
      ['git remote', 'origin\n'],
      ['git fetch origin', ''],
      ['git branch -r', 'origin/main\norigin/master\n'],
      ['git rev-list --count HEAD..origin/main', '3\n'],
    ]));
    const gitService = new GitService(executor);

    const status = await gitService.getBranchStatus('/tmp/repo');

    assert.ok(status instanceof BranchStatus);
    assert.strictEqual(status?.branch, 'feature');
    assert.strictEqual(status?.remote, 'origin');
    assert.strictEqual(status?.defaultBranch, 'main');
    assert.strictEqual(status?.behind, 3);
  });
});
