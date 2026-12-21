'use client';

import { useState } from 'react';
import { setChecklistAnswer } from '@/lib/hire/onboard-actions';
import { sectionLabel, type Answer, type TemplateSection } from '@/lib/hire/onboard-catalog';
import { BookMedicalButton } from '@/components/hire/BookMedicalButton';
import { OverridePdfButton } from '@/components/hire/OverridePdfButton';
import type { MedicalBooking } from '@/lib/hire/portal-state';

function appointmentLabel(iso: string, tz: string) {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz }).format(date);
  const time = new Intl.DateTimeFormat('en-AU', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(date);
  return `${day} ${time} AWST`;
}

export function MobilisingChecklist(props: {
  personId: string;
  sections: TemplateSection[];
  answers: Record<string, Answer>;
  notes: Record<string, string>;
  medicalBooking: MedicalBooking | null;
  canEdit: boolean;
  bookOpen: boolean;
  timezone: string;
}) {
  const [open, setOpen] = useState<number | null>(props.sections[0]?.n ?? null);
  return (
    <div className="mobe-groups">
      {props.sections.map((section) => {
        const items = section.items.filter((item) => !item.hidden);
        const done = items.filter((item) => props.answers[item.id] === 'yes' || props.answers[item.id] === 'na').length;
        const expanded = open === section.n;
        const pct = items.length ? Math.round((done / items.length) * 100) : 0;
        const status = done === items.length && items.length > 0 ? 'Done' : done > 0 ? 'Working' : 'Waiting';
        return (
          <div key={section.n} className="mobe-group">
            <button type="button" className="mobe-group-h" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : section.n)}>
              <b>{sectionLabel(section)}</b>
              <span>{done} of {items.length}</span>
              <div className={done === items.length ? 'progress done' : 'progress'}><div style={{ width: `${pct}%` }} /></div>
              <span className={status === 'Done' ? 'pill green' : status === 'Working' ? 'pill orange' : 'pill grey'}>{status}</span>
            </button>
            {expanded && items.map((item) => {
              const answer = props.answers[item.id] ?? 'no';
              const note = props.notes[item.id] || (answer === 'yes' ? 'Complete' : answer === 'na' ? 'Not required' : 'Still outstanding');
              const booking = item.title === 'Medical Booking' ? props.medicalBooking : null;
              return (
                <div key={item.id} className="check-row">
                  <div className="grow">
                    <b>{item.title}</b>
                    <small>{booking ? (booking.status === 'confirmed' ? 'Booking confirmed' : 'Booking requested') : note}</small>
                    {booking?.status === 'confirmed' && (
                      <small className="booking-confirm">
                        {booking.appointmentAt ? appointmentLabel(booking.appointmentAt, props.timezone) : ''}
                        {booking.clinicLocation ? ` · ${booking.clinicLocation}` : ''}
                        {booking.bookingReference ? ` · Ref ${booking.bookingReference}` : ''}
                      </small>
                    )}
                    {item.title === 'Medical Booking' && <div style={{ marginTop: 8 }}><BookMedicalButton personId={props.personId} defaultOpen={props.bookOpen} /></div>}
                  </div>
                  {props.canEdit && answer !== 'yes' && (
                    <div className="quiet-override">
                      <OverridePdfButton personId={props.personId} itemId={item.id} />
                      <span aria-hidden="true">·</span>
                      <form action={setChecklistAnswer}>
                        <input type="hidden" name="personId" value={props.personId} />
                        <input type="hidden" name="itemId" value={item.id} />
                        <button type="submit" name="answer" value="yes" className="quiet-link">Mark done</button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
