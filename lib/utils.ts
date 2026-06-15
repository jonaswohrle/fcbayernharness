import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge conditional class names and resolve Tailwind conflicts (the standard
 * shadcn helper). `twMerge` ensures a later utility wins over an earlier one in
 * the same group, e.g. `cn("px-2", "px-4")` => `"px-4"`.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
