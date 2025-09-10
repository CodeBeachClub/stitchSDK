export class ExecutionDumper {
  static createDump(data: any): string {
    return JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        data: data,
      },
      null,
      2,
    );
  }

  static parseDump(dump: string): any {
    try {
      return JSON.parse(dump);
    } catch (error) {
      throw new Error(`Invalid execution dump: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  static validateDump(dump: string): boolean {
    try {
      const parsed = JSON.parse(dump);
      return parsed && typeof parsed === 'object' && 'timestamp' in parsed;
    } catch {
      return false;
    }
  }
}
