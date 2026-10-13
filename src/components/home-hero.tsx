'use client';
import {useI18n} from '@/components/i18n';
import dynamic from 'next/dynamic';
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
const PortalScene=dynamic(()=>import('./home-portal-scene'),{ssr:false});
class SceneBoundary extends Component<{children:ReactNode;onError:()=>void},{failed:boolean}>{
  state={failed:false};static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onError();}render(){return this.state.failed?null:this.props.children;}
}
/** Text and navigation never depend on the WebGL lifecycle. */
export function HomeHero({children}:{children:ReactNode}){
 const {t,tr,n,locale,dir,href}=useI18n();

  const container=useRef<HTMLElement>(null),pointer=useRef({x:0,y:0});
  const [ready,setReady]=useState(false),[mounted,setMounted]=useState(false),[visible,setVisible]=useState(true),[hidden,setHidden]=useState(false);
  const [reduced,setReduced]=useState(true),[mobile,setMobile]=useState(false),[low,setLow]=useState(false),[failed,setFailed]=useState(false),[open,setOpen]=useState(false);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width:760px)');
    const update=()=>{setReduced(motion.matches);setMobile(small.matches);setLow(small.matches||navigator.hardwareConcurrency<=4);pointer.current={x:0,y:0};};update();
    const probe=document.createElement('canvas'),gl=probe.getContext('webgl2');
    if(gl)gl.getExtension('WEBGL_lose_context')?.loseContext();else setFailed(true);
    setMounted(true);
    const visibility=()=>setHidden(document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{threshold:.02});
    if(container.current)observer?.observe(container.current);
    motion.addEventListener('change',update);small.addEventListener('change',update);
    return()=>{observer?.disconnect();motion.removeEventListener('change',update);small.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);};
  },[]);
  const fallback=failed;
  return <section ref={container} className="home-hero home-hero-live" aria-labelledby="home-title" data-portal-mode={fallback?'2d':'3d'} data-portal-open={open} data-portal-active={visible&&!hidden} data-portal-ready={ready&&!fallback}
    onPointerMove={event=>{if(event.pointerType!=='mouse'||reduced)return;const box=event.currentTarget.getBoundingClientRect();pointer.current={x:(event.clientX-box.left)/box.width*2-1,y:(event.clientY-box.top)/box.height*2-1};const cta=(event.target as HTMLElement).closest<HTMLElement>('.home-primary');if(cta){const rect=cta.getBoundingClientRect();cta.style.setProperty('--cta-x',`${event.clientX-rect.left}px`);cta.style.setProperty('--cta-y',`${event.clientY-rect.top}px`);}}}
    onPointerLeave={()=>{pointer.current={x:0,y:0};}}
    onFocus={event=>{if((event.target as HTMLElement).closest('.home-primary'))setOpen(true);}}>
    <div className="home-portal-stage" aria-label={t("بوابة معمارية فنية ثلاثية الأبعاد")}>
      <div className="home-portal-fallback" aria-hidden="true"><i/><i/><i/><span/></div>
      {!fallback&&mounted&&<SceneBoundary onError={()=>{setFailed(true);setReady(false);}}><PortalScene pointer={pointer} active={visible&&!hidden} reduced={reduced} paused={false} low={low} mobile={mobile} open={open} onActivate={()=>setOpen(value=>!value)} onReady={()=>setReady(true)} onFailure={()=>{setFailed(true);setReady(false);}}/></SceneBoundary>}
      {!fallback&&!ready&&<span className="home-portal-loading" role="status">{t("تتهيأ بوابتك للاستكشاف…")}</span>}
    </div>
    {children}
    {ready&&!fallback&&<button type="button" className="home-portal-key" aria-label={t("تبديل حالة البوابة")} aria-pressed={open} title={t("تبديل حالة البوابة — Enter أو Space")} data-ui-sound="handled" onClick={()=>setOpen(value=>!value)}><span aria-hidden="true">↗</span></button>}
    {fallback&&<span className="home-portal-status" role="status">{t("المشهد غير متاح · القراءة والاستكشاف متاحان")}</span>}
  </section>;
}
