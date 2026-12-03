import { test } from '@playwright/test';
import { moduleRun } from '../../shared/moduleTest';
import { runLeads } from './leads.flow';

// Run only this module:  npm run leads
test('Leads module: create, documents, term sheet, submit, approve', moduleRun('lead', runLeads));
