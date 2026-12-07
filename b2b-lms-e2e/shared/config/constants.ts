/**
 * Environment, users and approval hierarchies.
 * Everything here can be overridden with environment variables so the same
 * suite runs against QA / UAT without code changes.
 */
export const BASE_URL = process.env.BASE_URL ?? 'https://www.b2blms.com';
export const KC_TOKEN_URL =
  process.env.KC_TOKEN_URL ??
  'https://www.b2blms.com:8443/realms/lonalyB2B/protocol/openid-connect/token';
export const KC_CLIENT_ID = process.env.KC_CLIENT_ID ?? 'B2BLoanly';
export const PASS = process.env.E2E_PASS ?? '123456';

/** Date format the app's date pickers accept when typed (used for non-native date inputs). */
export const DATE_FORMAT = (process.env.DATE_FORMAT ?? 'DD/MM/YYYY') as 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

/** Website users per role. Any of them can be changed with E2E_USER_<ROLE>, e.g. E2E_USER_RO=other.ro */
const DEFAULT_USERS = {
  RO: 'tufail.ahmad',
  AM: 'nabeera',
  TL: 'ali.said',
  PMD: 'bilal.razzaq',
  VP_VCM: 'ailya.zaidi',
  CO: 'Ayesha',
  AVP: 'Afnan.iqbal',
  COO: 'Saqib.Siddiqui',
  CM: 'Shariq',
  CRCO: 'm.rashid',
  SA: 'talha.bilal', // Shariah Advisory (SAC) approver
  CEO: 'yasir',
  FIN: 'sulman.tariq', // disbursement phase 2: client GL code (Setup > GL), facility Active, facility disbursement
  RMDH: process.env.RMDH_USER ?? 'rmdh_user', // not used in any confirmed chain
} as const;
export const USERS = Object.fromEntries(
  Object.entries(DEFAULT_USERS).map(([role, user]) => [role, process.env[`E2E_USER_${role}`] || user]),
) as { readonly [K in keyof typeof DEFAULT_USERS]: string };

export type Role = keyof typeof USERS;

/** Who performs the "maker" steps (from the test case documents). */
export const FLOW = {
  LEAD_CREATOR: 'RO', // TC-L-004
  LEAD_FINAL_APPROVER: 'RO', // TC-L-070: Creator gives final approval, onboarding is created
  ONBOARDING_CREATOR: 'RO', // TC-O-005
  CP_MAKER: 'RO', // Confirmed by the user: RO fills and submits the CP; send back returns to RO.
  //               (The CP workbook says AM; change to 'AM' here if that is ever the case.)
  CP_RECREATOR: 'RO', // REJ-04: only used with E2E_RECREATE=1
  FOL_AM: 'AM',
  FOL_RO: 'RO',
  FOL_VCM: 'VP_VCM', // VCM recommendation / term parameters
  SAC: 'SA',
  DISBURSEMENT_INITIATOR: 'RO', // TC-DSB-001
} as const satisfies Record<string, Role | null>;

/**
 * Approval chains, in order. If a role ever appears twice in a chain,
 * refer to the 2nd one as "ROLE#2" in E2E_* options.
 */
export const HIERARCHIES = {
  LEADS: ['TL', 'PMD', 'VP_VCM'], // TC-L-063..065 (+ RO final approval)
  ONBOARDING: ['TL', 'PMD', 'CO', 'CM'], // TC-O-116..119
  // Confirmed by the user: RO -> TL -> PMD -> CO -> CM -> VCM -> CRCO
  CP: ['TL', 'PMD', 'CO', 'CM', 'VP_VCM', 'CRCO'],
  // Confirmed by the user: RO -> TL -> PMDH -> COO -> AVP (afnan.iqbal, CAD) -> VP -> CRCO -> CEO
  // (differs from the Disbursement workbook header, which still shows RMDH).
  // Confirmed: PMDH = PMD (bilal.razzaq), VP/VCM = VP_VCM (ailya.zaidi).
  DISBURSEMENT: ['TL', 'PMD', 'COO', 'AVP', 'VP_VCM', 'CRCO', 'CEO'],
} as const satisfies Record<string, readonly Role[]>;

/** Onboarding: how many directors / key management persons to declare and add (TC-O-044, TC-O-060). */
export const ONBOARDING_PEOPLE = {
  directors: Number(process.env.OB_DIRECTORS ?? 1),
  keyManagement: Number(process.env.OB_KEY_MGMT ?? 1),
};

/** Disbursement request amount (TC-DSB-001: must be <= available limit). */
export const DISBURSEMENT_AMOUNT = process.env.DISB_AMOUNT ?? '1000000';

export type FinancingType = 'ISLAMIC' | 'CONVENTIONAL';
export const FINANCING_TYPE: FinancingType =
  process.env.FIN_TYPE?.toUpperCase() === 'CONVENTIONAL' ? 'CONVENTIONAL' : 'ISLAMIC';

/** Create + approve the lead through the API instead of the UI (faster). */
export const LEAD_VIA_API = process.env.LEAD_VIA_API === '1';

export const STAGES = ['lead', 'onboarding', 'cp', 'fol', 'disbursement'] as const;
export type Stage = (typeof STAGES)[number];

/** FOL steps in order (TC-FOL-085). Used with E2E_FOL_STOP_AFTER / E2E_FOL_RESUME_FROM. */
export const FOL_STEPS = [
  'am-upload-draft', // AM uploads the FOL draft -> Pending RO
  'ro-draft-review', // RO approves draft (or Recommendations -> VCM) -> With AM
  'am-print', // AM downloads/prints -> Printed
  'am-upload-printed', // AM uploads CEO-signed printed copy -> Pending RO Acceptance
  'ro-accepted-copy', // RO uploads borrower-accepted copy -> Financing Doc Pending
  'am-financing-docs', // AM uploads financing documents
  'sac-review', // SAC approves (or rejects) Islamic documents (Islamic only)
  'ro-financing-review', // RO approves (or Recommendations -> AM) financing documents
  'am-signed-copies', // AM uploads signed copies -> CP Docs Pending
  'am-cp-docs', // AM uploads required CP documents -> Pending Legal Opinion
  'am-legal-opinion', // AM submits legal opinion -> Approved
] as const;
export type FolStep = (typeof FOL_STEPS)[number];

/** Branch choices for FOL review steps. */
export const FOL_BRANCHES = {
  E2E_FOL_DRAFT_REVIEW: ['approve', 'recommend', 'recommend-vcm-approve', 'recommend-vcm-reject'],
  E2E_FOL_SAC: ['approve', 'reject', 'reject-reupload'],
  E2E_FOL_RO_DOCS: ['approve', 'recommend', 'recommend-reupload'],
} as const;
