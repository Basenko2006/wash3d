(function () {
  'use strict';
  const SAVE_KEY = 'wash3d_v5';
  let ready = false, levelsSinceAdv = 0;

  function isEn() { return document.documentElement.lang === 'en'; }
  function getSave() { return window._gameSave || JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); }
  function saveAll() { if (window._persist) window._persist(); }

  function setMute(mute) {
    const aud = window._A || window.A;
    if (!aud || !aud.master || !aud.ctx) return;
    if (mute) { aud.waterOff(); aud.master.gain.setTargetAtTime(0, aud.ctx.currentTime, 0.01); }
    else if (getSave().sound !== false) { aud.master.gain.setTargetAtTime(1, aud.ctx.currentTime, 0.02); }
  }

  // 1. Межуровневая реклама (Interstitial) каждые 3 уровня
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-act="win-next"], [data-act="win-again"]');
    if (!btn) return;
    levelsSinceAdv++;
    if (levelsSinceAdv >= 3 && ready && window.vkBridge) {
      levelsSinceAdv = 0;
      setMute(true);
      vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' })
        .catch(() => {})
        .finally(() => setMute(false));
    }
  }, true);

  // 2. Реклама за награду (Rewarded)
  function showReward(onReward) {
    if (!ready || !window.vkBridge) {
      const aud = window._A || window.A;
      if (aud) aud.error();
      if (window.toast) toast(isEn() ? 'Ad unavailable' : 'Реклама недоступна', 'timer');
      return;
    }
    setMute(true);
    vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' })
      .then(data => {
        setMute(false);
        if (data && data.result) onReward();
      })
      .catch(() => setMute(false));
  }

  // 3. Оранжевые кнопки наград
  const origRenderWin = window.renderWin;
  window.renderWin = function () {
    origRenderWin();
    const btns = document.querySelector('#modal-card .win-btns');
    if (!btns || document.getElementById('ad-x2-btn')) return;
    const valEl = document.querySelector('#modal-card .win-row .val');
    const bucks = valEl ? parseInt(valEl.textContent.replace(/\D/g, ''), 10) || 0 : 0;
    if (!bucks) return;
    const b = document.createElement('button');
    b.id = 'ad-x2-btn';
    b.className = 'btn btn-orange';
    b.style.cssText = 'width:100%;margin-top:8px';
    b.innerHTML = ic('bucks', 24) + '<span>' + (isEn() ? '×2 FOR AD (+' : '×2 ЗА РЕКЛАМУ (+') + bucks + ')</span>';
    b.onclick = () => showReward(() => {
      const s = getSave(); s.bucks = (s.bucks || 0) + bucks; saveAll();
      if (window._refreshAll) window._refreshAll();
      b.remove();
      if (valEl) valEl.textContent = '+' + (bucks * 2);
      const aud = window._A || window.A;
      if (aud) aud.coins();
      toast(isEn() ? '×2 Claimed!' : '×2 Получено!', 'bucks');
    });
    btns.parentNode.insertBefore(b, btns);
  };

  const origRenderShop = window.renderShop;
  window.renderShop = function () {
    origRenderShop();
    const foamBtn = document.querySelector('#shop-content [data-id="foam"]');
    if (!foamBtn) return;
    const b = document.createElement('button');
    b.className = 'btn btn-orange';
    b.innerHTML = ic('bottleFoam', 18) + '<span>' + (isEn() ? '+1 FOR AD' : '+1 ЗА РЕКЛАМУ') + '</span>';
    b.onclick = () => showReward(() => {
      const s = getSave(); s.bottles = s.bottles || {}; s.bottles.foam = (s.bottles.foam || 0) + 1; saveAll();
      window.renderShop();
      const aud = window._A || window.A;
      if (aud) aud.coins();
      toast(isEn() ? 'Purchased!' : 'Куплено!', 'bottleFoam');
    });
    foamBtn.parentNode.appendChild(b);
  };

  const origRenderPrep = window.renderPrep;
  window.renderPrep = function () {
    origRenderPrep();
    const startBtn = document.getElementById('prep-start');
    if (!startBtn) return;
    const b = document.createElement('button');
    b.className = 'btn btn-orange';
    b.style.cssText = 'width:100%;margin-top:8px;padding:9px 14px;font-size:15px';
    b.innerHTML = ic('bottleFoam', 20) + '<span>' + (isEn() ? '+1 SUPER FOAM FOR AD' : '+1 СУПЕР-ПЕНА ЗА РЕКЛАМУ') + '</span>';
    b.onclick = () => showReward(() => {
      const s = getSave(); s.bottles = s.bottles || {}; s.bottles.foam = (s.bottles.foam || 0) + 1; saveAll();
      window.renderPrep();
      const aud = window._A || window.A;
      if (aud) aud.coins();
      toast(isEn() ? 'Purchased!' : 'Куплено!', 'bottleFoam');
    });
    startBtn.parentNode.insertBefore(b, startBtn);
  };

  // 4. Автозагрузка и инициализация VK Bridge
  const s = document.createElement('script');
  s.src = 'https://unpkg' + '.com/@vkontakte/vk-bridge/dist/browser.min.js';

  s.onload = () => {
    if (window.vkBridge) {
      vkBridge.send('VKWebAppInit').then(() => { ready = true; }).catch(() => {});
    }
  };
  document.head.appendChild(s);
})();
