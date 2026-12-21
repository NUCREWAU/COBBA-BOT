'use client';

import { overrideOfferAward } from '@/lib/hire/pay-actions';
import { MODERN_AWARD_CATALOGUE } from '@/lib/pay/modern-awards';

export function AwardOverride({ offerId, value }: { offerId: string; value: string }) {
  return (
    <form action={overrideOfferAward} className="award-override">
      <label className="fld">
        <span>NUCREW award override</span>
        <select name="match" defaultValue={value}>
          {MODERN_AWARD_CATALOGUE.flatMap((award) => award.classifications.map((row) => (
            <option key={`${award.code}-${row.id}`} value={`${award.code}|${row.id}`}>{award.code} · {row.name}</option>
          )))}
        </select>
      </label>
      <div className="doc-builder-actions">
        <button className="btn ghost" type="submit" name="intent" value="save">Save award</button>
        <button className="btn mint" type="submit" name="signOff" value="yes">Confirm award</button>
      </div>
    </form>
  );
}
