import { test } from '@playwright/test';
import { moduleRun } from '../../shared/moduleTest';
import { runOnboarding } from './onboarding.flow';

// Run only this module:  npm run onboarding   (institution with an approved lead)
test('Onboarding module: all tabs, submit, approve', moduleRun('onboarding', runOnboarding));
