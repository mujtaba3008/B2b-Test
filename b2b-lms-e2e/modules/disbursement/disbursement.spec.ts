import { test } from '@playwright/test';
import { moduleRun } from '../../shared/moduleTest';
import { runDisbursement } from './disbursement.flow';

// Run only this module:  npm run disbursement   (institution with an approved FOL)
test('Disbursement module: request, 7-level approval', moduleRun('disbursement', runDisbursement));
