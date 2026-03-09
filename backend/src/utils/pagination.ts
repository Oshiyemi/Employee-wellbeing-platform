import { z } from "zod";

const coercePositiveInt = (label: string, minimum: number, maximum: number, fallback: number) =>
  z.preprocess((value) => {
    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string" && value.trim() !== "") {
      return Number(value);
    }

    return undefined;
  }, z.number({ invalid_type_error: `${label} must be a number` }).int().min(minimum).max(maximum).default(fallback));

export const buildPaginationQuerySchema = (options?: {
  defaultPage?: number;
  defaultPageSize?: number;
  maxPageSize?: number;
}) => {
  const defaultPage = options?.defaultPage ?? 1;
  const defaultPageSize = options?.defaultPageSize ?? 10;
  const maxPageSize = options?.maxPageSize ?? 25;

  return z.object({
    page: coercePositiveInt("Page", 1, 10_000, defaultPage),
    pageSize: coercePositiveInt("Page size", 1, maxPageSize, defaultPageSize)
  });
};

export type PaginationInput = {
  page: number;
  pageSize: number;
};

export const resolvePagination = ({ page, pageSize }: PaginationInput) => ({
  page,
  pageSize,
  skip: (page - 1) * pageSize,
  take: pageSize
});

export const buildPaginationMeta = ({
  total,
  page,
  pageSize
}: PaginationInput & {
  total: number;
}) => {
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);

  return {
    page,
    pageSize,
    total,
    totalPages,
    hasPreviousPage: page > 1,
    hasNextPage: page < totalPages
  };
};
