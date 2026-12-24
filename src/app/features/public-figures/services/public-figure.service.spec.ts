import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { PublicFigureCreateInput, PublicFigureService } from './public-figure.service';
import { PublicFigure } from '../models/public-figure.model';

const BASE_URL = '/backend/public-figures';

function createInput(overrides: Partial<PublicFigureCreateInput> = {}): PublicFigureCreateInput {
  return {
    group: 'activist',
    slug: 'figure-one',
    sharedFields: {
      images: [{ url: 'https://example.com/l.png' }],
      sourceUrl: 'https://example.com/interview',
      sourceDate: '2026-03-01',
      socialLinks: {},
    },
    language: 'en',
    translation: { name: 'Figure One', bio: 'Desc' },
    ...overrides,
  };
}

function figure(overrides: Partial<PublicFigure> = {}): PublicFigure {
  return {
    id: 'o1',
    slug: 'figure-one',
    group: 'activist',
    status: 'draft',
    order: 0,
    images: [{ url: 'https://example.com/l.png' }],
    sourceUrl: 'https://example.com/interview',
    sourceDate: '2026-03-01',
    socialLinks: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    translations: { en: { name: 'Figure One', bio: 'Desc' } },
    ...overrides,
  };
}

describe('PublicFigureService', () => {
  let service: PublicFigureService;
  let httpMock: HttpTestingController;

  async function setup(initial: PublicFigure[] = []): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/backend' },
      ],
    });
    service = TestBed.inject(PublicFigureService);
    httpMock = TestBed.inject(HttpTestingController);

    const req = httpMock.expectOne(BASE_URL);
    expect(req.request.method).toBe('GET');
    req.flush(initial);
    await Promise.resolve();
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('fetches publicFigures from the backend on construction', async () => {
    await setup([figure()]);

    expect(service.publicFigures()).toEqual([figure()]);
  });

  it('POSTs the input on create and appends the returned figure', async () => {
    await setup([]);

    const promise = service.create(createInput());
    const req = httpMock.expectOne(BASE_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(createInput());
    req.flush(figure());

    await expect(promise).resolves.toEqual(figure());
    expect(service.publicFigures()).toEqual([figure()]);
  });

  it('PUTs to /:id/translations on saveTranslation and replaces the figure', async () => {
    await setup([figure()]);
    const updated = figure({ translations: { en: { name: 'Renamed', bio: 'Desc' } } });

    const promise = service.saveTranslation('o1', 'en', updated.translations.en!, 'figure-one');
    const req = httpMock.expectOne(`${BASE_URL}/o1/translations`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      language: 'en',
      translation: updated.translations.en,
      newSlug: 'figure-one',
    });
    req.flush(updated);

    await expect(promise).resolves.toEqual(updated);
  });

  it('DELETEs /:id/translations/:language on removeTranslation', async () => {
    await setup([figure()]);
    const updated = figure({ translations: {} });

    const promise = service.removeTranslation('o1', 'en');
    const req = httpMock.expectOne(`${BASE_URL}/o1/translations/en`);
    expect(req.request.method).toBe('DELETE');
    req.flush(updated);

    await expect(promise).resolves.toEqual(updated);
  });

  it('PATCHes /:id/shared-fields on updateSharedFields', async () => {
    await setup([figure()]);
    const sharedFields = {
      images: [{ url: 'https://example.com/new.png' }],
      sourceUrl: 'https://example.com/interview',
      sourceDate: '2026-03-01',
      socialLinks: {},
    };
    const updated = figure({ images: sharedFields.images });

    const promise = service.updateSharedFields('o1', sharedFields);
    const req = httpMock.expectOne(`${BASE_URL}/o1/shared-fields`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ sharedFields });
    req.flush(updated);

    await expect(promise).resolves.toEqual(updated);
  });

  it('DELETEs /:id on delete and removes the figure from the list', async () => {
    await setup([figure({ id: 'a' }), figure({ id: 'b' })]);

    const promise = service.delete('a');
    const req = httpMock.expectOne(`${BASE_URL}/a`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    await promise;
    expect(service.publicFigures().map((o) => o.id)).toEqual(['b']);
  });

  it('publish/pause POST to /:id/publish and /:id/pause', async () => {
    await setup([figure()]);

    const publishPromise = service.publish('o1');
    httpMock.expectOne(`${BASE_URL}/o1/publish`).flush(figure({ status: 'published' }));
    await expect(publishPromise).resolves.toMatchObject({ status: 'published' });

    const pausePromise = service.pause('o1');
    httpMock.expectOne(`${BASE_URL}/o1/pause`).flush(figure({ status: 'paused' }));
    await expect(pausePromise).resolves.toMatchObject({ status: 'paused' });
  });

  it('reorder POSTs the ordered ids and rewrites local order', async () => {
    await setup([figure({ id: 'a', order: 0 }), figure({ id: 'b', order: 1 })]);

    const promise = service.reorder(['b', 'a']);
    const req = httpMock.expectOne(`${BASE_URL}/reorder`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ orderedIds: ['b', 'a'] });
    req.flush(null);
    await promise;

    const byId = new Map(service.publicFigures().map((o) => [o.id, o.order]));
    expect(byId.get('b')).toBe(0);
    expect(byId.get('a')).toBe(1);
  });

  it('exposes publicFigures sorted by order', async () => {
    await setup([figure({ id: 'a', order: 1 }), figure({ id: 'b', order: 0 })]);

    expect(service.publicFigures().map((o) => o.id)).toEqual(['b', 'a']);
  });

  it('rejects when the backend responds with an error', async () => {
    await setup([]);

    const promise = service.create(createInput());
    httpMock
      .expectOne(BASE_URL)
      .flush({ error: 'ConflictError' }, { status: 409, statusText: 'Conflict' });

    await expect(promise).rejects.toBeTruthy();
  });

  it('puts a restored item back in the list', async () => {
    await setup([figure({ id: 'a' })]);

    const promise = service.trash.restore('b');
    httpMock.expectOne(`${BASE_URL}/trash/b/restore`).flush(figure({ id: 'b' }));
    await promise;

    expect(service.publicFigures().map((entry) => entry.id)).toEqual(['a', 'b']);
  });
});
