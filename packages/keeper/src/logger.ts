function ts(): string {
  return new Date().toISOString();
}

export const log = {
  info: (...args: unknown[]) => console.log(`[${ts()}] [info]`, ...args),
  warn: (...args: unknown[]) => console.warn(`[${ts()}] [warn]`, ...args),
  error: (...args: unknown[]) => console.error(`[${ts()}] [error]`, ...args),
};
