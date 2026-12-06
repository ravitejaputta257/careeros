export type ApiMeta = {
  requestId: string;
  tenantId?: string;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
};

export type ApiSuccess<T> = {
  data: T;
  meta: ApiMeta;
};

export type ApiFieldError = {
  field: string;
  message: string;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: ApiFieldError[];
    requestId: string;
  };
};

export type HealthReport = {
  status: "ok" | "error";
  checks: Array<{
    name: string;
    status: "ok" | "error";
    detail: string;
  }>;
  checkedAt: string;
};
