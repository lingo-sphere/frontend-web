import type { CourseSkillProfile } from "../services/course.service";
import { tUi } from '@/i18n/ui.text'

export function CourseSkillPromptContext({
  profile,
}: {
  profile?: CourseSkillProfile;
}) {
  if (!profile) return null;
  return (
    <div className="space-y-3 text-sm">
      {profile.instruction && (
        <p className="whitespace-pre-wrap">{profile.instruction}</p>
      )}
      {(profile.reference_text || profile.source_text) && (
        <blockquote className="whitespace-pre-wrap rounded-xl bg-surface-subtle p-3">
          {profile.reference_text || profile.source_text}
        </blockquote>
      )}
      {!!profile.task_requirements?.length && (
        <ul className="list-disc space-y-1 pl-5">
          {profile.task_requirements.map((requirement, index) => (
            <li key={index}>{requirement}</li>
          ))}
        </ul>
      )}
      {!!profile.keywords?.length && (
        <p>{tUi('Từ khóa:')} {profile.keywords.join(", ")}</p>
      )}
      {(!!profile.min_words || !!profile.max_words) && (
        <p className="text-text-secondary">
          {tUi('Độ dài theo đề:')} {profile.min_words || 0}
          {profile.max_words ? `–${profile.max_words}` : tUi(' trở lên')} {tUi('từ.')}
        </p>
      )}
    </div>
  );
}
