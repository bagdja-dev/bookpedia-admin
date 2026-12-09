'use client';

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ChapterTemplateSection } from '@/lib/types';

export const MAX_CHAPTER_TEMPLATE_SECTIONS = 20;

/**
 * Default anatomi bab 8 bagian — SAMA dengan `DEFAULT_CHAPTER_TEMPLATE` di
 * bookpedia-api `src/common/chapter-content/chapter-template.ts` (dipakai API
 * bila Platform belum mengatur template). Ubah keduanya bersamaan.
 */
export const DEFAULT_CHAPTER_TEMPLATE: ChapterTemplateSection[] = [
  { title: 'The Problem', hint: 'Mulai dari masalah, situasi, atau pertanyaan nyata. Siapa yang mengalaminya dan apa konsekuensinya?' },
  { title: 'The Concept', hint: 'Terangkan konsep inti dengan bahasa sederhana. Definisikan istilah dan dasar pemikirannya.' },
  { title: 'The Strategy', hint: 'Jabarkan strategi atau kerangka kerja, termasuk kapan dipakai, batasan, dan risikonya.' },
  { title: 'Real-World Example', hint: 'Contoh kasus. Nyatakan statusnya: pengalaman nyata, studi kasus publik, atau simulasi.' },
  { title: 'The Playbook', hint: 'Urutan tindakan: persiapan, langkah, keputusan, dan tindak lanjut.' },
  { title: 'Tools & Templates', hint: 'Script, checklist, worksheet, tabel, kalkulator, atau template yang bisa langsung dipakai.' },
  { title: 'Field Assignment', hint: 'Tugas lapangan spesifik dengan target, tenggat, dan bukti hasil.' },
  { title: 'Performance Metrics', hint: 'Indikator keberhasilan, cara mengukur, dan cara menafsirkan hasil.' },
];

interface Props {
  value: ChapterTemplateSection[];
  onChange: (value: ChapterTemplateSection[]) => void;
  disabled?: boolean;
}

/** Editor template anatomi bab: penulis menyisipkannya dari editor Chapter (heading + petunjuk). */
export function ChapterTemplateEditor({ value, onChange, disabled }: Props) {
  function update(index: number, patch: Partial<ChapterTemplateSection>) {
    onChange(value.map((section, i) => (i === index ? { ...section, ...patch } : section)));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {value.map((section, index) => (
          <li key={index} className="flex gap-2 rounded-lg border p-3">
            <span className="mt-2 w-5 shrink-0 text-right text-xs font-medium text-muted-foreground">{index + 1}.</span>
            <div className="min-w-0 flex-1 space-y-2">
              <Input
                aria-label={`Judul bagian ${index + 1}`}
                value={section.title}
                maxLength={120}
                placeholder="Judul bagian"
                disabled={disabled}
                onChange={(event) => update(index, { title: event.target.value })}
              />
              <Textarea
                aria-label={`Petunjuk bagian ${index + 1}`}
                value={section.hint}
                maxLength={300}
                rows={2}
                placeholder="Petunjuk isi untuk penulis (opsional)"
                disabled={disabled}
                onChange={(event) => update(index, { hint: event.target.value })}
              />
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="Naikkan" disabled={disabled || index === 0} onClick={() => move(index, -1)}>
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label="Turunkan" disabled={disabled || index === value.length - 1} onClick={() => move(index, 1)}>
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-destructive"
                aria-label="Hapus bagian"
                disabled={disabled || value.length <= 1}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || value.length >= MAX_CHAPTER_TEMPLATE_SECTIONS}
          onClick={() => onChange([...value, { title: '', hint: '' }])}
        >
          <Plus className="h-4 w-4" /> Tambah bagian
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => onChange(DEFAULT_CHAPTER_TEMPLATE)}>
          <RotateCcw className="h-4 w-4" /> Kembalikan ke default
        </Button>
      </div>
    </div>
  );
}
