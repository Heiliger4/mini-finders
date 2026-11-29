// The app has a `pages/` folder only for the /api route (see pages/api/[...path].ts).
// Its presence makes Next type these hooks as nullable, which is only true for pages
// rendered from `pages/`. Every page here is in `app/`, so they are never null.
import {
  useParams as useNextParams,
  usePathname as useNextPathname,
  useSearchParams as useNextSearchParams,
  type ReadonlyURLSearchParams,
} from "next/navigation";

export function useSearchParams(): ReadonlyURLSearchParams {
  return useNextSearchParams() as ReadonlyURLSearchParams;
}

export function usePathname(): string {
  return useNextPathname() ?? "/";
}

export function useParams<T extends Record<string, string | string[]> = Record<string, string | string[]>>(): T {
  return (useNextParams<T>() ?? {}) as T;
}
