import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Layers, ListChecks, RotateCw, Sparkles, XCircle } from 'lucide-react';
import { Button } from '../ui';
import { LessonChecklistItem, LessonFlashcard, LessonQuickCheck } from '../../utils/interactiveLesson';

interface InteractiveLessonBlocksProps {
  flashcards: LessonFlashcard[];
  checklist: LessonChecklistItem[];
  quickCheck: LessonQuickCheck | null;
  openedCards: Set<string>;
  checkedItems: Set<string>;
  quickCheckPassed: boolean;
  onToggleCard: (cardId: string) => void;
  onToggleCheck: (itemId: string) => void;
  onQuickCheckPass: () => void;
}

export const InteractiveLessonBlocks: React.FC<InteractiveLessonBlocksProps> = ({
  flashcards,
  checklist,
  quickCheck,
  openedCards,
  checkedItems,
  quickCheckPassed,
  onToggleCard,
  onToggleCheck,
  onQuickCheckPass,
}) => {
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submittedCheck, setSubmittedCheck] = useState(false);

  if (flashcards.length === 0 && checklist.length === 0 && !quickCheck) {
    return null;
  }

  const handleCardClick = (cardId: string) => {
    setFlippedCards((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
    onToggleCard(cardId);
  };

  const handleSubmitQuickCheck = () => {
    if (selectedOption === null || !quickCheck) return;
    setSubmittedCheck(true);
    if (selectedOption === quickCheck.correctIndex) {
      onQuickCheckPass();
    }
  };

  return (
    <div className="space-y-6 border-t border-border pt-6">
      {flashcards.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-text-heading">
              <Layers className="h-4 w-4 text-blue" />
              Kartu Konsep Interaktif
            </h2>
            <span className="rounded-full bg-soft-blue px-2.5 py-1 text-xs font-semibold text-blue">
              {openedCards.size}/{flashcards.length} dibuka
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Klik setiap kartu untuk membuka penjelasan konsep utama materi ini.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flashcards.map((card) => {
              const isFlipped = Boolean(flippedCards[card.id]);
              const isOpened = openedCards.has(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCardClick(card.id)}
                  className={`group flex min-h-[132px] flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                    isFlipped
                      ? 'border-blue bg-soft-blue/60 shadow-sm'
                      : isOpened
                        ? 'border-green/40 bg-green-tint/40 hover:border-blue'
                        : 'border-border bg-white hover:border-blue/60 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue">
                      {isFlipped ? 'Penjelasan' : 'Konsep'}
                    </span>
                    <RotateCw className={`h-3.5 w-3.5 transition-transform ${isFlipped ? 'rotate-180 text-blue' : 'text-slate-400'}`} />
                  </div>
                  <p className={`mt-2 text-sm leading-relaxed ${isFlipped ? 'text-slate-700' : 'font-bold text-text-heading'}`}>
                    {isFlipped ? card.back : card.front}
                  </p>
                  <span className="mt-3 text-[11px] font-medium text-slate-400">
                    {isOpened ? '✓ Sudah dipelajari' : 'Ketuk untuk balik kartu'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {checklist.length > 0 && (
        <section className="space-y-3 rounded-xl border border-border bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-text-heading">
              <ListChecks className="h-4 w-4 text-orange" />
              Checklist Pemahaman Materi
            </h2>
            <span className="rounded-full bg-orange-tint px-2.5 py-1 text-xs font-semibold text-orange-dark">
              {checkedItems.size}/{checklist.length} selesai
            </span>
          </div>
          <div className="space-y-2">
            {checklist.map((item) => {
              const checked = checkedItems.has(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${
                    checked ? 'border-green/30 bg-green-tint/50 text-slate-700' : 'border-border bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheck(item.id)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue focus:ring-blue"
                  />
                  <span className={checked ? 'line-through text-slate-500' : 'text-slate-700'}>{item.label}</span>
                </label>
              );
            })}
          </div>
        </section>
      )}

      {quickCheck && (
        <section className="space-y-3 rounded-xl border border-blue/20 bg-soft-blue/30 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-text-heading">
              <HelpCircle className="h-4 w-4 text-blue" />
              Cek Pemahaman Singkat
            </h2>
            {quickCheckPassed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-tint px-2.5 py-1 text-xs font-bold text-green">
                <Sparkles className="h-3.5 w-3.5" /> Benar!
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-800">{quickCheck.question}</p>
          <div className="space-y-2">
            {quickCheck.options.map((option, index) => {
              const isSelected = selectedOption === index;
              const isCorrectOption = index === quickCheck.correctIndex;
              let styleClass = 'border-border bg-white hover:bg-slate-50';
              if (submittedCheck && isSelected) {
                styleClass = isCorrectOption
                  ? 'border-green bg-green-tint text-green'
                  : 'border-red bg-red/5 text-red';
              } else if (isSelected) {
                styleClass = 'border-blue bg-soft-blue text-navy';
              }
              return (
                <button
                  key={option}
                  type="button"
                  disabled={quickCheckPassed}
                  onClick={() => {
                    setSelectedOption(index);
                    setSubmittedCheck(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm transition-colors ${styleClass}`}
                >
                  <span>{option}</span>
                  {submittedCheck && isSelected && (
                    isCorrectOption ? <CheckCircle2 className="h-4 w-4 shrink-0 text-green" /> : <XCircle className="h-4 w-4 shrink-0 text-red" />
                  )}
                </button>
              );
            })}
          </div>
          {submittedCheck && selectedOption !== null && (
            <p className={`rounded-lg p-3 text-xs leading-relaxed ${
              selectedOption === quickCheck.correctIndex ? 'bg-green-tint text-green' : 'bg-red/5 text-red'
            }`}>
              {selectedOption === quickCheck.correctIndex
                ? quickCheck.explanation || 'Jawaban kamu tepat! Syarat pemahaman materi terpenuhi.'
                : 'Belum tepat. Coba periksa kembali materi di atas lalu pilih jawaban yang benar.'}
            </p>
          )}
          {!quickCheckPassed && (
            <Button
              type="button"
              variant="navy"
              size="sm"
              disabled={selectedOption === null}
              onClick={handleSubmitQuickCheck}
            >
              Periksa Jawaban
            </Button>
          )}
        </section>
      )}
    </div>
  );
};
