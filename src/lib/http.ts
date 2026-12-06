import { NextResponse } from "next/server";
import type { ApiErrorBody, ApiMeta, ApiSuccess } from "@/types/api";
import { AppError } from "@/lib/errors";
import { createRequestId } from "@/lib/request-id";

type ResponseOptions = {
  requestId?: string;
  tenantId?: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
};

function createMeta(options?: ResponseOptions): ApiMeta {
  return {
    requestId: options?.requestId ?? createRequestId(),
    ...(options?.tenantId ? { tenantId: options.tenantId } : {}),
    ...(options?.page !== undefined ? { page: options.page } : {}),
    ...(options?.pageSize !== undefined ? { pageSize: options.pageSize } : {}),
    ...(options?.total !== undefined ? { total: options.total } : {}),
    ...(options?.totalPages !== undefined ? { totalPages: options.totalPages } : {}),
  };
}

export function ok<T>(data: T, options?: ResponseOptions): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    {
      data,
      meta: createMeta(options),
    },
    { status: 200 },
  );
}

export function created<T>(data: T, options?: ResponseOptions): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    {
      data,
      meta: createMeta(options),
    },
    { status: 201 },
  );
}

export function accepted<T>(data: T, options?: ResponseOptions): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    {
      data,
      meta: createMeta(options),
    },
    { status: 202 },
  );
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

export function errorResponse(
  error: unknown,
  options?: ResponseOptions,
): NextResponse<ApiErrorBody> {
  const requestId = options?.requestId ?? createRequestId();

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
          requestId,
        },
      },
      { status: error.status },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
        requestId,
      },
    },
    { status: 500 },
  );
}
