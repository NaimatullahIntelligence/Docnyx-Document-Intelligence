/**
 * Billing entitlements smoke test (Stage 3A).
 *
 * Pure library checks: plan definitions and entitlement resolution.
 * No provider calls, no database, no charges.
 */
import { PLANS, PLAN_IDS, getPlan, isPlanId } from "../src/lib/billing/plans";
import {
  billingModeFromEnv,
  resolveEntitlements,
} from "../src/lib/billing/entitlements";

const fail: (message: string) => never = (message) => {
  throw new Error(message);
};

// Plan lookup
for (const id of PLAN_IDS) {
  if (!isPlanId(id)) fail(`plan id ${id} not recognized`);
  if (getPlan(id).id !== id) fail(`getPlan(${id}) mismatch`);
}
if (getPlan("enterprise").id !== "free") fail("unknown plan must fall back to free");
if (getPlan(null).id !== "free") fail("null plan must fall back to free");
if (getPlan(undefined).id !== "free") fail("undefined plan must fall back to free");
if (PLANS.free.priceCentsPerMonth !== 0) fail("free plan must cost 0");

// Limits: positive and ordered Free <= Career <= Pro
const limitKeys = Object.keys(PLANS.free.limits) as Array<
  keyof typeof PLANS.free.limits
>;
for (const key of limitKeys) {
  const free = PLANS.free.limits[key];
  const career = PLANS.career.limits[key];
  const pro = PLANS.pro.limits[key];
  if (!(free > 0)) fail(`free limit ${key} must be positive`);
  if (!(free <= career && career <= pro)) {
    fail(`limits for ${key} must be ordered free<=career<=pro`);
  }
}

// Billing mode parsing: anything unknown is off (inert)
if (billingModeFromEnv({}) !== "off") fail("unset BILLING_MODE must be off");
if (billingModeFromEnv({ BILLING_MODE: "test" }) !== "test") fail("test mode parse");
if (billingModeFromEnv({ BILLING_MODE: "LIVE" }) !== "off") fail("live must be unreachable before Stage 4");
if (billingModeFromEnv({ BILLING_MODE: "live" }) !== "off") fail("live env must behave as off in Stage 3");
if (billingModeFromEnv({ BILLING_MODE: "banana" }) !== "off") fail("unknown mode must be off");

// Unconfigured billing resolves Free even with a paid-looking subscription
const paidSub = { planId: "pro", status: "active" };
if (resolveEntitlements(paidSub, { billingMode: "off" }).planId !== "free") {
  fail("billing off must resolve free");
}
if (resolveEntitlements(null, { billingMode: "test" }).planId !== "free") {
  fail("no subscription must resolve free");
}

// Test mode: active/trialing paid plans entitle; incomplete does not
const active = resolveEntitlements(paidSub, { billingMode: "test" });
if (active.planId !== "pro" || !active.isPaid) fail("active pro must entitle in test mode");
if (
  resolveEntitlements({ planId: "career", status: "trialing" }, { billingMode: "test" })
    .planId !== "career"
) {
  fail("trialing career must entitle");
}
if (
  resolveEntitlements({ planId: "pro", status: "incomplete" }, { billingMode: "test" })
    .planId !== "free"
) {
  fail("incomplete subscription must not entitle");
}

// Cancelled/past-due keep access only inside the paid period
const now = new Date("2026-12-25T00:00:00Z");
const future = new Date("2027-01-25T00:00:00Z");
const past = new Date("2026-11-25T00:00:00Z");
if (
  resolveEntitlements(
    { planId: "career", status: "cancelled", currentPeriodEnd: future },
    { billingMode: "test", now },
  ).planId !== "career"
) {
  fail("cancelled inside paid period must keep access");
}
if (
  resolveEntitlements(
    { planId: "career", status: "cancelled", currentPeriodEnd: past },
    { billingMode: "test", now },
  ).planId !== "free"
) {
  fail("cancelled after paid period must drop to free");
}

// Deterministic: same input, same output
const a = resolveEntitlements(paidSub, { billingMode: "test", now });
const b = resolveEntitlements(paidSub, { billingMode: "test", now });
if (JSON.stringify(a) !== JSON.stringify(b)) fail("resolution must be deterministic");

// --- Stage 3B enforcement ---
const { checkPlanLimit, periodKeyFor, PlanLimitError } = await import(
  "../src/lib/billing/enforcement"
);

// Unconfigured billing: never blocks, even far past Free limits
const offEnt = resolveEntitlements(null, { billingMode: "off" });
if (!checkPlanLimit(offEnt, "conversions", 100000, 1000).allowed) {
  fail("billing off must never block");
}

