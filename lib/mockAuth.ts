import { getRoles } from "@/lib/store/store";
import type { Permission, Role } from "@/lib/domain/types";

export const ROLE_HEADER = "x-ct-role";
export const DEFAULT_ROLE_ID = "role_platform";

/** Mock stand-in for real auth — v1 has no accounts. The role arrives in a header. */
export function currentRole(req: Request): Role {
  const id = req.headers.get(ROLE_HEADER) ?? DEFAULT_ROLE_ID;
  const roles = getRoles();
  return roles.find((r) => r.id === id) ?? roles[0];
}

export function can(role: Role, permission: Permission): boolean {
  return role.permissions.includes(permission);
}
