// unpdf ships types this project's module resolution cannot find. Only what we use.
declare module "unpdf" {
  export function getDocumentProxy(data: Uint8Array): Promise<object>;
  export function extractText(pdf: object, options: { mergePages: false }): Promise<{ totalPages: number; text: string[] }>;
}
