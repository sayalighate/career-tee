export type Kind = 'stage' | 'exam' | 'course' | 'field' | 'job' | 'hobby' | 'skill' | 'family';
export const KINDS: Kind[] = ['stage', 'exam', 'course', 'field', 'family', 'job', 'hobby', 'skill'];

export interface Text {
  title: string;
  summary?: string;
  subjects?: string[];
  tips?: string;
}
export interface Link { url: string; label: string }
export interface NodeData {
  id: string;
  kind: Kind;
  /** ids of nodes a person can go to next (many = multiple paths) */
  next: string[];
  /** optional related nodes (hobbies, side skills, alternatives) */
  related?: string[];
  /** typical duration, free text e.g. "3 years" */
  duration?: string;
  links?: Link[];
  /** `en` is required, other languages optional (fall back to en) */
  text: { en: Text } & Record<string, Partial<Text>>;
}

