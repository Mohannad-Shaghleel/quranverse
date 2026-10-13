export type TafsirSegment={kind:'text'|'quotation';text:string};
export type MuyassarEntry={surah:number;ayah:number;sourcePage:number;status:'pending';version:'3.0';segments:TafsirSegment[]};
export const muyassarSource={
  archive:'Tafseer_Muyassar-Arabic-1.0_2.zip',
  archiveSha256:'443a6927dbbf9df0fb63792dc83b83511f7d308f3ec322c9230fbebfe3c69c86',
  payloadSha256:'a22f8de8c0bb8e778532ca74beea5db6950c2439ca1200aad4a014864fa3ffaa',
  csvSha256:'bbb061a5c878b4efffbcff46410f12969b35185800231f942afe69a937c8044f',
  xmlSha256:'ede83bce2ddc925c14128ba20c6c89f874009b911b790187683fc3b972469d63',
} as const;

export function isMuyassarEntry(value:unknown):value is MuyassarEntry {
  if(!value||typeof value!=='object')return false;
  const r=value as Record<string,unknown>;
  return Number.isInteger(r.surah)&&Number.isInteger(r.ayah)&&Number.isInteger(r.sourcePage)&&r.status==='pending'&&r.version==='3.0'&&Array.isArray(r.segments)&&r.segments.length>0&&r.segments.length<1000&&r.segments.every((part:unknown)=>{
    if(!part||typeof part!=='object')return false;
    const s=part as Record<string,unknown>;
    return Object.keys(s).sort().join(',')==='kind,text'&&(s.kind==='text'||s.kind==='quotation')&&typeof s.text==='string'&&s.text.length>0&&s.text.length<100000;
  });
}
