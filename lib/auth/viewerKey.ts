import AsyncStorage from '@react-native-async-storage/async-storage';
import { createId } from '@/lib/id';

const ANON_KEY = 'materialloop.viewer.anon';

/**
 * Stable viewer identity for distinct listing-view counts.
 * Logged-in: `u:<userId>`. Guest: persisted `a:<id>`.
 */
export async function getViewerKey(userId?: string | null): Promise<string> {
  if (userId) return `u:${userId}`;

  try {
    const existing = await AsyncStorage.getItem(ANON_KEY);
    if (existing && existing.startsWith('a:')) return existing;
  } catch {
    // fall through
  }

  const next = `a:${createId('view')}`;
  try {
    await AsyncStorage.setItem(ANON_KEY, next);
  } catch {
    // still return a key for this session
  }
  return next;
}
