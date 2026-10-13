import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ApprovedContent, DiscoveryProfile, EducationalJourney, EvidenceReference, JourneyStation, KnowledgeGraph, KnowledgeNode, KnowledgeRelationship, ReviewStatus } from '../src/lib/discovery-types';

type Row = Record<string, string | number | null>;
function read<T>(query: (db: DatabaseSync) => T, empty: T): T {
  const path = join(process.cwd(), 'database', 'quranverse.sqlite');
  if (!existsSync(path)) return empty;
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    if (!db.prepare("SELECT name FROM sqlite_master WHERE type='view' AND name='published_editorial_content'").get()) return empty;
    return query(db);
  } finally { db.close(); }
}
function evidence(db: DatabaseSync, id: string, relationship = false): EvidenceReference[] {
  const table = relationship ? 'relationship_evidence' : 'content_evidence';
  const column = relationship ? 'relationship_id' : 'content_id';
  return (db.prepare(`SELECT e.id,e.source_id,e.page_number,e.location FROM verified_source_evidence e JOIN ${table} l ON l.evidence_id=e.id WHERE l.${column}=? ORDER BY e.id`).all(id) as Row[])
    .map(row => ({ id: String(row.id), sourceId: Number(row.source_id), pageNumber: Number(row.page_number), location: String(row.location) }));
}
function content(db: DatabaseSync, id: string | null): ApprovedContent | null {
  if (!id) return null;
  const row = db.prepare('SELECT id,body FROM published_editorial_content WHERE id=?').get(id) as Row | undefined;
  return row ? { id: String(row.id), text: String(row.body), evidence: evidence(db, String(row.id)) } : null;
}
function graph(db: DatabaseSync, surahId?: number): KnowledgeGraph {
  const rows = db.prepare('SELECT * FROM published_relationships ORDER BY id').all() as Row[];
  const nodeRows = db.prepare(`SELECT n.*,s.name_ar,js.title AS station_title FROM knowledge_nodes n
    LEFT JOIN surahs s ON s.number=n.surah_number LEFT JOIN journey_stations js ON js.id=n.station_id`).all() as Row[];
  const byId = new Map(nodeRows.map(row => [String(row.id), row]));
  const selected = rows.filter(row => surahId === undefined || [row.from_node_id, row.to_node_id].some(id => Number(byId.get(String(id))?.surah_number) === surahId));
  const ids = new Set(selected.flatMap(row => [String(row.from_node_id), String(row.to_node_id)]));
  const nodes: KnowledgeNode[] = nodeRows.filter(row => ids.has(String(row.id))).map(row => {
    const kind = String(row.kind) as KnowledgeNode['kind'];
    const approved = row.content_id ? content(db, String(row.content_id)) : null;
    const label = kind === 'surah' ? String(row.name_ar) : kind === 'verse' ? `${row.name_ar} · الآية ${row.ayah_number}`
      : kind === 'station' ? String(row.station_title) : approved?.text ?? '';
    return { id: String(row.id), kind, label, ...(row.surah_number ? { href: kind === 'verse' ? `/surah/${row.surah_number}?ayah=${row.ayah_number}` : `/surah/${row.surah_number}` } : {}) };
  });
  const relationships: KnowledgeRelationship[] = selected.map(row => ({ id: String(row.id), from: String(row.from_node_id), to: String(row.to_node_id), type: String(row.relationship_type),
    evidence: evidence(db, String(row.id), true), verificationStatus: 'verified', editorialStatus: 'approved' }));
  return { nodes, relationships };
}
export function getKnowledgeGraph(surahId?: number): KnowledgeGraph {
  if (surahId !== undefined && (!Number.isInteger(surahId) || surahId < 1 || surahId > 114)) return { nodes: [], relationships: [] };
  return read(db => graph(db, surahId), { nodes: [], relationships: [] });
}
export function getDiscoveryProfiles(): DiscoveryProfile[] {
  return read(db => (db.prepare('SELECT surah_number FROM discovery_profiles ORDER BY surah_number').all() as Row[]).map(profile => {
    const surahId = Number(profile.surah_number);
    const approved = db.prepare('SELECT id,kind FROM published_editorial_content WHERE surah_number=? ORDER BY id').all(surahId) as Row[];
    const ofKind = (kind: string) => approved.filter(row => row.kind === kind).map(row => content(db, String(row.id))!).filter(Boolean);
    const approvedGraph = graph(db, surahId);
    const relatedSurahs = approvedGraph.relationships.flatMap(edge => {
      const from = db.prepare('SELECT kind,surah_number FROM knowledge_nodes WHERE id=?').get(edge.from) as Row;
      const to = db.prepare('SELECT kind,surah_number FROM knowledge_nodes WHERE id=?').get(edge.to) as Row;
      if (from.kind !== 'surah' || to.kind !== 'surah') return [];
      return [{ surahId: Number(from.surah_number) === surahId ? Number(to.surah_number) : Number(from.surah_number), evidence: edge.evidence }];
    });
    const journeys = (db.prepare('SELECT id,title,presentation_status FROM educational_journeys WHERE surah_number=? ORDER BY id').all(surahId) as Row[])
      .map(row => ({ id: String(row.id), title: String(row.title), href: `/world/surah/${surahId}`, presentationStatus: String(row.presentation_status) as 'prototype' | 'ready' }));
    return { surahId, overview: ofKind('overview')[0] ?? null, themes: ofKind('theme'), narratives: ofKind('narrative'), relatedSurahs, journeys };
  }), []);
}
export function getJourney(surahId: number): EducationalJourney | null {
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) return null;
  return read(db => {
    const journey = db.prepare('SELECT * FROM educational_journeys WHERE surah_number=? ORDER BY id LIMIT 1').get(surahId) as Row | undefined;
    if (!journey) return null;
    const stations: JourneyStation[] = (db.prepare('SELECT js.*,c.status AS content_status FROM journey_stations js LEFT JOIN editorial_content c ON c.id=js.content_id WHERE journey_id=? ORDER BY sort_order').all(String(journey.id)) as Row[]).map(row => {
      const approved = content(db, row.content_id ? String(row.content_id) : null);
      const citations = approved ? db.prepare(`SELECT e.surah_number,e.ayah_from,e.ayah_to,e.id,e.source_id,e.page_number,e.location,s.kind FROM verified_source_evidence e
        JOIN content_evidence ce ON ce.evidence_id=e.id JOIN sources s ON s.id=e.source_id WHERE ce.content_id=?`).all(approved.id) as Row[] : [];
      return { id: String(row.id), journeyId: String(journey.id), surahId: Number(row.surah_number), title: String(row.title), purpose: String(row.purpose), order: Number(row.sort_order),
        position: [Number(row.x),Number(row.y),Number(row.z)], contentStatus: approved ? 'verified' : row.content_status === 'rejected' ? 'rejected' : 'pending' as ReviewStatus, content: approved,
        verseReferences: citations.filter(c => c.surah_number !== null && c.ayah_from !== null && c.ayah_to !== null).map(c => ({ surahId: Number(c.surah_number), ayahFrom: Number(c.ayah_from), ayahTo: Number(c.ayah_to) })),
        tafsirReferences: citations.filter(c => c.kind === 'tafsir').map(c => ({ id: String(c.id), sourceId: Number(c.source_id), pageNumber: Number(c.page_number), location: String(c.location) })),
        relatedTopicIds: (db.prepare(`SELECT DISTINCT topic.id FROM published_relationships r JOIN knowledge_nodes station ON station.id IN(r.from_node_id,r.to_node_id)
          JOIN knowledge_nodes topic ON topic.id IN(r.from_node_id,r.to_node_id) WHERE station.kind='station' AND station.station_id=? AND topic.kind='topic' ORDER BY topic.id`).all(String(row.id)) as Row[]).map(topic => String(topic.id)),
      };
    });
    return { id: String(journey.id), surahId: Number(journey.surah_number), title: String(journey.title), description: String(journey.description), presentationStatus: String(journey.presentation_status) as 'prototype' | 'ready', stations };
  }, null);
}
