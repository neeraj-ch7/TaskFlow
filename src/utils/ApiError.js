/**
 * Custom error class that carries an HTTP status code.
 * Any layer (model, service, controller) can throw this and it will be
 * caught and formatted correctly by the centralized error handler.
 */
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
