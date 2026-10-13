/** UI metadata is not an interpretation. Religious material requires reviewed evidence. */
export type ReviewStatus = 'pending' | 'verified' | 'rejected';
export type EvidenceReference = { id: string; sourceId: number; pageNumber: number; location: string };
export type ApprovedContent = { id: string; text: string; evidence: EvidenceReference[] };
export type JourneyStation = {
  id: string; journeyId: string; title: string; purpose: string; position: [number, number, number];
  surahId: number; order: number; contentStatus: ReviewStatus; content: ApprovedContent | null;
  verseReferences: { surahId: number; ayahFrom: number; ayahTo: number }[];
  tafsirReferences: EvidenceReference[]; relatedTopicIds: string[];
};
export type EducationalJourney = {
  id: string; surahId: number; title: string; description: string;
  stations: JourneyStation[]; presentationStatus: 'prototype' | 'ready';
};
export type DiscoveryProfile = {
  surahId: number; overview: ApprovedContent | null;
  themes: ApprovedContent[]; narratives: ApprovedContent[];
  relatedSurahs: { surahId: number; evidence: EvidenceReference[] }[];
  journeys: { id: string; title: string; href: string; presentationStatus: 'prototype' | 'ready' }[];
};
export type KnowledgeNode = { id: string; kind: 'surah' | 'verse' | 'topic' | 'narrative' | 'station'; label: string; href?: string };
export type KnowledgeRelationship = {
  id: string; from: string; to: string; type: string; evidence: EvidenceReference[];
  verificationStatus: ReviewStatus; editorialStatus: 'draft' | 'approved' | 'rejected';
};
export type KnowledgeGraph = { nodes: KnowledgeNode[]; relationships: KnowledgeRelationship[] };
export type RealmCommand = { kind: 'zoomIn' | 'zoomOut' | 'reset' | 'left' | 'right' | 'up' | 'down' | 'focus' | 'district'; seq: number };
export type RealmSceneProps = {
  /** Restore the current orbit only after an explicit interface-language switch. */
  localeCamera?:{position:[number,number,number];target:[number,number,number]};
  /** Local procedural Juz presentation; does not change any content approval state. */
  juzArchitecture?: { kind: 'hub' } | { kind: 'interior'; juzId: number };
  /** Local TEST_ONLY scenery, never content approval or a verse interpretation. */
  prototypeEnvironment?: import('./local-world-prototypes').PrototypeEnvironment;
  stations: JourneyStation[]; selectedId: string; onSelect: (id: string) => void;
  reducedMotion: boolean; command: RealmCommand; quality: 'balanced' | 'low';
  onReady: () => void; onError: () => void;
  /** Presentation ordinal (station.order + 1), not a Quranic surah relation. */
  onProjection?: (points: import('./world-navigation').ProjectedBuilding[]) => void;
};
