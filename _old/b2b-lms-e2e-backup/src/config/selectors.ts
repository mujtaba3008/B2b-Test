/**
 * ALL screen text and selectors live here.
 * Texts come from the test case documents (TC IDs noted). If the site shows
 * something different, change it here only.
 */
export const S = {
  login: {
    username: '#username, input[name="username"]',
    password: '#password, input[name="password"]',
    submit: '#kc-login, button[type="submit"], input[type="submit"]', // "Sign In" (TC-L-001)
    error: '#input-error, .kc-feedback-text, .alert-error, .pf-c-alert__title', // "Invalid username or password"
    urlPattern: /\/realms\/|\/login|openid-connect/i,
  },

  nav: {
    tasks: /^\s*my tasks\s*$/i, // TC-O-116
    leads: /^\s*leads\s*$/i, // TC-L-004
    onboarding: /^\s*onboarding\s*$/i, // TC-O-001
    creditParent: /^\s*credit\s*$/i, // LST-01: "Credit > Credit List"
    creditList: /credit list/i,
    fol: /facility offer letter|\bfol\b/i, // TC-FOL-001
    disbursement: /^\s*disbursement/i, // TC-DSB-001: "Disbursement > New Request"
  },

  /** Text that identifies the task type in My Tasks. */
  tasks: {
    lead: /lead/i,
    onboarding: /onboarding/i,
    cp: /credit|proposal/i,
    disbursement: /disbursement/i,
  },

  buttons: {
    addLead: /add lead/i,
    save: /^\s*save\s*$/i,
    saveAndContinue: /save and continue/i, // DBC-07
    saveDraft: /save draft/i, // DBC-06
    submit: /^\s*submit\s*$/i,
    confirm: /^\s*(yes|confirm|ok|submit|save)\s*$/i,
    cancel: /^\s*cancel\s*$/i,
    review: /^\s*review\s*$/i, // TC-L-063, TC-O-116
    approve: /^\s*approve\s*$/i,
    reject: /^\s*reject\s*$/i,
    sendBack: /send back|return/i, // SBK-01, TC-DSB-027
    edit: /^\s*edit\s*$/i,
    upload: /^\s*upload\s*$/i,
    addDirector: /add director/i,
    addKeyManagement: /add key management/i,
    addCommittee: /add committee/i,
    recreateCp: /recreate cp/i, // REJ-04
    newRequest: /new request/i, // TC-DSB-001
    // FOL (TC-FOL-xxx)
    uploadOfferLetterDocs: /upload offer letter documents/i,
    uploadDocument: /upload document/i,
    downloadOfferLetter: /download/i,
    viewDraftDocuments: /view draft documents/i,
    recommendations: /recommendations?/i,
    editTermParameters: /edit term parameters/i,
    uploadAcceptedCopy: /upload accepted copy/i,
    uploadSignedCopy: /upload signed copy/i,
    reupload: /re-?upload document/i,
  },

  fields: {
    comment: /comments?|remarks?|reason/i,
    lead: {
      institution: /institution name/i,
      contactName: /contact person name/i,
      contactNumber: /contact number/i,
      email: /email/i,
      termCode: /term code/i, // TC-L-055
    },
    onboarding: {
      registrationNo: /registration number/i,
      incorporationDate: /date of incorporation/i,
      ntn: /\bntn\b/i,
      registeredAddress: /registered address/i,
      mailingAddress: /mailing address/i,
      designation: /^designation/i,
      licenceNo: /licen[cs]e number/i,
      licenceDate: /licen[cs]e issue date/i,
      bankName: /bank name/i,
      iban: /\biban\b/i,
      noOfDirectors: /number of directors/i,
      noOfKeyMgmt: /number of key management/i,
      fullName: /full name/i,
      fatherName: /father|husband/i,
      cnic: /^cnic(?! (issue|expiry))/i,
      cnicIssue: /cnic issue date|issue date/i,
      cnicExpiry: /cnic expiry date|expiry date/i,
      passport: /passport number/i,
      dob: /date of birth/i,
      hod: /\bhod\b/i,
      experience: /current professional experience/i,
      years: /years of experience/i,
      shareholding: /shareholding/i,
      residentialAddress: /residential address/i,
      committeeName: /committee name/i,
    },
    fol: {
      uploadDate: /upload date/i,
      approvingDate: /approving date|issue date/i,
      softCopyDate: /soft copy date/i,
      hardCopyDate: /hard copy date/i,
      agreementDate: /agreement date/i,
      chargeType: /charge type/i,
      documentType: /document type/i,
      effectiveDate: /facility effective date/i,
    },
    disbursement: {
      customer: /customer|loan|institution/i,
      amount: /amount/i,
    },
  },

  /** Tabs inside records / pages. */
  tabs: {
    leadDocuments: /^\s*documents\s*$/i,
    termSheet: /term sheet/i,
    approvalHistory: /approval history/i,
    corporate: /corporate information/i,
    riskFatca: /risk (&|and) fatca/i,
    directors: /directors (&|and) key management/i,
    committees: /^\s*committees?\s*$/i,
    onboardingDocuments: /^\s*documents\s*$/i,
    // FOL list tabs (TC-FOL-001..005)
    allLetters: /all fo letters/i,
    pendingFol: /pending fol/i,
    clientRecommendation: /client recommendation/i,
    clientApproval: /client approval/i,
    financingDocsReview: /financing docs review/i,
    saReview: /sa review/i,
    folDocuments: /fol documents/i,
    legalOpinion: /legal opinion/i,
    financingDocuments: /financing documents/i,
    cpDocuments: /cp documents/i,
    // CP attachments (S20)
    cpDocumentTab: /^\s*document\s*$/i,
    cpAttachmentsTab: /attachments/i,
  },

  status: {
    leadDraft: /draft/i,
    leadSubmitted: /pending with team lead/i, // TC-L-058
    leadApproved: /approved/i,
    rejected: /rejected/i, // "Rejected by ali.said" (TC-L-072)
    onboardingSubmitted: /pending approval/i, // TC-O-108
    onboardingApproved: /approved/i, // TC-O-119
    cpInitiated: /initiated/i,
    cpApproved: /approved/i,
    cpSentBack: /sent back/i,
    folInitiated: /initiated/i,
    folPendingRo: /pending ro/i,
    folWithAm: /with am/i,
    folPrinted: /printed/i,
    folPendingAcceptance: /pending ro acceptance/i,
    folFinancingPending: /financing doc pending|pending sac review/i,
    folCpDocsPending: /cp docs pending/i,
    folPendingLegal: /pending legal opinion/i,
    folApproved: /approved/i,
    disbursed: /approved|ready for disbursement|disbursed/i,
    disbReturned: /returned|sent back/i,
  },

  messages: {
    institutionRequired: /institution name is required/i,
    invalidInstitution: /invalid institution name/i,
    contactNameRequired: /contact person name is required/i,
    alphabetsOnly: /only alphabets are allowed/i,
    contactNumberRequired: /contact number is required/i,
    digitsOnly: /only digits are allowed/i,
    elevenDigits: /must be 11 digits/i,
    invalidMobile: /invalid mobile number/i,
    emailRequired: /email address is required/i,
    invalidEmail: /invalid email address/i,
    required: /required/i,
    futureDate: /date cannot be in the future/i,
  },

  /** FOL: CP document types that are optional (TC-FOL-072). */
  folOptionalCpDocs: /process flow|shariah compliant operations/i,

  common: {
    toastSuccess:
      '.toast-success, .ngx-toastr.toast-success, .mat-mdc-snack-bar-container:not(.error), .mat-snack-bar-container:not(.error), .swal2-icon-success, .swal2-success, .alert-success, .p-toast-message-success',
    successText: /saved successfully|approved successfully|added successfully|submitted successfully|printed successfully|updated successfully|rejected successfully|deleted successfully|success/i,
    toastError: '.toast-error, .ngx-toastr.toast-error, .swal2-icon-error, .alert-danger, .mat-mdc-snack-bar-container.error, .p-toast-message-error',
    spinner: '.spinner, .loader, mat-spinner, .mat-mdc-progress-spinner, .ngx-spinner-overlay, .loading-overlay, .p-progress-spinner',
    search: 'input[type="search"], input[placeholder*="search" i]',
    card: '.card, mat-card, .task-item, .list-item',
    dialog: '[role="dialog"], mat-dialog-container, .modal.show, .swal2-popup, .p-dialog',
    editor: '[contenteditable="true"], .ql-editor, .ProseMirror, .ck-editor__editable, textarea',
    select: 'select, mat-select, [role="combobox"], p-dropdown, .ng-select',
  },
};
