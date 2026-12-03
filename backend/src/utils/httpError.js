export class HttpError extends Error {
  constructor(statusCode, message, code = "") {
    super(message);
    this.name = "HttpError";
    this.statusCode = Number(statusCode) || 500;
    // short machine-readable reason, so the shop can show the message in the customer's language
    if (code) this.code = code;
  }
}

export function badRequest(message) {
  return new HttpError(400, message);
}

export function unauthorized(message = "Nuk je i autorizuar.") {
  return new HttpError(401, message);
}
