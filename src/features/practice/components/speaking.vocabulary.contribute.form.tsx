'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2, PlusCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/button'
import { speakingVocabularyService } from '@/features/practice/services/speaking-vocabulary.service'
import type { SpeakingWordDetail } from '@/features/practice/types/speaking-vocabulary'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

function splitCommaList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function SpeakingVocabularyContributeForm({
  initialWord,
  vi,
  disabled,
  onCreated,
}: {
  initialWord: string
  vi: boolean
  disabled?: boolean
  onCreated: (created: SpeakingWordDetail) => void
}) {
  useUiLanguage()
  const [expanded, setExpanded] = useState(false)
  const [word, setWord] = useState(initialWord)
  const [lexicalType, setLexicalType] = useState('word')
  const [cefrLevel, setCefrLevel] = useState('B1')
  const [pronunciation, setPronunciation] = useState('')
  const [partOfSpeech, setPartOfSpeech] = useState('noun')
  const [shortMeaningVi, setShortMeaningVi] = useState('')
  const [definitionVi, setDefinitionVi] = useState('')
  const [exampleEn, setExampleEn] = useState('')
  const [exampleVi, setExampleVi] = useState('')
  const [synonyms, setSynonyms] = useState('')
  const [antonyms, setAntonyms] = useState('')
  const [collocations, setCollocations] = useState('')

  const contribute = useMutation({
    mutationFn: () =>
      speakingVocabularyService.contribute({
        word: word.trim(),
        lexical_type: lexicalType,
        cefr_level: cefrLevel,
        pronunciation: pronunciation.trim() || undefined,
        meanings: [
          {
            part_of_speech: partOfSpeech,
            definition_vi: definitionVi.trim(),
            short_meaning_vi: shortMeaningVi.trim() || undefined,
            synonyms: splitCommaList(synonyms),
            antonyms: splitCommaList(antonyms),
            collocations: splitCommaList(collocations),
            examples:
              exampleEn.trim() || exampleVi.trim()
                ? [{ sentence_en: exampleEn.trim(), sentence_vi: exampleVi.trim() }]
                : [],
          },
        ],
      }),
    onSuccess: (created) => {
      onCreated(created)
    },
  })

  if (!expanded) {
    return (
      <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
        <p className="text-text-primary leading-relaxed">
          {vi
            ? `Từ “${initialWord}” không có trong từ điển hệ thống. Bạn có muốn đóng góp từ này bổ sung vào từ điển hệ thống không?`
            : `“${initialWord}” is not in the system dictionary. Would you like to contribute this word to the system dictionary?`}
        </p>
        <p className="text-xs text-text-secondary">
          {vi
            ? 'Hệ thống sẽ tự động tạo phát âm US & UK, lưu vào Sổ tay của bạn và gửi quản trị viên duyệt.'
            : 'The system will auto-generate US & UK audio, save it to your notebook, and submit it for admin review.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setWord(initialWord)
              setExpanded(true)
            }}
          >
            <PlusCircle size={15} className="mr-1.5" />
            {vi ? 'Đóng góp từ này vào từ điển' : 'Contribute this word'}
          </Button>
        </div>
      </div>
    )
  }

  const canSubmit = Boolean(word.trim() && definitionVi.trim() && !contribute.isPending && !disabled)

  return (
    <div className="space-y-3 rounded-xl border border-primary/30 bg-surface-subtle/60 p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-semibold text-primary">
          <Sparkles size={15} />
          {vi ? 'Đóng góp từ vựng mới vào hệ thống' : 'Contribute new dictionary entry'}
        </span>
        <button
          type="button"
          className="text-xs text-text-secondary hover:text-text-primary"
          onClick={() => setExpanded(false)}
          disabled={contribute.isPending}
        >
          {vi ? 'Thu gọn' : 'Cancel'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Từ vựng *' : 'Word *'}
          </span>
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            maxLength={120}
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Phiên âm IPA' : 'IPA pronunciation'}
          </span>
          <input
            value={pronunciation}
            onChange={(e) => setPronunciation(e.target.value)}
            placeholder="/ɪɡˈzæmpəl/"
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Loại mục từ' : 'Lexical type'}
          </span>
          <select
            value={lexicalType}
            onChange={(e) => setLexicalType(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm"
          >
            <option value="word">Word</option>
            <option value="phrase">Phrase</option>
            <option value="phrasal_verb">Phrasal verb</option>
            <option value="idiom">Idiom</option>
            <option value="collocation">Collocation</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">CEFR</span>
          <select
            value={cefrLevel}
            onChange={(e) => setCefrLevel(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm"
          >
            {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Từ loại' : 'Part of speech'}
          </span>
          <select
            value={partOfSpeech}
            onChange={(e) => setPartOfSpeech(e.target.value)}
            className="h-10 w-full rounded-lg border border-border bg-surface px-2.5 text-sm"
          >
            <option value="noun">Noun</option>
            <option value="verb">Verb</option>
            <option value="adjective">Adjective</option>
            <option value="adverb">Adverb</option>
            <option value="preposition">Preposition</option>
            <option value="conjunction">Conjunction</option>
            <option value="pronoun">Pronoun</option>
            <option value="phrase">Phrase</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-text-secondary">
          {vi ? 'Nghĩa ngắn gọn' : 'Short meaning'}
        </span>
        <input
          value={shortMeaningVi}
          onChange={(e) => setShortMeaningVi(e.target.value)}
          placeholder={vi ? 'VD: một người đàn ông khác' : 'Short meaning'}
          className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-text-secondary">
          {vi ? 'Giải nghĩa chi tiết *' : 'Detailed definition *'}
        </span>
        <textarea
          rows={2}
          value={definitionVi}
          onChange={(e) => setDefinitionVi(e.target.value)}
          placeholder={vi ? 'Nhập giải nghĩa tiếng Việt...' : 'Enter definition...'}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />
      </label>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Câu ví dụ (EN)' : 'Example (EN)'}
          </span>
          <input
            value={exampleEn}
            onChange={(e) => setExampleEn(e.target.value)}
            placeholder="Another man joined the team."
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Dịch ví dụ (VI)' : 'Example translation (VI)'}
          </span>
          <input
            value={exampleVi}
            onChange={(e) => setExampleVi(e.target.value)}
            placeholder={tUi('Một người đàn ông khác đã tham gia nhóm.')}
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Đồng nghĩa' : 'Synonyms'}
          </span>
          <input
            value={synonyms}
            onChange={(e) => setSynonyms(e.target.value)}
            placeholder="word1, word2"
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">
            {vi ? 'Trái nghĩa' : 'Antonyms'}
          </span>
          <input
            value={antonyms}
            onChange={(e) => setAntonyms(e.target.value)}
            placeholder="word1, word2"
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-text-secondary">Collocations</span>
          <input
            value={collocations}
            onChange={(e) => setCollocations(e.target.value)}
            placeholder="phrase1, phrase2"
            className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs"
          />
        </label>
      </div>

      {contribute.isError && (
        <p role="alert" className="text-xs text-red-600">
          {contribute.error instanceof Error
            ? contribute.error.message
            : vi
            ? 'Không thể tạo từ vựng mới. Vui lòng thử lại.'
            : 'Could not create vocabulary entry.'}
        </p>
      )}

      <Button
        type="button"
        disabled={!canSubmit}
        onClick={() => contribute.mutate()}
        className="w-full"
      >
        {contribute.isPending ? (
          <>
            <Loader2 size={15} className="mr-2 animate-spin" />
            {vi ? 'Đang tạo từ & audio US/UK…' : 'Creating word & US/UK audio…'}
          </>
        ) : vi ? (
          'Tạo từ (tự tạo audio US/UK) & Lưu vào Sổ tay'
        ) : (
          'Create word (with US/UK audio) & Save to notebook'
        )}
      </Button>
    </div>
  )
}
