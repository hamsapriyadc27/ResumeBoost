import type { ResumeSections } from '../types/resume';

interface ResumePreviewProps {
  sections: ResumeSections;
  targetRole?: string;
}

export function ResumePreview({ sections, targetRole }: ResumePreviewProps) {
  const { contact, summary, education, skills, experience, projects } = sections;
  const contactDetails = [contact.email, contact.phone].filter(Boolean);

  return (
    <article
      aria-label="Resume document preview"
      className="mx-auto w-full max-w-[820px] rounded-xl border border-slate-200 bg-white p-7 sm:p-10 shadow-[0_8px_30px_rgba(11,19,43,0.06)] text-[#0F172A]"
    >
      {/* Header */}
      <header className="flex flex-col-reverse gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5 min-w-0">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B132B]">
            {contact.name || 'Your Full Name'}
          </h2>
          {targetRole && (
            <p className="text-sm font-medium text-[#1D4ED8]">{targetRole}</p>
          )}
          {contactDetails.length > 0 && (
            <p className="text-xs text-slate-600">{contactDetails.join('  ·  ')}</p>
          )}
          {contact.links.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-xs text-slate-700">
              {contact.links.map((link, idx) => (
                <span key={idx} className="break-all">
                  {link.replace(/^https?:\/\/(www\.)?/, '')}
                </span>
              ))}
            </div>
          )}
        </div>

        {contact.photoDataUrl && (
          <img
            src={contact.photoDataUrl}
            alt={contact.name || 'Candidate portrait'}
            referrerPolicy="no-referrer"
            className="h-20 w-20 rounded-full border border-slate-200 object-cover shrink-0"
          />
        )}
      </header>

      <div className="mt-5 space-y-5 text-[13px] leading-relaxed text-slate-800">
        {summary.trim() && (
          <section className="space-y-1.5">
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-700 uppercase">
              Professional Profile
            </h3>
            <p className="text-slate-700">{summary}</p>
          </section>
        )}

        {education.some((e) => e.trim()) && (
          <section className="space-y-1.5">
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-700 uppercase">
              Education
            </h3>
            <ul className="space-y-1">
              {education
                .filter((e) => e.trim())
                .map((edu, idx) => (
                  <li key={idx} className="font-medium text-slate-800">
                    {edu}
                  </li>
                ))}
            </ul>
          </section>
        )}

        {skills.some((s) => s.trim()) && (
          <section className="space-y-1.5">
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-700 uppercase">
              Technical Skills
            </h3>
            <p className="text-slate-800">{skills.filter((s) => s.trim()).join(' · ')}</p>
          </section>
        )}

        {projects.length > 0 && (
          <section className="space-y-3">
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-700 uppercase">
              Projects
            </h3>
            <div className="space-y-3">
              {projects.map((proj, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="font-semibold text-slate-900">{proj.title}</div>
                  {proj.bullets.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {proj.bullets
                        .filter((b) => b.trim())
                        .map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {experience.length > 0 && (
          <section className="space-y-3">
            <h3 className="border-b border-slate-200 pb-1 text-[11px] font-bold tracking-[0.14em] text-slate-700 uppercase">
              Experience & Achievements
            </h3>
            <div className="space-y-3">
              {experience.map((exp, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="font-semibold text-slate-900">{exp.title}</div>
                  {exp.bullets.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {exp.bullets
                        .filter((b) => b.trim())
                        .map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
