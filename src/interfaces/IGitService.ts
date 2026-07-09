import { BranchStatus } from '../models/BranchStatus';

export interface IGitService {
  getBranchStatus(cwd: string): Promise<BranchStatus | null>;
}
