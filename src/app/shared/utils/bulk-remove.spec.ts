import { bulkRemove } from './bulk-remove';

describe('bulkRemove', () => {
  it('tries every id and returns only the failed ones', async () => {
    const remove = vi.fn((id: string) =>
      id === 'b' ? Promise.reject(new Error()) : Promise.resolve(),
    );

    expect(await bulkRemove(['a', 'b', 'c'], remove)).toEqual(['b']);
    expect(remove).toHaveBeenCalledTimes(3);
  });
});
