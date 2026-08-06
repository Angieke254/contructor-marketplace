import { Role } from "@prisma/client";

export { Role };

export const ROLE_HOME: Record<Role, string> = {
  [Role.CLIENT]: "/client",
  [Role.CONTRACTOR]: "/contractor",
  [Role.ADMIN]: "/admin",
};

export function isRole(value: unknown): value is Role {
  return value === Role.CLIENT || value === Role.CONTRACTOR || value === Role.ADMIN;
}
