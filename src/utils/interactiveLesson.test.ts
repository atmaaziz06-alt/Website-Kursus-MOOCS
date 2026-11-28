import { describe, expect, it } from 'vitest';
import { parseInteractiveLesson } from './interactiveLesson';

describe('parseInteractiveLesson', () => {
  it('parses flashcards, checklist, and quickcheck blocks and strips them from markdown', () => {
    const raw = `# Judul Materi

Paragraf pengantar.

:::flashcards
- Props | Data masukan yang diterima komponen dari induk.
- State | Data internal komponen yang berubah karena interaksi.
:::

:::checklist
- Memahami perbedaan props dan state
- Menjalankan contoh komponen sederhana
:::

:::quickcheck
Q: Di mana data input form sebaiknya disimpan?
- Sebagai prop langsung
* Sebagai state komponen
- Di nama file
E: Input berubah akibat interaksi pengguna sehingga disimpan di state.
:::`;

    const parsed = parseInteractiveLesson(raw);
    expect(parsed.cleanMarkdown).toContain('# Judul Materi');
    expect(parsed.cleanMarkdown).not.toContain(':::flashcards');
    expect(parsed.cleanMarkdown).not.toContain(':::checklist');
    expect(parsed.cleanMarkdown).not.toContain(':::quickcheck');

    expect(parsed.flashcards).toHaveLength(2);
    expect(parsed.flashcards[0]).toEqual({
      id: 'card-1',
      front: 'Props',
      back: 'Data masukan yang diterima komponen dari induk.',
    });

    expect(parsed.checklist).toHaveLength(2);
    expect(parsed.checklist[1].label).toBe('Menjalankan contoh komponen sederhana');

    expect(parsed.quickCheck).toEqual({
      question: 'Di mana data input form sebaiknya disimpan?',
      options: ['Sebagai prop langsung', 'Sebagai state komponen', 'Di nama file'],
      correctIndex: 1,
      explanation: 'Input berubah akibat interaksi pengguna sehingga disimpan di state.',
    });
  });

  it('auto-extracts key-point flashcards from headings when no :::flashcards block exists', () => {
    const raw = `# Pengenalan
## Konsep Dasar
State menyimpan data dinamis komponen.
## Ringkasan
Gunakan key stabil pada daftar.`;

    const parsed = parseInteractiveLesson(raw);
    expect(parsed.flashcards).toHaveLength(2);
    expect(parsed.flashcards[0].front).toBe('Konsep Dasar');
    expect(parsed.flashcards[0].back).toContain('State menyimpan data dinamis');
  });
});
