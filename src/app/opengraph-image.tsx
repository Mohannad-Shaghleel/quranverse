import {ImageResponse} from 'next/og';
export const alt='QuranVerse — reading and exploration';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function Image(){return new ImageResponse(<div style={{width:'100%',height:'100%',background:'#083b31',color:'#faf5e9',display:'flex',alignItems:'center',justifyContent:'center',gap:48,border:'24px solid #c5a65c'}}><svg width="160" height="160" viewBox="0 0 64 64"><path d="M14 34V26C14 17 23 11 32 6C41 11 50 17 50 26V34" fill="none" stroke="#faf5e9" strokeWidth="4" strokeLinecap="round"/><path d="M8 38C16 35 24 38 30 42V57C24 52 16 50 8 52Z M34 42C40 38 48 35 56 38V52C48 50 40 52 34 57Z" fill="#faf5e9"/></svg><div style={{display:'flex',flexDirection:'column',gap:12}}><span style={{fontSize:88}}>QuranVerse</span><span style={{fontSize:28,color:'#d9c18c'}}>A calm space for reading and exploration</span></div></div>,size);}
