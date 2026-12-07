// Zod Schemas định nghĩa cấu trúc dữ liệu cho dịch vụ từ vựng.
import { z } from 'zod'

export const BackendExampleSchema = z.object({
  e: z.string().optional(),
  v: z.string().optional(),
})

export const BackendMeaningSchema = z.object({
  pri: z.boolean().optional(),
  p: z.string().optional(),
  d: z.string().optional(),
  sm: z.string().optional(),
  ex: z.array(BackendExampleSchema).optional(),
})

export const LexicalItemSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  word: z.string().optional(),
  word_lowercase: z.string().optional(),
  pronunciation: z.string().nullable().optional(),
  cefr_level: z.string().optional(),
  lexical_type: z.string().optional(),
  primary_meaning: BackendMeaningSchema.nullable().optional(),
})

export const LexicalItemListSchema = z.union([
  z.array(LexicalItemSchema),
  z.object({ items: z.array(LexicalItemSchema) }),
  z.object({ data: z.array(LexicalItemSchema) }),
  z.object({ results: z.array(LexicalItemSchema) }),
])

export const DeckSchema = z.object({
  _id: z.string(),
  id: z.string().optional(),
  name: z.string().default(''),
  name_vi: z.string().nullable().optional(),
  title: z.string().optional(),
  description: z.string().nullable().optional(),
  description_vi: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  cefr_level: z.string().optional(),
  card_count: z.number().default(0),
  total_cards: z.number().optional(),
  visibility: z.string().optional(),
  is_public: z.boolean().optional(),
  creator_id: z.string().nullable().optional(),
  creator_name: z.string().optional(),
  forked_from_deck_id: z.string().nullable().optional(),
  author: z.string().optional(),
  user_id: z.string().nullable().optional(),
  enrollment_id: z.string().optional(),
  progress_percent: z.number().optional(),
  learning_count: z.number().optional(),
  mastered_count: z.number().optional(),
  creator_type: z.enum(['SYSTEM', 'USER']).or(z.string()).optional(),
  topic_id: z.any().nullable().optional(),
  settings: z.record(z.string(), z.any()).nullable().optional(),
  cards: z.array(z.any()).optional(),
  tags: z.array(z.string()).optional(),
  tags_vi: z.array(z.string()).optional(),
  category: z.string().optional(),
  total_users: z.number().optional(),
  rating_average: z.number().optional(),
  rating_count: z.number().optional(),
  save_count: z.number().optional(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  enrolled_at: z.string().nullable().optional(),
})

export const DeckListSchema = z.array(DeckSchema)

export const BackendTopicSchema = z.object({
  _id: z.string(),
  name_en: z.string(),
  name_vi: z.string(),
  slug: z.string(),
  description_en: z.string().optional(),
  description_vi: z.string().optional(),
  icon_url: z.string().optional(),
  lexical_count: z.number().default(0),
  cefr_level: z.string().default('A1'),
  is_featured: z.boolean().default(false),
  display_order: z.number().default(0),
}).passthrough()

export const BackendTopicListSchema = z.array(BackendTopicSchema)

export const BackendIpaSymbolSchema = z.object({
  id: z.string(),
  _id: z.string().optional(),
  symbol: z.string(),
  symbol_type: z.enum(['VOWEL', 'CONSONANT', 'DIPHTHONG']).or(z.string()),
  description_en: z.string().optional(),
  description_vi: z.string().optional(),
  example_word: z.string().default(''),
  example_word_ipa: z.string().default(''),
  audio_url: z.string().optional(),
  audio_url_us: z.string().optional(),
  audio_url_uk: z.string().optional(),
  example_audio_url: z.string().optional(),
  example_audio_url_us: z.string().optional(),
  example_audio_url_uk: z.string().optional(),
  related_symbols: z.array(z.string()).optional(),
  cefr_min_level: z.string().optional(),
})

export const BackendIpaSymbolListSchema = z.array(BackendIpaSymbolSchema)

export const BackendGrammarExampleSchema = z.object({
  sentence_en: z.string(),
  sentence_vi: z.string(),
  highlight: z.string().optional(),
  explanation: z.string().optional(),
}).passthrough()

export const BackendGrammarFormulaSchema = z.object({
  form_type: z.string(),
  form_label: z.string(),
  pattern: z.string(),
  explanation: z.string().optional(),
  examples: z.array(BackendGrammarExampleSchema).default([]),
}).passthrough()

export const BackendGrammarPointSchema = z.object({
  _id: z.string(),
  title_en: z.string(),
  title_vi: z.string(),
  slug: z.string(),
  category: z.string(),
  cefr_level: z.string(),
  description_en: z.string().optional(),
  description_vi: z.string().optional(),
  rule_en: z.string().optional(),
  rule_vi: z.string().optional(),
  structure_form: z.string().optional(),
  image_url: z.string().nullable().optional(),
  formula_details: z.array(BackendGrammarFormulaSchema).default([]),
  practice_links: z.array(z.object({
    topic_code: z.string(),
    scope_vi: z.string().optional(),
    scope_en: z.string().optional(),
  })).default([]),
  usage_notes: z.string().optional(),
  common_mistakes: z.string().optional(),
  examples: z.array(BackendGrammarExampleSchema).default([]),
  toeic_relevance: z.number().default(0),
  practice_count: z.number().default(0),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
}).passthrough()

export const BackendGrammarPointListSchema = z.array(BackendGrammarPointSchema)

export type LexicalItem = z.infer<typeof LexicalItemSchema>
export type Deck = z.infer<typeof DeckSchema>
export type BackendTopic = z.infer<typeof BackendTopicSchema>
export type BackendIpaSymbol = z.infer<typeof BackendIpaSymbolSchema>
export type BackendGrammarPoint = z.infer<typeof BackendGrammarPointSchema>

export const LookupResultItemSchema = z.object({
  id: z.string(),
  word: z.string(),
  ipa: z.string().optional(),
  pos: z.array(z.string()),
  cefr: z.string().optional(),
  meaning: z.string().optional(),
  matchType: z.enum(['exact', 'prefix', 'fuzzy']),
})

export const LookupResponseSchema = z.object({
  query: z.string(),
  results: z.array(LookupResultItemSchema),
  total: z.number(),
})

export type LookupResultItem = z.infer<typeof LookupResultItemSchema>
export type LookupResponse = z.infer<typeof LookupResponseSchema>

export const SearchHistoryItemSchema = z.object({
  _id: z.string(),
  vocabularyId: z.string().optional(),
  clicked_item_id: z.string().optional(),
  word: z.string().optional(),
  searchQuery: z.string().optional(),
  ipa: z.string().optional(),
  cefr: z.string().optional(),
  searchType: z.string().optional(),
  searchedAt: z.date().or(z.string()),
})

export const SearchHistoryResponseSchema = z.object({
  results: z.array(SearchHistoryItemSchema),
  total: z.number(),
})

export type SearchHistoryItem = z.infer<typeof SearchHistoryItemSchema>
export type SearchHistoryResponse = z.infer<typeof SearchHistoryResponseSchema>
