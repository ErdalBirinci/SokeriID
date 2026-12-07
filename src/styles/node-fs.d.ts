// The font test reads the stylesheet from disk; the app itself has no Node
// types, so only the two functions that test uses are declared here.
declare module "node:fs" {
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function existsSync(path: string): boolean;
}
declare module "node:path" {
  export function join(...parts: string[]): string;
}
declare const process: { cwd(): string };
