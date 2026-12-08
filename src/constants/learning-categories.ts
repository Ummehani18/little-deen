import { CategoryColors } from '@/constants/theme';

export const LearningCategories = [
  {
    id: 'islamic-knowledge',
    title: 'Islamic Knowledge',
    description: 'Curious questions about faith and good character.',
    color: CategoryColors.islamicKnowledge,
    mark: 'K',
  },
  {
    id: 'word-quest',
    title: 'Word Quest',
    description: 'A playful place for new words and meanings.',
    color: CategoryColors.wordQuest,
    mark: 'W',
  },
  {
    id: 'tasbeeh-garden',
    title: 'Tasbeeh Garden',
    description: 'Remember Allah with gentle daily practice.',
    color: CategoryColors.tasbeehGarden,
    mark: 'T',
  },
  {
    id: 'story-garden',
    title: 'Story Garden',
    description: 'Stories with kindness and courage.',
    color: CategoryColors.storyGarden,
    mark: 'S',
  },
  {
    id: 'dua-garden',
    title: 'Dua Garden',
    description: 'Little words for everyday moments.',
    color: CategoryColors.duaGarden,
    mark: 'D',
  },
  {
    id: 'quran-corner',
    title: 'Quran Corner',
    description: 'A calm space for future Quran learning.',
    color: CategoryColors.quranCorner,
    mark: 'Q',
  },
  {
    id: 'activities',
    title: 'Activities',
    description: 'Playful ways to notice, learn and grow.',
    color: CategoryColors.activities,
    mark: 'A',
  },
] as const;
