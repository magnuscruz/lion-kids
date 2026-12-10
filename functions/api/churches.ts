import { PagesContext, json } from '../types';

export const onRequestGet = async ({ env }: PagesContext) => {
  if (!env.DB) {
    return json({ error: 'D1 binding DB not configured' }, 503);
  }
  const res = await env.DB.prepare('SELECT id, nome FROM churches ORDER BY nome ASC').all();
  return json({ churches: res.results });
};
