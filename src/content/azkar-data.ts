import raw from './azkar.json';
import { parseAzkarContent } from './azkar-content';

/** The Daily Azkar content, read from `azkar.json` and checked once when the app loads. */
export const AZKAR = parseAzkarContent(raw);
