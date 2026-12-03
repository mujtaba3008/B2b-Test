import { FINANCING_TYPE } from '../../shared/config/constants';
import { test } from '@playwright/test';
import { moduleRun } from '../../shared/moduleTest';
import { runFol } from './fol.flow';

// Run only this module:  npm run fol   (institution with an approved credit proposal)
test(`FOL module: offer letter to legal opinion (Islamic docs -> SA, rest -> RO)`, moduleRun('fol', runFol));
