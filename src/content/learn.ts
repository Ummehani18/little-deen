import type { ImageSourcePropType } from 'react-native';

import type { AudioSource } from '@/services/audio/audio-service';

/** Content for the three Learn activities. Edit this file to change the activities. */

// --- Match the Object ------------------------------------------------------------------
export type MatchObject = {
  id: string;
  name: string;
  /**
   * An approved spoken form of the name, for the device voice, if one has been checked. The
   * screen still shows `name`. Leave it out rather than guessing a phonetic spelling.
   */
  spokenText?: string;
  image: ImageSourcePropType;
  learned: string;
};

export const MATCH_OBJECTS: readonly MatchObject[] = [
  {
    id: 'quran',
    name: 'Quran',
    image: require('../assets/images/learn/objects/quran.webp'),
    learned: 'The Quran is the holy book of Islam. Muslims read it and learn from it.',
  },
  {
    id: 'prayer-mat',
    name: 'Prayer mat',
    image: require('../assets/images/learn/objects/prayer-mat.webp'),
    learned: 'A prayer mat gives us a clean place to pray. We face the Qiblah when we pray.',
  },
  {
    id: 'tasbeeh',
    name: 'Tasbeeh',
    image: require('../assets/images/learn/objects/tasbeeh.webp'),
    learned: 'Tasbeeh beads help us count when we remember Allah.',
  },
  {
    id: 'kaaba',
    name: 'Kaaba',
    image: require('../assets/images/learn/objects/kaaba.webp'),
    learned: 'The Kaaba is in Makkah. Muslims face it when they pray.',
  },
  {
    id: 'masjid-nabawi',
    name: 'Masjid an-Nabawi',
    image: require('../assets/images/learn/objects/masjid-nabawi.webp'),
    learned: "Masjid an-Nabawi is the Prophet's Mosque in Madinah. Its green dome is famous.",
  },
  {
    id: 'dates',
    name: 'Dates',
    image: require('../assets/images/learn/objects/dates.webp'),
    learned: 'Dates are a sweet fruit. Many Muslims break their fast with dates in Ramadan.',
  },
];

// --- Listen and Identify ---------------------------------------------------------------
export type ListenWord = {
  id: string;
  label: string;
  meaning: string;
  /**
   * The verified recording of this word being said. It is `null` until a recording is supplied.
   * To add one, put the file in `src/assets/audio/listen/` and set it here, for example
   * `audio: require('../assets/audio/listen/masjid.mp3')`.
   */
  audio: AudioSource | null;
};

export const LISTEN_WORDS: readonly ListenWord[] = [
  { id: 'masjid', label: 'Masjid', meaning: 'A masjid is a place where Muslims pray together.', audio: null },
  { id: 'quran', label: 'Quran', meaning: 'The Quran is the holy book of Islam.', audio: null },
  { id: 'salah', label: 'Salah', meaning: 'Salah is the Muslim prayer.', audio: null },
  { id: 'wudu', label: 'Wudu', meaning: 'Wudu is the washing we do before we pray.', audio: null },
  { id: 'sawm', label: 'Sawm', meaning: 'Sawm is fasting, like Muslims do in Ramadan.', audio: null },
];

// --- Arrange Pictures in Order: Wudu ---------------------------------------------------
export type WuduStep = {
  id: string;
  title: string;
  /** An approved spoken form of the title, if one has been checked. The screen shows `title`. */
  spokenText?: string;
  image: ImageSourcePropType;
  /** What the child is told when the sequence is complete. */
  explanation: string;
};

/**
 * The order of wudu. It follows Quran 5:6 (face, arms to the elbows, wiping the head, feet to
 * the ankles) and the description of wudu in Sahih al-Bukhari 159 (hadith of Uthman ibn Affan:
 * hands, mouth, nose, face, arms, wiping the head, feet), with washing three times as the sunnah.
 * Beginning with the intention and Bismillah, and wiping the ears with the head, are sunnah
 * practices taught alongside it.
 */
export const WUDU_STEPS: readonly WuduStep[] = [
  {
    id: 'intention',
    title: 'Say Bismillah',
    image: require('../assets/images/learn/wudu/step-1.webp'),
    explanation: 'Make the intention in your heart to pray, and begin by saying Bismillah.',
  },
  {
    id: 'hands',
    title: 'Wash your hands',
    image: require('../assets/images/learn/wudu/step-2.webp'),
    explanation: 'Wash both hands up to the wrists, three times.',
  },
  {
    id: 'mouth',
    title: 'Rinse your mouth',
    image: require('../assets/images/learn/wudu/step-3.webp'),
    explanation: 'Take water into your mouth and rinse it, three times.',
  },
  {
    id: 'nose',
    title: 'Clean your nose',
    image: require('../assets/images/learn/wudu/step-4.webp'),
    explanation: 'Sniff a little water into your nose and blow it out, three times.',
  },
  {
    id: 'face',
    title: 'Wash your face',
    image: require('../assets/images/learn/wudu/step-5.webp'),
    explanation: 'Wash your whole face, three times.',
  },
  {
    id: 'arms',
    title: 'Wash your arms',
    image: require('../assets/images/learn/wudu/step-6.webp'),
    explanation: 'Wash the right arm up to the elbow, then the left arm, three times each.',
  },
  {
    id: 'head',
    title: 'Wipe your head',
    image: require('../assets/images/learn/wudu/step-7.webp'),
    explanation: 'Wipe over your head with wet hands. Then wipe your ears.',
  },
  {
    id: 'feet',
    title: 'Wash your feet',
    image: require('../assets/images/learn/wudu/step-8.webp'),
    explanation: 'Wash the right foot up to the ankle, then the left foot, three times each.',
  },
];

export const WUDU_SOURCE_NOTE =
  'Order based on Quran 5:6 and the hadith of Uthman ibn Affan in Sahih al-Bukhari 159. A parent or teacher can check it against the family’s own school of thought.';

export const WUDU_LEARNED =
  'Wudu is the washing Muslims do before they pray. We wash in a set order, and the water makes us clean and ready for salah.';
