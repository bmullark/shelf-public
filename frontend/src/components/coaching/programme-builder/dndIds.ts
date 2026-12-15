import type { SectionType } from '@indy-kitty/shared';
import type { BankTemplate } from './types';

export const sectionDropId = (section: SectionType) => `section:${section}`;
export const bankDragId = (templateId: string) => `bank:${templateId}`;

export type DragData =
  | { kind: 'bank'; template: BankTemplate }
  | { kind: 'row'; section: SectionType; name: string };

export type DropData = { kind: 'section'; section: SectionType } | { kind: 'row'; section: SectionType };
