"""Domain errors raised by services and translated to HTTP responses in app.main."""


class AppError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFoundError(AppError):
    status_code = 404


class ConflictError(AppError):
    status_code = 409


class BadRequestError(AppError):
    status_code = 400


class AuthError(AppError):
    status_code = 401


class RateLimitedError(AppError):
    status_code = 429
