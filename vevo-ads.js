/* THEZVEVO · Anuncios discretos. Desactivados por defecto hasta aprobación y configuración del proveedor. */
(() => {
  'use strict';
  const CFG=window.VEVO_SUPPORT_CONFIG?.ads||{};
  const $=s=>document.querySelector(s);
  let adsenseLoaded=false,gptLoaded=false,rewardSlot=null,rewardRequestBusy=false;
  function supporters(){return Boolean(window.vevoSupportStore?.isAdFree?.())}
  function displayBanner(){
    const slot=$('#vevoAdBanner');if(!slot)return;
    const localHost=['localhost','127.0.0.1','0.0.0.0'].includes(location.hostname);
    if(localHost){slot.hidden=true;return;}
    if(!CFG.enabled||supporters()||CFG.provider!=='adsense'||!/^ca-pub-\d+$/.test(CFG.adsensePublisherId||'')||!/^[\w-]+$/.test(CFG.bannerSlotId||'')){slot.hidden=true;return;}
    slot.hidden=false;
    if(!adsenseLoaded){
      const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src=`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(CFG.adsensePublisherId)}`;document.head.append(s);adsenseLoaded=true;
    }
    if(!slot.querySelector('ins.adsbygoogle')){
      slot.innerHTML='<div class="vevo-ad-label">PUBLICIDAD</div><ins class="adsbygoogle" style="display:block" data-ad-client="'+CFG.adsensePublisherId+'" data-ad-slot="'+CFG.bannerSlotId+'" data-ad-format="auto" data-full-width-responsive="true"></ins>';
      try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch(err){console.info('[VEVO Ads] El espacio se completará cuando Google habilite la publicación.',err.message)}
    }
  }
  function loadGPT(){
    if(gptLoaded)return Promise.resolve();
    return new Promise((resolve,reject)=>{
      window.googletag=window.googletag||{cmd:[]};
      const s=document.createElement('script');s.async=true;s.src='https://securepubads.g.doubleclick.net/tag/js/gpt.js';s.onload=()=>{gptLoaded=true;resolve()};s.onerror=reject;document.head.append(s);
    });
  }
  async function showRewarded(){
    if(rewardRequestBusy){window.showToast?.('Ya hay una solicitud de anuncio en curso.');return false;}
    if(supporters()){window.showToast?.('Tu membresía ya elimina los anuncios. ¡Gracias por apoyar!');return false;}
    if(!CFG.enabled||!CFG.rewardedEnabled||!CFG.googleAdManagerUnitPath){window.showToast?.('Los anuncios bonificados todavía no están configurados.');return false;}
    rewardRequestBusy=true;
    try{
      await loadGPT();
      return await new Promise(resolve=>{
        let completed=false;
        window.googletag.cmd.push(()=>{
          const g=window.googletag;
          if(!g.enums?.OutOfPageFormat?.REWARDED){window.showToast?.('El proveedor todavía no ofrece anuncios bonificados para esta visita.');resolve(false);return;}
          const slot=g.defineOutOfPageSlot(CFG.googleAdManagerUnitPath,g.enums.OutOfPageFormat.REWARDED);
          if(!slot){resolve(false);return;}
          rewardSlot=slot;slot.addService(g.pubads());
          g.pubads().addEventListener('rewardedSlotReady',event=>{if(event.slot===slot){window.showToast?.('Anuncio opcional: miralo completo para conseguir fragmentos VEVO.');event.makeRewardedVisible();}});
          g.pubads().addEventListener('rewardedSlotGranted',event=>{if(event.slot===slot&&!completed){completed=true;window.vevoSupportStore?.grantAdReward();window.showToast?.('¡Anuncio completado! Recibiste fragmentos VEVO.');}});
          g.pubads().addEventListener('rewardedSlotClosed',event=>{if(event.slot===slot){g.destroySlots([slot]);rewardSlot=null;resolve(completed);}});
          g.enableServices();g.display(slot);
        });
      });
    }catch(err){console.error('[VEVO Rewarded Ads]',err);window.showToast?.('No se pudo cargar el anuncio. No se entregó ninguna recompensa.');return false;}
    finally{rewardRequestBusy=false;}
  }
  function refresh(){displayBanner();const rewardedReady=Boolean(CFG.enabled&&CFG.rewardedEnabled&&CFG.googleAdManagerUnitPath);const btn=$('#vevoRewardedAdBtn');if(btn)btn.hidden=!rewardedReady||supporters();const frag=$('#vevoAdRewardsPanel');if(frag)frag.hidden=!rewardedReady||supporters();}
  function init(){refresh();$('#vevoRewardedAdBtn')?.addEventListener('click',showRewarded);window.addEventListener('vevo:support-membership-changed',refresh);}
  window.vevoAds={refresh,showRewarded};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
