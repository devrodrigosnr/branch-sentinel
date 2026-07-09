export class BranchStatus {
  constructor(
    public readonly branch: string,
    public readonly remote: string,
    public readonly defaultBranch: string,
    public readonly behind: number
  ) {}
}
