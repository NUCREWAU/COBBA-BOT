export type PayrollStatus = "not_configured" | "queued" | "sent" | "failed";

export type PayrollHandoffPayload = {
  tenantId: string;
  mobilisationId: string;
  candidateName: string;
  clientName: string;
  siteName: string;
  roleName: string;
  startOn: string | null;
  completedAt: string;
};

export type PayrollHandoffResult = {
  status: PayrollStatus;
  detail: string;
};

export interface PayrollAdapter {
  readonly name: string;
  handoff(payload: PayrollHandoffPayload): Promise<PayrollHandoffResult>;
}

export function payrollAdapter(): PayrollAdapter | null {
  return null;
}

export async function payrollHandoff(payload: PayrollHandoffPayload): Promise<PayrollHandoffResult> {
  const adapter = payrollAdapter();
  if (!adapter) {
    return { status: "not_configured", detail: "Payroll handoff is not connected." };
  }
  return adapter.handoff(payload);
}