// Test mode Free: blocks past limit with correct error shape
const freeEnt = resolveEntitlements(null, { billingMode: "test" });
const freeLimit = PLANS.free.limits.conversionsPerMonth;
if (!checkPlanLimit(freeEnt, "conversions", freeLimit - 1, 1).allowed) {
  fail("free at limit-1 must pass");
}
const blocked = checkPlanLimit(freeEnt, "conversions", freeLimit, 1);
if (blocked.allowed) fail("free past limit must block");
if (blocked.error?.code !== "plan_limit_exceeded" || blocked.error?.status !== 429) {
  fail("blocked decision must carry plan_limit_exceeded/429");
}
if (!blocked.error.message.includes("Free")) fail("limit message must name the plan");
const thrown = new PlanLimitError(blocked);
if (thrown.status !== 429 || thrown.code !== "plan_limit_exceeded") {
  fail("PlanLimitError shape mismatch");
}

// Higher plan passes where Free blocks
const proEnt = resolveEntitlements(paidSub, { billingMode: "test" });
if (!checkPlanLimit(proEnt, "conversions", freeLimit, 1).allowed) {
  fail("pro must pass where free blocks");
}

// Period key format
if (periodKeyFor(new Date("2026-12-25T00:00:00Z")) !== "2026-12") {
  fail("period key must be YYYY-MM");
}

// --- Stage 3C checkout + webhooks ---
const { TestCheckoutAdapter, assertCheckoutAllowed, BillingGuardError } =
  await import("../src/lib/billing/checkout");
const { BillingEventStore, signBillingPayload, verifyBillingSignature } =
  await import("../src/lib/billing/webhooks");

// Live keys refused in test mode; checkout disabled while off
let guardThrew = false;
try {
  assertCheckoutAllowed("test", "sk_live_example");
} catch (error) {
  guardThrew = error instanceof BillingGuardError;
}
if (!guardThrew) fail("live key must be refused in test mode");
guardThrew = false;
try {
  assertCheckoutAllowed("off", "sk_test_example");
} catch (error) {
  guardThrew = error instanceof BillingGuardError;
}
if (!guardThrew) fail("checkout must be disabled while billing is off");

// Test checkout session: created locally, no charge
const adapter = new TestCheckoutAdapter("test", "sk_test_example");
const session = await adapter.createSession({
  userId: "user_1",
  planId: "career",
  successUrl: "/ok",
  cancelUrl: "/cancel",
});
if (!session.testMode || !session.id.startsWith("cs_test_")) {
  fail("test checkout session shape mismatch");
}

// Webhook signature: valid passes, tampered fails
const secret = "whsec_test_example";
const payload = JSON.stringify({
  id: "evt_1",
  type: "checkout.session.completed",
  data: { userId: "user_1", planId: "career" },
});
const signature = signBillingPayload(payload, secret);
if (!verifyBillingSignature(payload, signature, secret)) {
  fail("valid webhook signature must verify");
}
if (verifyBillingSignature(payload + "x", signature, secret)) {
  fail("tampered payload must fail signature verification");
}
if (verifyBillingSignature(payload, "sha256=deadbeef", secret)) {
  fail("bad signature must be rejected");
}

// Idempotency: same event twice, one state change
const store = new BillingEventStore();
const event = JSON.parse(payload);
const first = store.apply(event);
const second = store.apply(event);
if (!first.applied || first.duplicate) fail("first event must apply");
if (second.applied || !second.duplicate) fail("replayed event must be a duplicate no-op");
if (store.getSubscription("user_1")?.status !== "active") {
  fail("checkout completion must activate the subscription");
}

// State transitions feed entitlements
store.apply({
  id: "evt_2",
  type: "invoice.payment_failed",
  data: { userId: "user_1", planId: "career" },
});
if (store.getSubscription("user_1")?.status !== "past_due") {
  fail("payment failure must move subscription to past_due");
}
store.apply({
  id: "evt_3",
  type: "customer.subscription.deleted",
  data: {
    userId: "user_1",
    planId: "career",
    currentPeriodEnd: "2026-11-25T00:00:00Z",
  },
});
const afterCancel = resolveEntitlements(store.getSubscription("user_1"), {
  billingMode: "test",
  now,
});
if (afterCancel.planId !== "free") {
  fail("cancelled past period end must drop entitlements to free");
}

// --- Stage 3D invoices ---
const { INVOICE_FIXTURE, renderInvoiceHtml, invoiceTotalCents, formatMoney } =
  await import("../src/lib/billing/invoices");
if (invoiceTotalCents(INVOICE_FIXTURE) !== 900) fail("invoice fixture total must be 900 cents");
if (formatMoney(900) !== "USD 9.00") fail("money formatting mismatch");
const invoiceHtml = renderInvoiceHtml(INVOICE_FIXTURE);
for (const needle of ["INV-TEST-0001", "USD 9.00", "Career", "TEST MODE", "paid"]) {
  if (!invoiceHtml.includes(needle)) fail(`invoice render missing ${needle}`);
}
if (renderInvoiceHtml(INVOICE_FIXTURE) !== invoiceHtml) {
  fail("invoice render must be deterministic");
}

