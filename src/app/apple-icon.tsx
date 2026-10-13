import {ImageResponse} from 'next/og';
export const size={width:180,height:180};export const contentType='image/png';
/** Exact approved Book & Arch mark, also used by the unchanged icon.svg. */
export default function AppleIcon(){return new ImageResponse(<div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',background:'#faf5e9'}}><svg width="128" height="128" viewBox="0 0 64 64"><path d="M14 34V26C14 17 23 11 32 6C41 11 50 17 50 26V34" fill="none" stroke="#083b31" strokeWidth="4" strokeLinecap="round"/><path d="M8 38C16 35 24 38 30 42V57C24 52 16 50 8 52Z M34 42C40 38 48 35 56 38V52C48 50 40 52 34 57Z" fill="#083b31"/></svg></div>,size);}
