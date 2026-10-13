import {ImageResponse} from 'next/og';
export const alt='QuranVerse';
export const size={width:1200,height:630};
export const contentType='image/png';
export default async function Image({params}:{params:Promise<{locale:string}>}){
 const locale=(await params).locale==='ar'?'AR':'EN';
 // The Latin brand mark and locale code require no extra fonts or external requests.
 return new ImageResponse(<div style={{width:'100%',height:'100%',background:'#083b31',color:'#faf5e9',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:32,border:'24px solid #c5a65c'}}><span style={{fontSize:88}}>QuranVerse</span><span style={{fontSize:36,color:'#d9c18c'}}>{locale}</span></div>,size);
}
