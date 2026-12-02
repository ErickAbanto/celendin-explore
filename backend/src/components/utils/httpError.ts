export type HttpErrorExtra = Record<string, string | number | boolean>;

export class HttpError extends Error {
  public readonly status: number;
  public readonly extra: HttpErrorExtra;

  constructor(status: number, message: string, extra: HttpErrorExtra = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.extra = extra;
  }
}
