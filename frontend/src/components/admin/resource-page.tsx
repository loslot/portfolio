"use client";

import { ResourceManager } from "./resource-manager";
import { RESOURCES } from "./resources";

/** Lets server page files render a resource manager by name (configs contain functions). */
export function ResourcePage({ name }: { name: keyof typeof RESOURCES }) {
  return <ResourceManager config={RESOURCES[name]} />;
}
