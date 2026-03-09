import { z } from "zod";
import { buildPaginationQuerySchema } from "../../utils/pagination";

export const employeeListQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 12,
  maxPageSize: 30
}).extend({
  search: z.string().trim().max(120).optional()
});

export const employeeProfileQuerySchema = buildPaginationQuerySchema({
  defaultPageSize: 12,
  maxPageSize: 30
});

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("A valid email address is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  department: z.string().trim().max(80).optional()
});

export const updateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  department: z.string().trim().max(80).optional()
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters")
});
