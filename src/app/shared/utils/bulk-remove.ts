/** Removes every id and returns the ids that failed, so the page can keep only those selected. */
export async function bulkRemove(
  ids: readonly string[],
  remove: (id: string) => Promise<void>,
): Promise<string[]> {
  const results = await Promise.allSettled(ids.map((id) => remove(id)));
  return ids.filter((_, index) => results[index].status === 'rejected');
}
