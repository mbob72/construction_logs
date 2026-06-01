declare module 'pg';

declare module 'express' {
  export interface Request {
    header(name: string): string | undefined;
  }
}
