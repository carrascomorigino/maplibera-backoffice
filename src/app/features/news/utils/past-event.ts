import { NewsCategory } from '../models/news-item.model';

/** True when the event day is over. `eventDate` is the start day and there is no end date yet, so
 * an event of several days counts as past from its second day. `today` is `YYYY-MM-DD`. */
export function isPastEvent(
  item: { category: NewsCategory; eventDate?: string | null },
  today: string,
): boolean {
  return item.category === 'event' && !!item.eventDate && item.eventDate.slice(0, 10) < today;
}
