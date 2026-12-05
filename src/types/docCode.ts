export type DidacticLevel = 'Básico' | 'Intermediário' | 'Avançado';

export interface GenerateRequestPayload {
  idea: string;
  technologies: string;
  level: DidacticLevel;
}

export interface OfficialDocItem {
  index: number;
  title: string;
  uri: string;
  domain: string;
  summary: string;
  sourceType: 'grounding' | 'url_context' | 'reference';
}

export interface DocCodeResult {
  idea: string;
  technologies: string;
  level: DidacticLevel;
  filename: string;
  language: string;
  code: string;
  docs: OfficialDocItem[];
  searchQueries: string[];
  isDemo?: boolean;
}

export interface GroundingChunkInput {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface UrlMetadataInput {
  retrievedUrl?: string;
  urlRetrievalStatus?: string;
}
