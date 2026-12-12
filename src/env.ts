export interface Env {
  DB: D1Database;
  ORIGIN: string;
  SECRET: string;
  SETUP_TOKEN: string;
}

export type App = { Bindings: Env };
