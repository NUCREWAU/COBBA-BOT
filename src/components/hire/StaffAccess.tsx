'use client';

import { createContext, useContext } from 'react';

const StaffContext = createContext(false);

export function StaffAccess({ staff, children }: { staff: boolean; children: React.ReactNode }) {
  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}

export function useStaffAccess() {
  return useContext(StaffContext);
}
