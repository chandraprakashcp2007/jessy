import { SetMetadata } from "@nestjs/common";

/** Marks a route with the roles allowed to call it. */
export const ROLES_KEY = "ai:roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