// --- Stage 4A billing store ---
const { InMemoryBillingStore, subscriptionRowToState } = await import(
  "../src/lib/billing/store"
);
const billingStore = new InMemoryBillingStore();
if ((await billingStore.getSubscription("user_9")) !== null) {
  fail("unknown user must have no subscription");
}
await billingStore.upsertSubscription("user_9", {
  planId: "pro",
  status: "active",
  currentPeriodEnd: future,
});
const lookedUp = await billingStore.getSubscription("user_9");
if (lookedUp?.planId !== "pro") fail("per-user subscription lookup failed");
const perUserEnt = resolveEntitlements(lookedUp, { billingMode: "test", now });
if (!perUserEnt.isPaid) fail("looked-up pro subscription must entitle");
if ((await billingStore.incrementUsage("user_9", "conversions", "2026-12", 3)) !== 3) {
  fail("usage increment mismatch");
}
if ((await billingStore.getUsage("user_9", "conversions", "2026-12")) !== 3) {
  fail("usage read mismatch");
}
const storeEvent = {
  id: "evt_store_1",
  type: "checkout.session.completed",
  data: { userId: "user_9", planId: "pro" },
};
if (!(await billingStore.recordEvent(storeEvent))) fail("first event must record");
if (await billingStore.recordEvent(storeEvent)) {
  fail("duplicate event must not record twice");
}
const mapped = subscriptionRowToState({
  planId: "career",
  status: "banana",
  currentPeriodEnd: null,
});
if (mapped.status !== "incomplete") fail("unknown row status must map to incomplete");


// --- Stage 7B end-to-end test-mode flow audit ---
// Live-key guard also covers restricted keys; free plan cannot check out
guardThrew = false;
try {
  assertCheckoutAllowed("test", "rk_live_example");
} catch (error) {
  guardThrew = error instanceof BillingGuardError;
}
if (!guardThrew) fail("restricted live key must be refused in test mode");
let freeCheckoutThrew = false;
try {
  await adapter.createSession({
    userId: "user_1",
    planId: "free",
    successUrl: "/ok",
    cancelUrl: "/cancel",
  });
} catch (error) {
  freeCheckoutThrew = error instanceof BillingGuardError;
}
if (!freeCheckoutThrew) fail("free plan checkout must be refused");

// Full flow: checkout pro -> downgrade career -> cancel inside period
const flow = new BillingEventStore();
flow.apply({
  id: "evt_flow_1",
  type: "checkout.session.completed",
  data: { userId: "user_flow", planId: "pro" },
});
if (
  resolveEntitlements(flow.getSubscription("user_flow"), {
    billingMode: "test",
    now,
  }).planId !== "pro"
) {
  fail("flow: checkout must entitle pro");
}
flow.apply({
  id: "evt_flow_2",
  type: "checkout.session.completed",
  data: { userId: "user_flow", planId: "career" },
});
if (
  resolveEntitlements(flow.getSubscription("user_flow"), {
    billingMode: "test",
    now,
  }).planId !== "career"
) {
  fail("flow: downgrade must entitle career, not pro");
}
flow.apply({
  id: "evt_flow_3",
  type: "customer.subscription.deleted",
  data: {
    userId: "user_flow",
    planId: "career",
    currentPeriodEnd: "2027-01-25T00:00:00Z",
  },
});
if (
  resolveEntitlements(flow.getSubscription("user_flow"), {
    billingMode: "test",
    now,
  }).planId !== "career"
) {
  fail("flow: cancel inside paid period must keep career until period end");
}

// Past-due outside the paid period drops to free
if (
  resolveEntitlements(
    { planId: "pro", status: "past_due", currentPeriodEnd: past },
    { billingMode: "test", now },
  ).planId !== "free"
) {
  fail("past-due after paid period must drop to free");
}

// Enforcement covers every metered metric, not only conversions
for (const metric of ["ocrPages", "osActions"] as const) {
  const limit =
    metric === "ocrPages"
      ? PLANS.free.limits.ocrPagesPerMonth
      : PLANS.free.limits.osActionsPerMonth;
  if (checkPlanLimit(freeEnt, metric, limit, 1).allowed) {
    fail(`free ${metric} past limit must block`);
  }
  if (!checkPlanLimit(proEnt, metric, limit, 1).allowed) {
    fail(`pro ${metric} must pass where free blocks`);
  }
}

// Open (unpaid) invoice renders its status and test-mode badge
const unpaidHtml = renderInvoiceHtml({ ...INVOICE_FIXTURE, status: "open" });
if (!unpaidHtml.includes("open") || !unpaidHtml.includes("TEST MODE")) {
  fail("open invoice must render status + TEST MODE");
}

console.log(
  `billing ok: ${PLAN_IDS.length} plans, free default inert, enforcement, test checkout guard, webhook signature + idempotency, invoice render fixture, durable-store interface, e2e flow (downgrade/cancel/past-due/metrics) ok`,
);
