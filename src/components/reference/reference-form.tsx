import {
  LEAVE_OPTIONS,
  REHIRE_OPTIONS,
  RELATIONSHIPS,
  SCALE_OPTIONS,
} from "@/lib/references/questions";

type RefereePrefill = {
  fullName: string;
  position: string;
  company: string;
  contactNumber: string;
  email: string;
};

function Pills({ name, options, required = true }: { name: string; options: readonly string[]; required?: boolean }) {
  return (
    <div className="ref-pills">
      {options.map((option) => (
        <label key={option}>
          <input type="radio" name={name} value={option} required={required} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

function Scale({ name, label }: { name: string; label: string }) {
  return (
    <fieldset className="ref-field">
      <legend>{label}</legend>
      <div className="ref-scale">
        <em>Poor</em>
        {SCALE_OPTIONS.map((option) => (
          <label key={option}>
            <input type="radio" name={name} value={option} required />
            <span>{option}</span>
          </label>
        ))}
        <em>Excellent</em>
      </div>
    </fieldset>
  );
}

export function ReferenceForm({
  token,
  prefill,
  privacyUrl,
}: {
  token: string;
  prefill: RefereePrefill;
  privacyUrl: string | null;
}) {
  return (
    <form className="ref-form" action={`/api/reference/${token}`} method="post">
      <section className="ref-section">
        <h2>REFERENCE DETAILS</h2>
        <div className="ref-field">
          <label htmlFor="fullName">Your full name</label>
          <input id="fullName" name="fullName" type="text" required maxLength={160} defaultValue={prefill.fullName} autoComplete="name" />
        </div>
        <div className="ref-field">
          <label htmlFor="position">Your position</label>
          <input id="position" name="position" type="text" required maxLength={160} defaultValue={prefill.position} />
        </div>
        <div className="ref-field">
          <label htmlFor="company">Company</label>
          <input id="company" name="company" type="text" required maxLength={160} defaultValue={prefill.company} />
        </div>
        <div className="ref-field">
          <label htmlFor="contactNumber">Contact number</label>
          <input id="contactNumber" name="contactNumber" type="tel" required maxLength={40} defaultValue={prefill.contactNumber} autoComplete="tel" inputMode="tel" />
        </div>
        <div className="ref-field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required maxLength={200} defaultValue={prefill.email} autoComplete="email" />
        </div>
        <div className="ref-field">
          <label htmlFor="relationship">Your relationship to the candidate</label>
          <select id="relationship" name="relationship" required defaultValue="">
            <option value="" disabled>
              Select
            </option>
            {RELATIONSHIPS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="ref-section">
        <h2>REFERENCE QUESTIONS</h2>
        <div className="ref-field">
          <label htmlFor="employedDates">Can you please confirm the dates they were employed?</label>
          <textarea id="employedDates" name="employedDates" required maxLength={1000} />
        </div>
        <div className="ref-field">
          <label htmlFor="responsibilities">What were the applicant&apos;s job responsibilities when they were working with you in this role?</label>
          <textarea id="responsibilities" name="responsibilities" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="technicalSkills">How would you describe the applicant&apos;s technical skills?</label>
          <textarea id="technicalSkills" name="technicalSkills" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="problemSolving">How would you rate the applicant&apos;s problem-solving skills?</label>
          <textarea id="problemSolving" name="problemSolving" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="teamwork">Was the applicant able to work as part of a team and take direction from their supervisor?</label>
          <textarea id="teamwork" name="teamwork" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="behaviour">Was the applicant&apos;s behaviour during their working hours appropriate and professional?</label>
          <textarea id="behaviour" name="behaviour" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="safety">How was the applicant&apos;s approach to health and safety?</label>
          <textarea id="safety" name="safety" required maxLength={2000} />
        </div>
        <div className="ref-field">
          <label htmlFor="adjustments">Were there any adjustments that needed to be made to assist the worker in their physical capacity to perform the role?</label>
          <textarea id="adjustments" name="adjustments" required maxLength={2000} />
        </div>
        <fieldset className="ref-field">
          <legend>Would you rehire this applicant in the future?</legend>
          <Pills name="rehire" options={REHIRE_OPTIONS} />
        </fieldset>
        <div className="ref-field">
          <label htmlFor="comments">Any comments?</label>
          <textarea id="comments" name="comments" maxLength={2000} />
        </div>
      </section>

      <section className="ref-section">
        <h2>SITE READINESS AND CONDUCT</h2>
        <Scale name="reliability" label="Reliability and attendance" />
        <Scale name="fitness" label="Fitness for duty, drug and alcohol compliance" />
        <Scale name="procedures" label="Following site procedures and permits" />
        <Scale name="attitude" label="Attitude and communication" />
        <Scale name="quality" label="Quality of work" />
        <div className="ref-field">
          <label htmlFor="anythingElse">Anything else we should know about this candidate?</label>
          <textarea id="anythingElse" name="anythingElse" maxLength={2000} />
        </div>
        <fieldset className="ref-field">
          <legend>Did the candidate leave on good terms?</legend>
          <Pills name="leftOnGoodTerms" options={LEAVE_OPTIONS} />
        </fieldset>
        <div className="ref-field">
          <label htmlFor="leaveReason">If no, please give a reason (optional)</label>
          <textarea id="leaveReason" name="leaveReason" maxLength={2000} />
        </div>
      </section>

      <section className="ref-section">
        <h2>DECLARATION</h2>
        <p>I confirm the information I have provided is true and accurate to the best of my knowledge.</p>
        <label className="ref-check">
          <input type="checkbox" name="confirmed" value="I confirm" required />
          <span>I confirm</span>
        </label>
        {privacyUrl ? (
          <a className="ref-privacy" href={privacyUrl} target="_blank" rel="noopener noreferrer">
            Privacy
          </a>
        ) : null}
        <button className="ref-submit" type="submit">
          Submit
        </button>
      </section>
    </form>
  );
}
