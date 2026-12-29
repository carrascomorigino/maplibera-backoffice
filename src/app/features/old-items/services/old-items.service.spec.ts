import { TestBed } from '@angular/core/testing';
import { makeTrashedItem } from '../../../shared/testing/fake-trash';
import { makeNewsItem } from '../../news/testing/fake-news-item-service';
import { makeFakeContent } from '../testing/provide-fake-content';
import { NothingDeletedError, OldItemsService } from './old-items.service';

const OLD = '2026-07-01T12:00:00.000Z';
const NEW = '2026-12-01T12:00:00.000Z';

describe('OldItemsService', () => {
  let content: ReturnType<typeof makeFakeContent>;
  let service: OldItemsService;

  beforeEach(() => {
    content = makeFakeContent();
    TestBed.configureTestingModule({ providers: content.providers });
    service = TestBed.inject(OldItemsService);
  });

  const ids = () => service.items().map(({ item }) => item.id);

  it('finds old drafts, paused items and trashed items, and nothing that is new or shown', async () => {
    content.news.seed([
      makeNewsItem({ id: 'old-draft', createdAt: OLD, updatedAt: NEW }),
      makeNewsItem({ id: 'new-draft', createdAt: NEW }),
      makeNewsItem({ id: 'old-pause', status: 'paused', pausedAt: OLD, updatedAt: NEW }),
      makeNewsItem({ id: 'shown', status: 'published', createdAt: OLD, updatedAt: OLD }),
    ]);
    content.news.trash.stored = [
      makeTrashedItem({ id: 'old-trash', status: 'published', trashedAt: OLD }),
      makeTrashedItem({ id: 'new-trash', status: 'published', createdAt: OLD, trashedAt: NEW }),
      makeTrashedItem({ id: 'old-draft-in-trash', createdAt: OLD, trashedAt: NEW }),
      makeTrashedItem({
        id: 'unfinished',
        status: 'published',
        trashedAt: NEW,
        deletionStartedAt: NEW,
      }),
    ];

    await service.check();

    expect(ids().sort()).toEqual([
      'old-draft',
      'old-draft-in-trash',
      'old-pause',
      'old-trash',
      'unfinished',
    ]);
  });

  it('looks in all six content types', async () => {
    const { sections, resources, news, organizations, professionals, publicFigures } = content;
    const all = [sections, resources, news, organizations, professionals, publicFigures];
    all.forEach(({ trash }, index) => {
      trash.stored = [makeTrashedItem({ id: `${index}`, createdAt: OLD })];
    });

    await service.check();

    expect(ids()).toEqual(['0', '1', '2', '3', '4', '5']);
    expect(service.checkFailed()).toBe(false);
  });

  it('says when one trash could not be read, and still shows the others', async () => {
    content.sections.trash.load.mockRejectedValueOnce(new Error('offline'));
    content.news.trash.stored = [makeTrashedItem({ createdAt: OLD })];

    await service.check();
    expect(service.checkFailed()).toBe(true);
    expect(ids()).toEqual(['a']);

    await service.check();
    expect(service.checkFailed()).toBe(false);
  });

  it('says when a live list could not be read', async () => {
    content.news.refresh.mockRejectedValueOnce(new Error('500'));

    await service.check();

    expect(service.checkFailed()).toBe(true);
  });

  it('keeps the list still until the deletion of a live item ends', async () => {
    content.news.seed([makeNewsItem({ id: 'n', createdAt: OLD })]);
    expect(ids()).toEqual(['n']);
    let finish!: () => void;
    content.news.trash.deleteForever.mockReturnValueOnce(
      new Promise((resolve) => (finish = () => resolve({ deletedPhotos: 0, keptPhotos: 0 }))),
    );

    const deleting = service.deleteForever(service.items()[0]);
    await vi.waitFor(() => expect(content.news.trash.deleteForever).toHaveBeenCalled());
    expect(content.news.items()).toEqual([]);
    expect(ids()).toEqual(['n']);

    finish();
    await deleting;
    expect(ids()).toEqual([]);
  });

  it('says that the list is not complete when the network drops between the two steps', async () => {
    content.news.seed([makeNewsItem({ id: 'n', createdAt: OLD })]);
    content.news.trash.deleteForever.mockRejectedValueOnce(new Error('offline'));
    content.news.trash.load.mockRejectedValueOnce(new Error('offline'));

    await expect(service.deleteForever(service.items()[0])).rejects.toThrow('offline');

    expect(service.checkFailed()).toBe(true);
  });

  it('moves a live item to the trash before it deletes it forever', async () => {
    content.news.seed([makeNewsItem({ id: 'n', createdAt: OLD })]);

    await service.deleteForever(service.items()[0]);

    expect(content.news.delete).toHaveBeenCalledWith('n');
    expect(content.news.trash.deleteForever).toHaveBeenCalledWith('n');
    expect(content.news.delete.mock.invocationCallOrder[0]).toBeLessThan(
      content.news.trash.deleteForever.mock.invocationCallOrder[0],
    );
  });

  it('does not move an item that is in the trash already', async () => {
    content.news.trash.stored = [makeTrashedItem({ createdAt: OLD })];
    await service.check();

    await service.deleteForever(service.items()[0]);

    expect(content.news.delete).not.toHaveBeenCalled();
    expect(content.news.trash.deleteForever).toHaveBeenCalledWith('a');
  });

  it('deletes nothing forever when the move to the trash fails', async () => {
    content.news.seed([makeNewsItem({ id: 'n', createdAt: OLD })]);
    content.news.delete.mockRejectedValueOnce(new Error('offline'));

    await expect(service.deleteForever(service.items()[0])).rejects.toThrow(NothingDeletedError);

    expect(content.news.trash.deleteForever).not.toHaveBeenCalled();
    expect(ids()).toEqual(['n']);
  });
});
