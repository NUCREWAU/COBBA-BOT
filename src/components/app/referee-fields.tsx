"use client";

import { useState } from "react";

type Row = {
  id?: string;
  firstName?: string;
  surname?: string;
  company?: string;
  position?: string;
  email?: string;
  mobile?: string;
};

export function RefereeFields({ rows }: { rows?: Row[] }) {
  const [list, setList] = useState<Row[]>(rows && rows.length >= 2 ? rows : [{}, {}]);
  return (
    <div>
      {list.map((row, index) => (
        <fieldset key={row.id || index}>
          <legend>Referee {index + 1}</legend>
          <input type="hidden" name="refereeId" value={row.id ?? ""} />
          <label htmlFor={`referee-first-${index}`}>First name</label>
          <input id={`referee-first-${index}`} name="refereeFirst" required maxLength={80} defaultValue={row.firstName ?? ""} />
          <label htmlFor={`referee-surname-${index}`}>Surname</label>
          <input id={`referee-surname-${index}`} name="refereeSurname" required maxLength={80} defaultValue={row.surname ?? ""} />
          <label htmlFor={`referee-company-${index}`}>Company</label>
          <input id={`referee-company-${index}`} name="refereeCompany" required maxLength={160} defaultValue={row.company ?? ""} />
          <label htmlFor={`referee-position-${index}`}>Position title</label>
          <input id={`referee-position-${index}`} name="refereePosition" required maxLength={160} defaultValue={row.position ?? ""} />
          <label htmlFor={`referee-email-${index}`}>Email</label>
          <input id={`referee-email-${index}`} name="refereeEmail" type="email" maxLength={200} defaultValue={row.email ?? ""} placeholder="Email, so the reference request can be sent" />
          <label htmlFor={`referee-mobile-${index}`}>Mobile</label>
          <input id={`referee-mobile-${index}`} name="refereeMobile" type="tel" maxLength={40} defaultValue={row.mobile ?? ""} placeholder="Mobile, optional" />
        </fieldset>
      ))}
      <button type="button" className="text-button" onClick={() => setList((current) => [...current, {}])}>
        Add another referee
      </button>
    </div>
  );
}
