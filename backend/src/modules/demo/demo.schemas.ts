import { z } from "zod";

export const demoAccessSchema = z.object({
  role: z.enum(["admin", "employee"]),
  deviceHash: z.string().min(16, "Device fingerprint is required"),
  browserToken: z.string().min(16, "Browser token is required")
});

export type DemoAccessInput = z.infer<typeof demoAccessSchema>;
