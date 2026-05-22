export function getApiError(e: unknown): string | undefined {
  const message = (
    e as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;

  if (!message) return undefined;
  if (Array.isArray(message)) return message.join(", ");
  return message;
}
