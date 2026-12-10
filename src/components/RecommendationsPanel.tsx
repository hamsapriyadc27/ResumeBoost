import { Check, Compass, FolderPlus, Loader2, Plus } from 'lucide-react';
import type { ProjectRecommendation, RecommendationsResponse } from '../types/resume';

interface RecommendationsPanelProps {
  recommendations: RecommendationsResponse | null;
  loading: boolean;
  existingSkills: string[];
  existingProjectTitles: string[];
  onGenerate?: () => void;
  onAddSkill: (skill: string) => void;
  onAddProject: (project: ProjectRecommendation) => void;
}

export function RecommendationsPanel({
  recommendations,
  loading,
  existingSkills,
  existingProjectTitles,
  onGenerate,
  onAddSkill,
  onAddProject,
}: RecommendationsPanelProps) {
  const existingSkillSet = new Set(existingSkills.map((s) => s.trim().toLowerCase()));

  if (!recommendations && !loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900">
            <Compass className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Skills & project recommendations for this job
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Get tailored skills to build next and concrete portfolio projects with starter bullets
            that bridge gaps for your target role.
          </p>
        </div>

        {onGenerate && (
          <button
            type="button"
            onClick={onGenerate}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Recommend Skills & Projects
          </button>
        )}
      </div>
    );
  }

  if (loading && !recommendations) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex items-center gap-3 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
        Generating skill gaps and project ideas tailored to your target job...
      </div>
    );
  }

  if (!recommendations) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Skills & project improvement plan
          </h2>
          <p className="text-xs text-slate-500">
            Targeted for <span className="font-semibold text-slate-700">{recommendations.target_role}</span>
            {recommendations.ai_note ? ` · ${recommendations.ai_note}` : ''}
          </p>
        </div>

        {onGenerate && (
          <button
            type="button"
            disabled={loading}
            onClick={onGenerate}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? 'Refreshing...' : 'Refresh Recommendations'}
          </button>
        )}
      </div>

      {/* Recommended Skills */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-100 pb-2.5">
          <h3 className="text-sm font-semibold text-slate-900">Recommended skills to learn or highlight</h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {recommendations.skill_recommendations.length} skills
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {recommendations.skill_recommendations.map((item) => {
            const alreadyAdded = existingSkillSet.has(item.skill.trim().toLowerCase());
            return (
              <div
                key={item.skill}
                className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-slate-900">{item.skill}</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        item.priority === 'High' ? 'text-amber-800' : 'text-slate-600'
                      }`}
                    >
                      {item.priority} priority
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{item.reason}</p>
                  <p className="text-xs leading-relaxed text-slate-500">
                    <span className="font-medium text-slate-700">How to show it:</span>{' '}
                    {item.how_to_demonstrate}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => onAddSkill(item.skill)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    alreadyAdded
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {alreadyAdded ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      In Skills
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add to Skills
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Projects */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Recommended portfolio projects to build</h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {recommendations.project_recommendations.length} projects
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {recommendations.project_recommendations.map((project) => {
            const alreadyAdded = existingProjectTitles.some((t) =>
              t.toLowerCase().includes(project.title.toLowerCase())
            );
            return (
              <article
                key={project.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Scope: {project.estimated_time}</span>
                    </div>
                    <h4 className="font-display text-base font-semibold text-slate-900">
                      {project.title}
                    </h4>
                    <p className="text-xs font-medium text-[#1D4ED8]">
                      {project.target_skills.join(' · ')}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">{project.why_it_helps}</p>

                  <div className="space-y-1.5 border-t border-slate-100 pt-3">
                    <div className="text-xs font-semibold text-slate-700">
                      Target resume bullets once built
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-700">
                      {project.sample_bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Add as draft only after building or while planning
                  </span>
                  <button
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => onAddProject(project)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      alreadyAdded
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {alreadyAdded ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Added Draft
                      </>
                    ) : (
                      <>
                        <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Draft Project
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
