import { Plus, Trash2 } from 'lucide-react';
import type { ResumeEntry, ResumeSections } from '../types/resume';
import { PhotoUploader } from './PhotoUploader';

interface SectionEditorProps {
  sections: ResumeSections;
  onChange: (next: ResumeSections) => void;
}

export function SectionEditor({ sections, onChange }: SectionEditorProps) {
  const updateContact = (field: 'name' | 'email' | 'phone', value: string) => {
    onChange({
      ...sections,
      contact: { ...sections.contact, [field]: value },
    });
  };

  const updateLinks = (value: string) => {
    const links = value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onChange({
      ...sections,
      contact: { ...sections.contact, links },
    });
  };

  const updateEducation = (index: number, value: string) => {
    const next = [...sections.education];
    next[index] = value;
    onChange({ ...sections, education: next });
  };

  const addEducation = () => {
    onChange({ ...sections, education: [...sections.education, ''] });
  };

  const removeEducation = (index: number) => {
    onChange({
      ...sections,
      education: sections.education.filter((_, i) => i !== index),
    });
  };

  const updateSkillsText = (value: string) => {
    const skills = value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onChange({ ...sections, skills });
  };

  const updateEntryGroup = (
    key: 'experience' | 'projects',
    entries: ResumeEntry[]
  ) => {
    onChange({ ...sections, [key]: entries });
  };

  const renderEntryGroup = (
    key: 'experience' | 'projects',
    label: string,
    emptyHint: string
  ) => {
    const entries = sections[key];

    const addEntry = () => {
      updateEntryGroup(key, [...entries, { title: '', bullets: [''] }]);
    };

    const removeEntry = (entryIdx: number) => {
      updateEntryGroup(
        key,
        entries.filter((_, i) => i !== entryIdx)
      );
    };

    const updateTitle = (entryIdx: number, title: string) => {
      const next = entries.map((e, i) => (i === entryIdx ? { ...e, title } : e));
      updateEntryGroup(key, next);
    };

    const updateBullet = (entryIdx: number, bulletIdx: number, value: string) => {
      const next = entries.map((e, i) => {
        if (i !== entryIdx) return e;
        const nextBullets = e.bullets.map((b, bi) => (bi === bulletIdx ? value : b));
        return { ...e, bullets: nextBullets };
      });
      updateEntryGroup(key, next);
    };

    const addBullet = (entryIdx: number) => {
      const next = entries.map((e, i) =>
        i === entryIdx ? { ...e, bullets: [...e.bullets, ''] } : e
      );
      updateEntryGroup(key, next);
    };

    const removeBullet = (entryIdx: number, bulletIdx: number) => {
      const next = entries.map((e, i) => {
        if (i !== entryIdx) return e;
        return { ...e, bullets: e.bullets.filter((_, bi) => bi !== bulletIdx) };
      });
      updateEntryGroup(key, next);
    };

    return (
      <section className="space-y-4 border-t border-slate-200 pt-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{label}</h2>
            <p className="text-xs text-slate-500">{emptyHint}</p>
          </div>
          <button
            type="button"
            onClick={addEntry}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add {key === 'experience' ? 'Role' : 'Project'}
          </button>
        </div>

        {entries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
            No {key} entries yet. Click &ldquo;Add {key === 'experience' ? 'Role' : 'Project'}&rdquo; to
            add one.
          </p>
        ) : (
          <div className="space-y-4">
            {entries.map((entry, entryIdx) => (
              <div
                key={entryIdx}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor={`${key}-title-${entryIdx}`}
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      {key === 'experience' ? 'Role & Company (with dates)' : 'Project Title (with dates)'}
                    </label>
                    <input
                      id={`${key}-title-${entryIdx}`}
                      type="text"
                      value={entry.title}
                      onChange={(e) => updateTitle(entryIdx, e.target.value)}
                      placeholder={
                        key === 'experience'
                          ? 'Software Intern — Acme Labs (May 2025 - Aug 2025)'
                          : 'Campus Transit Tracker (Jan 2026 - Mar 2026)'
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeEntry(entryIdx)}
                    aria-label={`Remove ${key} entry ${entryIdx + 1}`}
                    className="mt-5 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">Bullets</span>
                    <button
                      type="button"
                      onClick={() => addBullet(entryIdx)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      + Add bullet
                    </button>
                  </div>
                  {entry.bullets.map((bullet, bulletIdx) => (
                    <div key={bulletIdx} className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        aria-label={`${label} entry ${entryIdx + 1} bullet ${bulletIdx + 1}`}
                        value={bullet}
                        onChange={(e) => updateBullet(entryIdx, bulletIdx, e.target.value)}
                        placeholder="Built a REST API endpoint reducing lookup time by 35%..."
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                      <button
                        type="button"
                        onClick={() => removeBullet(entryIdx, bulletIdx)}
                        aria-label={`Delete bullet ${bulletIdx + 1}`}
                        className="mt-1 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Contact Section */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Contact & Photo</h2>
          <p className="text-xs text-slate-500">
            Used for completeness and formatting checks; stripped before AI rewrite calls.
          </p>
        </div>

        <PhotoUploader
          photoDataUrl={sections.contact.photoDataUrl}
          onChange={(dataUrl) =>
            onChange({
              ...sections,
              contact: { ...sections.contact, photoDataUrl: dataUrl },
            })
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="contact-name"
              type="text"
              value={sections.contact.name}
              onChange={(e) => updateContact('name', e.target.value)}
              placeholder="Aarav Mehta"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              value={sections.contact.email}
              onChange={(e) => updateContact('email', e.target.value)}
              placeholder="name@university.edu"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={sections.contact.phone}
              onChange={(e) => updateContact('phone', e.target.value)}
              placeholder="+1 (555) 234-5678"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="contact-links" className="block text-xs font-semibold text-slate-700 mb-1">
              Links (comma-separated)
            </label>
            <input
              id="contact-links"
              type="text"
              value={sections.contact.links.join(', ')}
              onChange={(e) => updateLinks(e.target.value)}
              placeholder="https://github.com/username, https://linkedin.com/in/username"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </div>
      </section>

      {/* Summary Section */}
      <section className="space-y-2 border-t border-slate-200 pt-6">
        <label htmlFor="section-summary" className="block font-display text-lg font-semibold text-slate-900">
          Summary
        </label>
        <p className="text-xs text-slate-500">
          1–2 crisp sentences stating your degree focus and target role.
        </p>
        <textarea
          id="section-summary"
          rows={3}
          value={sections.summary}
          onChange={(e) => onChange({ ...sections, summary: e.target.value })}
          placeholder="Computer Science junior focused on full-stack TypeScript development and automated testing..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
        />
      </section>

      {/* Education Section */}
      <section className="space-y-3 border-t border-slate-200 pt-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">Education</h2>
            <p className="text-xs text-slate-500">Degree, institution, graduation year, and optional GPA.</p>
          </div>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Education
          </button>
        </div>

        {sections.education.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
            No education lines detected yet.
          </p>
        ) : (
          <div className="space-y-2">
            {sections.education.map((edu, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label={`Education entry ${idx + 1}`}
                  value={edu}
                  onChange={(e) => updateEducation(idx, e.target.value)}
                  placeholder="B.S. in Computer Science, State University (2023 - 2027)"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
                <button
                  type="button"
                  onClick={() => removeEducation(idx)}
                  aria-label={`Remove education entry ${idx + 1}`}
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Skills Section */}
      <section className="space-y-2 border-t border-slate-200 pt-6">
        <label htmlFor="section-skills" className="block font-display text-lg font-semibold text-slate-900">
          Skills
        </label>
        <p className="text-xs text-slate-500">
          Comma-separated technical skills, languages, frameworks, and tools.
        </p>
        <input
          id="section-skills"
          type="text"
          value={sections.skills.join(', ')}
          onChange={(e) => updateSkillsText(e.target.value)}
          placeholder="Python, JavaScript, React, SQL, Git, Docker"
          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
        />
      </section>

      {/* Experience & Projects */}
      {renderEntryGroup(
        'experience',
        'Experience',
        'Internships, part-time roles, or teaching assistantships (optional for students).'
      )}

      {renderEntryGroup(
        'projects',
        'Projects',
        'Academic, hackathon, or personal projects with action-oriented bullets.'
      )}
    </div>
  );
}
