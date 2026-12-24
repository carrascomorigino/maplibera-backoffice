import { provideHttpClient, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { makeTrashedItem } from '../testing/fake-trash';
import { TrashBin } from './trash-bin';

describe('TrashBin', () => {
  let http: HttpTestingController;
  let onRestored: ReturnType<typeof vi.fn<(item: { id: string }) => void>>;
  let refreshList: ReturnType<typeof vi.fn<() => Promise<void>>>;
  let bin: TrashBin<{ id: string }>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    onRestored = vi.fn<(item: { id: string }) => void>();
    refreshList = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    bin = new TrashBin(TestBed.inject(HttpClient), '/api/news', onRestored, refreshList);
  });

  afterEach(() => http.verify());

  async function loadWith(...ids: string[]): Promise<void> {
    const loading = bin.load();
    http.expectOne('/api/news/trash').flush(ids.map((id) => makeTrashedItem({ id })));
    await loading;
  }

  it('reads nothing until load() is called', () => {
    expect(bin.items()).toEqual([]);
  });

  it('loads the trashed items', async () => {
    await loadWith('a', 'b');

    expect(bin.items().map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('restore() takes the item out of the trash and hands the live item over', async () => {
    await loadWith('a', 'b');

    const restoring = bin.restore('a');
    expect(bin.isPending('a')).toBe(true);
    const req = http.expectOne('/api/news/trash/a/restore');
    expect(req.request.method).toBe('POST');
    req.flush({ id: 'a' });
    await restoring;

    expect(bin.isPending('a')).toBe(false);
    expect(bin.items().map((item) => item.id)).toEqual(['b']);
    expect(onRestored).toHaveBeenCalledWith({ id: 'a' });
  });

  it('keeps the item in the trash when the restore fails', async () => {
    await loadWith('a');

    const restoring = bin.restore('a');
    http.expectOne('/api/news/trash/a/restore').flush({}, { status: 409, statusText: 'Conflict' });

    await expect(restoring).rejects.toMatchObject({ status: 409 });
    expect(bin.items()).toHaveLength(1);
    expect(onRestored).not.toHaveBeenCalled();
  });

  it('reads both lists again when the item is no longer in the trash', async () => {
    await loadWith('a', 'b');

    const restoring = bin.restore('a');
    const failure = expect(restoring).rejects.toMatchObject({ status: 404 });
    http.expectOne('/api/news/trash/a/restore').flush({}, { status: 404, statusText: 'Not Found' });
    await vi.waitFor(() => http.expectOne('/api/news/trash').flush([makeTrashedItem({ id: 'b' })]));
    await failure;

    expect(refreshList).toHaveBeenCalled();
    expect(bin.items().map((item) => item.id)).toEqual(['b']);
  });
});
