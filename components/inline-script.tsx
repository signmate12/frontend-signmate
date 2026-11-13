"use client";

/**
 * Renders a script that runs during HTML parsing (before first paint) but is
 * ignored on the client, where scripts rendered by React cannot execute.
 *
 * React warns in development whenever it creates a `<script>` element on the
 * client. Using a non-JavaScript `type` there makes React treat it as a data
 * block and skip the warning, while the server still emits `text/javascript`
 * so the browser runs it synchronously. `suppressHydrationWarning` covers the
 * intentional `type` mismatch during hydration.
 *
 * @see https://nextjs.org/docs/app/guides/preventing-flash-before-hydration
 */
export function InlineScript({ html, id }: { html: string; id?: string }) {
  return (
    <script
      id={id}
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
