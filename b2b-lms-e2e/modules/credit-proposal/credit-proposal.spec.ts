import { test } from '@playwright/test';
import { moduleRun } from '../../shared/moduleTest';
import { runCreditProposal } from './credit-proposal.flow';

// Run only this module:  npm run cp   (institution with an approved onboarding)
test('Credit proposal module: RO fills 23 sections, submit, approve', moduleRun('cp', runCreditProposal));
