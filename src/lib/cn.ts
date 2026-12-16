import { clsx, type ClassValue } from "clsx";

/** Class names joined. No tailwind-merge (about 7 KB): Lite's components don't pass conflicting classes. */
export const cn = (...inputs: ClassValue[]) => clsx(inputs);
