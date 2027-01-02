import type { CaseData, CaseId } from './types';
import { affaire1 } from './affaire1';
import { affaire2 } from './affaire2';
import { affaire3 } from './affaire3';
import { affaire4 } from './affaire4';

export const CASES: Record<CaseId, CaseData> = { study: affaire1, office: affaire2, museum: affaire3, bank: affaire4 };
