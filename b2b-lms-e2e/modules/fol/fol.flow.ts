import { Browser, Page, test } from '@playwright/test';
import { FINANCING_TYPE, FLOW, FolStep } from '../../shared/config/constants';
import { note } from '../../shared/approvals';
import { asUser } from '../../shared/utils/session';
import { folBranch, folStepMode, RunState } from '../../shared/utils/state';
import { FolPage } from './FolPage';

/**
 * FOL (Facility Offer Letter) module, step by step (TC-FOL-085).
 * Needs an institution whose credit proposal is approved.
 * Returns false when the run stopped on purpose (STOP_AT=fol:<step>, or a branch that ends with someone else).
 */
export async function runFol(browser: Browser, run: RunState): Promise<boolean> {
  const name = run.institution;
  const { FOL_AM: AM, FOL_RO: RO, FOL_VCM: VCM, SAC } = FLOW;
  const fol = (p: Page) => new FolPage(p);
  let stopped = false;
  const stop = (msg: string) => { note(`FOL for "${name}": ${msg}`); stopped = true; return 'stop' as const; };

  const steps: Array<[FolStep, string, () => Promise<void | 'stop'>]> = [
    ['am-upload-draft', 'AM uploads FOL draft (TC-FOL-011)', () => asUser(browser, AM, (p) => fol(p).amUploadDraft(name))],
    ['ro-draft-review', `RO draft review: ${folBranch('E2E_FOL_DRAFT_REVIEW')} (TC-FOL-021/025)`, async () => {
      const mode = folBranch('E2E_FOL_DRAFT_REVIEW');
      if (mode === 'approve') return asUser(browser, RO, (p) => fol(p).roApproveDraft(name));
      await asUser(browser, RO, (p) => fol(p).roRecommendDraft(name));
      if (mode === 'recommend') return stop('RO sent a recommendation; it is waiting with the VCM (Client Recommendation).');
      if (mode === 'recommend-vcm-reject') {
        await asUser(browser, VCM, (p) => fol(p).vcmRejectRecommendation(name)); // TC-FOL-035
        return stop('VCM rejected the recommendation. Check the letter on the website.');
      }
      await asUser(browser, VCM, (p) => fol(p).vcmApproveRecommendation(name)); // TC-FOL-034, 088
    }],
    ['am-print', 'AM prints the offer letter (TC-FOL-036)', () => asUser(browser, AM, (p) => fol(p).amPrint(name))],
    ['am-upload-printed', 'AM uploads printed copy (TC-FOL-038)', () => asUser(browser, AM, (p) => fol(p).amUploadPrinted(name))],
    ['ro-accepted-copy', 'RO uploads accepted copy (TC-FOL-042)', () => asUser(browser, RO, (p) => fol(p).roUploadAcceptedCopy(name))],
    ['am-financing-docs', 'AM uploads financing documents (TC-FOL-047)', () => asUser(browser, AM, (p) => fol(p).amUploadFinancingDocs(name))],
    ['sac-review', `SAC review: ${folBranch('E2E_FOL_SAC')} (TC-FOL-054/055)`, async () => {
      // One FOL flow: Islamic financing documents go to the SA (talha.bilal), the rest to the RO.
      const mode = folBranch('E2E_FOL_SAC');
      if (mode === 'approve') return asUser(browser, SAC, (p) => fol(p).sacApproveAll(name));
      await asUser(browser, SAC, (p) => fol(p).sacRejectOne(name));
      if (mode === 'reject') return stop('SAC rejected an Islamic document; it is back with the AM.');
      await asUser(browser, AM, (p) => fol(p).amReuploadReturned(name)); // TC-FOL-089
      await asUser(browser, SAC, (p) => fol(p).sacApproveAll(name));
    }],
    ['ro-financing-review', `RO financing review: ${folBranch('E2E_FOL_RO_DOCS')} (TC-FOL-058/059)`, async () => {
      const mode = folBranch('E2E_FOL_RO_DOCS');
      if (mode === 'approve') return asUser(browser, RO, (p) => fol(p).roApproveAll(name));
      await asUser(browser, RO, (p) => fol(p).roRecommendOne(name));
      if (mode === 'recommend') return stop('RO returned a financing document; it is with the AM (RO Recommendation - Pending AM).');
      await asUser(browser, AM, (p) => fol(p).amReuploadReturned(name)); // TC-FOL-060
      await asUser(browser, RO, (p) => fol(p).roApproveAll(name));
    }],
    ['am-signed-copies', 'AM uploads signed copies (TC-FOL-061/062/065)', () => asUser(browser, AM, (p) => fol(p).amUploadSignedCopies(name))],
    ['am-cp-docs', 'AM uploads CP documents (TC-FOL-071/072)', () => asUser(browser, AM, (p) => fol(p).amUploadCpDocs(name))],
    ['am-legal-opinion', 'AM submits legal opinion (TC-FOL-077)', () => asUser(browser, AM, (p) => fol(p).amLegalOpinion(name))],
  ];

  for (const [id, title, action] of steps) {
    const mode = folStepMode(id);
    if (mode === 'skip') continue;
    const result = await test.step(title, action);
    if (result === 'stop' || stopped) return false;
    if (mode === 'run-then-stop') {
      stop(`stopped on purpose after step "${id}". Continue on the website.`);
      return false;
    }
  }
  return true;
}
