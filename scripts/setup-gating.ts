import {
  SETUP_STEP_TOTAL,
  isPortalUnlocked,
  isSetupFilled,
  setupDoneCount,
  setupSteps,
  type SetupCustomer,
} from "../src/lib/hire/setup";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const filled: SetupCustomer = {
  name: "Acme Mining",
  abn: "12345678901",
  business_address: "1 St Georges Terrace, Perth WA",
  billing_email: "accounts@acme.test",
  hiring_manager_name: "Alex Chen",
  hiring_manager_email: "alex@acme.test",
  hiring_manager_mobile: "0400000000",
  mobilisation_contact_name: "Sam Patel",
  mobilisation_contact_email: "sam@acme.test",
  mobilisation_contact_mobile: "0400000001",
  billing_on_file: "card",
  subscription_status: "active",
  plan_tier: "silver",
  terms_signed_on: "22/12/2026",
  brand_logo_url: "https://example.test/logo.png",
  brand_colour: "#7cc4ff",
  setup_credit_application_done: true,
  approval_status: "approved",
  account_approved_at: "2026-12-22T00:00:00.000Z",
};

const steps = setupSteps(filled);
assert(SETUP_STEP_TOTAL === 5, "Customer Set-up should have 5 steps");
assert(steps.length === 5, "setupSteps should return 5 steps");
assert(!steps.some((step) => /site|supervisor/i.test(`${step.key} ${step.title}`)), "sites and supervisors are not set-up steps");
assert(setupDoneCount(filled) === 5, "a filled customer should have 5 green ticks with no saved site");
assert(isSetupFilled(filled), "set-up should be filled without a hire_sites row");
assert(isPortalUnlocked(filled), "an approved account should unlock without a saved site");
assert(!isPortalUnlocked({ ...filled, terms_signed_on: null }), "missing terms should keep the portal locked");

console.log("setup gating ok");
