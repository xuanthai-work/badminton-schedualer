export function hasErrorCode(err: unknown, code: string): boolean {
  return err instanceof Error && err.message.includes(code);
}
