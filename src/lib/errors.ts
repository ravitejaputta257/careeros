import type { ApiFieldError } from "@/types/api";

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: ApiFieldError[];

  constructor(options: {
    code: string;
    message: string;
    status: number;
    details?: ApiFieldError[];
  }) {
    super(options.message);
    this.name = new.target.name;
    this.code = options.code;
    this.status = options.status;
    this.details = options.details;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication is required.") {
    super({ code: "AUTH_REQUIRED", message, status: 401 });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have access to this resource.") {
    super({ code: "FORBIDDEN", message, status: 403 });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super({ code: "NOT_FOUND", message, status: 404 });
  }
}

export class ConflictError extends AppError {
  constructor(message = "The request conflicts with current state.") {
    super({ code: "CONFLICT", message, status: 409 });
  }
}

export class ValidationError extends AppError {
  constructor(details: ApiFieldError[], message = "One or more fields are invalid.") {
    super({ code: "VALIDATION_ERROR", message, status: 422, details });
  }
}

export class ImpersonationReadOnlyError extends AppError {
  constructor(message = "This action is unavailable in read-only support view.") {
    super({ code: "IMPERSONATION_READ_ONLY", message, status: 403 });
  }
}
