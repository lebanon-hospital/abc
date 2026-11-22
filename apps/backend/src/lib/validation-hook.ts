import type { Hook } from '@hono/zod-openapi'

/**
 * Flatten Zod validation failures into `{ error: string }` so every client
 * (dashboard/website) gets a readable message instead of a nested object
 * (`[object Object]` toasts). Pass to every `new OpenAPIHono({ defaultHook })`
 * — zod-openapi 0.18.x resolves the hook per-router at registration time, so
 * it does not inherit from the parent app.
 */
export const validationHook: Hook<any, any, any, any> = (result, c) => {
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join(' | ')
    return c.json({ error: details || 'Validation failed' }, 400)
  }
}
