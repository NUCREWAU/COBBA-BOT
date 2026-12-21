import { readPaySignRecord } from '@/lib/hire/pay-pack-store';
import { PaySignForm } from './PaySignForm';
import '../../../portal/hire-portal.css';

export const metadata = { title: 'Sign Cobba Pay document' };

export default async function PaySignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const record = await readPaySignRecord(token);
  if (!record) {
    return (
      <main className="track">
        <h1>This link is not active.</h1>
        <p>Open the link from your SMS or email.</p>
      </main>
    );
  }
  return (
    <main className="track hire-app pay-sign">
      <p className="setup-copy">COBBA BOT · Cobba Pay</p>
      <h1>{record.title}</h1>
      <p>Review the populated particulars, then sign electronically. Dates use DD/MM/YYYY.</p>
      <ul>
        <li><b>Candidate</b> {record.candidateName}</li>
        <li><b>Client / company</b> {record.companyName}{record.companyAbn ? ` · ABN ${record.companyAbn}` : ''}</li>
        <li><b>Role</b> {record.role}</li>
        <li><b>Site</b> {record.site}</li>
        <li><b>Start date</b> {record.startDate}</li>
        <li><b>Approved quote</b> {record.rate} · {record.roster}</li>
      </ul>
      <iframe className="credit-preview pay-sign-pdf" title={record.title} src={`/api/pay/sign/${token}/pdf`} />
      {record.status === 'signed' ? (
        <p className="banner ok" role="status">Signed {record.signatureName ? `by ${record.signatureName}` : ''}.</p>
      ) : (
        <PaySignForm token={token} title={record.title} />
      )}
    </main>
  );
}
