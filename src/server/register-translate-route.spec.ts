import type { Express } from 'express';
import { registerTranslateRoute } from './register-translate-route';

describe('registerTranslateRoute', () => {
  afterEach(() => vi.unstubAllEnvs());

  function register(): ReturnType<typeof vi.fn> {
    const post = vi.fn();
    registerTranslateRoute({ post } as unknown as Express);
    return post;
  }

  it('adds no route unless AUTO_TRANSLATE is true', () => {
    vi.stubEnv('AUTO_TRANSLATE', '');
    expect(register()).not.toHaveBeenCalled();
  });

  it('adds the route when AUTO_TRANSLATE is true', () => {
    vi.stubEnv('AUTO_TRANSLATE', 'true');
    vi.stubEnv('GEMINI_API_KEY', 'test');
    expect(register()).toHaveBeenCalledWith('/api/translate', expect.any(Function));
  });
});
