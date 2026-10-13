import type {ReleasedSnapshot} from '../src/lib/released-snapshot.ts';
/** The production-only CI tree has no staging data, private preview or import access. */
export function getFoundationPreview(_surah?:number):ReleasedSnapshot{throw Error('PRIVATE_PREVIEW_NOT_PACKAGED');}
