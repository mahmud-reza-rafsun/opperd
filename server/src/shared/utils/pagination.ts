import { PaginationQuery } from "../../types/pagination.types";

// Sob list API-te ek-i pagination: ?page=1&limit=20 (limit max 100)
export function getPagination(query: PaginationQuery, defaultLimit = 10) {
  const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(String(query.limit || defaultLimit), 10) || defaultLimit),
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip, take: limit };
}

export function buildPaginationMeta(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
