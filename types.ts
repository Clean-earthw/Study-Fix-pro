
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface InfographicPrompt {
  title: string;
  prompt: string;
}

export interface InfographicState {
  images: string[];
  activeIndex: number;
  history: string[];
  aspectRatio: AspectRatio;
  isGenerating: boolean;
  isAnalyzing: boolean;
  studyPrompts: InfographicPrompt[];
  error: string | null;
}

export enum GenerationType {
  CREATE = 'CREATE',
  EDIT = 'EDIT',
  STUDY = 'STUDY'
}
