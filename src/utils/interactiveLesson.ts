export interface LessonFlashcard {
  id: string;
  front: string;
  back: string;
}

export interface LessonChecklistItem {
  id: string;
  label: string;
}

export interface LessonQuickCheck {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ParsedInteractiveLesson {
  cleanMarkdown: string;
  flashcards: LessonFlashcard[];
  checklist: LessonChecklistItem[];
  quickCheck: LessonQuickCheck | null;
}

const extractAutoFlashcards = (markdown: string): LessonFlashcard[] => {
  const cards: LessonFlashcard[] = [];
  const lines = markdown.split(/\r?\n/);
  for (let i = 0; i < lines.length && cards.length < 3; i += 1) {
    const headingMatch = lines[i].match(/^#{2,3}\s+(.+)$/);
    if (!headingMatch) continue;
    const front = headingMatch[1].trim();
    const bodyLines: string[] = [];
    for (let j = i + 1; j < lines.length; j += 1) {
      if (/^#{1,3}\s+/.test(lines[j])) break;
      const trimmed = lines[j].trim();
      if (trimmed && !trimmed.startsWith('```')) {
        bodyLines.push(trimmed.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, ''));
      }
      if (bodyLines.length >= 2) break;
    }
    if (bodyLines.length > 0) {
      cards.push({
        id: `auto-card-${cards.length + 1}`,
        front,
        back: bodyLines.join(' '),
      });
    }
  }
  return cards;
};

export const parseInteractiveLesson = (rawMarkdown: string | null | undefined): ParsedInteractiveLesson => {
  if (!rawMarkdown) {
    return { cleanMarkdown: '', flashcards: [], checklist: [], quickCheck: null };
  }

  let working = rawMarkdown;
  const flashcards: LessonFlashcard[] = [];
  const checklist: LessonChecklistItem[] = [];
  let quickCheck: LessonQuickCheck | null = null;

  // Parse :::flashcards ... :::
  working = working.replace(/:::flashcards\s*\r?\n([\s\S]*?)\r?\n:::/g, (_match, body: string) => {
    body.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim().replace(/^[-*]\s+/, '');
      const sepIndex = trimmed.indexOf('|');
      if (sepIndex > 0) {
        const front = trimmed.slice(0, sepIndex).trim();
        const back = trimmed.slice(sepIndex + 1).trim();
        if (front && back) {
          flashcards.push({ id: `card-${flashcards.length + 1}`, front, back });
        }
      }
    });
    return '';
  });

  // Parse :::checklist ... :::
  working = working.replace(/:::checklist\s*\r?\n([\s\S]*?)\r?\n:::/g, (_match, body: string) => {
    body.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim().replace(/^[-*]\s*(\[[ xX]\]\s*)?/, '');
      if (trimmed) {
        checklist.push({ id: `check-${checklist.length + 1}`, label: trimmed });
      }
    });
    return '';
  });

  // Parse :::quickcheck ... :::
  working = working.replace(/:::quickcheck\s*\r?\n([\s\S]*?)\r?\n:::/g, (_match, body: string) => {
    let question = '';
    const options: string[] = [];
    let correctIndex = 0;
    let explanation = '';

    body.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('Q:')) {
        question = trimmed.slice(2).trim();
      } else if (trimmed.startsWith('E:')) {
        explanation = trimmed.slice(2).trim();
      } else if (trimmed.startsWith('*')) {
        correctIndex = options.length;
        options.push(trimmed.slice(1).trim());
      } else if (trimmed.startsWith('-')) {
        options.push(trimmed.slice(1).trim());
      }
    });

    if (question && options.length >= 2) {
      quickCheck = { question, options, correctIndex, explanation };
    }
    return '';
  });

  const cleanMarkdown = working.replace(/\n{3,}/g, '\n\n').trim();
  const resolvedFlashcards = flashcards.length > 0 ? flashcards : extractAutoFlashcards(cleanMarkdown);

  return {
    cleanMarkdown,
    flashcards: resolvedFlashcards,
    checklist,
    quickCheck,
  };
};
