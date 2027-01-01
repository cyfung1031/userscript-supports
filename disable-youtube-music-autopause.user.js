/*

MIT License

Copyright 2023 CY Fung

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// ==UserScript==
// @name                Disable YouTube Music AutoPause
// @name:en             Disable YouTube Music AutoPause
// @name:ja             Disable YouTube Music AutoPause
// @name:zh-TW          Disable YouTube Music AutoPause
// @name:zh-CN          Disable YouTube Music AutoPause
// @namespace           http://tampermonkey.net/
// @version             2027.01.01.003
// @license             MIT License
// @description         "Video paused. Continue watching?" and "Still watching? Video will pause soon" will not appear anymore.
// @description:en      "Video paused. Continue watching?" and "Still watching? Video will pause soon" will not appear anymore.
// @description:ja      「動画が一時停止されました。続きを視聴しますか？」と「視聴を続けていますか？動画がまもなく一時停止されます」は二度と起こりません。
// @description:zh-TW   「影片已暫停，要繼續觀賞嗎？」和「你還在螢幕前嗎？影片即將暫停播放」不再顯示。
// @description:zh-CN   「视频已暂停。是否继续观看？」和「仍在观看？视频即将暂停」不再显示。
// @author              CY Fung
// @match               https://music.youtube.com/*
// @exclude             /^https?://\S+\.(txt|png|jpg|jpeg|gif|xml|svg|manifest|log|ini)[^\/]*$/
// @icon                https://raw.githubusercontent.com/cyfung1031/userscript-supports/main/icons/disable-youtube-autopause.svg
// @supportURL          https://github.com/cyfung1031/userscript-supports
// @run-at              document-start
// @grant               none
// @unwrap
// @allFrames           true
// @inject-into         page
// ==/UserScript==

/* jshint esversion:8 */

(function (__Promise__) {
  'use strict';

  /** @type {globalThis.PromiseConstructor} */
  const Promise = (async () => { })().constructor; // YouTube hacks Promise in WaterFox Classic and "Promise.resolve(0)" nevers resolve.  

  const youThereDataHashMapPauseDelay = new WeakMap();
  const youThereDataHashMapPromptDelay = new WeakMap();
  const youThereDataHashMapLactThreshold = new WeakMap();
  const websiteName = 'YouTube Music';
  // Music build Axq68AtvRb0 (2027-01-01)
  // ug=function(a,b){typeof a==="function"&&(a=dg(a));return window.setTimeout(a,b)}
  const fixTimerOverflow = true;
  const fixEarlyRenderer = true;
  const maxTimerDelayMs = 0x7fffffff;
  let timerFixLogged = false;
  let timerSignatureWarned = false;
  let propertySignatureWarned = false;
  let earlyFixLogged = false;
  let storeSignatureWarned = false;
  const storeSubscriptions = new WeakMap();
  let activeStoreRef = null;
  let noDelayLogUntil = 0;

  const insp = o => o ? (o.polymerController || o.inst || o || 0) : (o || 0);
  const indr = o => insp(o).$ || o.$ || 0;

  function delayLog(...args) {
    if (Date.now() < noDelayLogUntil) return;
    noDelayLogUntil = Date.now() + 280; // avoid duplicated delay log in the same time ticker
    console.log(...args);
  }

  function validTimer(value, limit) {
    const valid = (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && value >= 0 && value < limit;
    if (!valid && !timerSignatureWarned) {
      timerSignatureWarned = true;
      console.warn('[Disable YouTube Music AutoPause] Unexpected timer signature; skipping field');
    }
    return valid;
  }

  function logTimerFix() {
    if (!timerFixLogged) {
      timerFixLogged = true;
      console.log('[Disable YouTube Music AutoPause] fixTimerOverflow fix applied');
    }
  }

  function defineProp1(youThereData, key, retType, constVal, fGet, fSet, hashMap) {
    Object.defineProperty(youThereData, key, {
      enumerable: true,
      configurable: true,
      get() {
        Promise.resolve(new Date).then(fGet).catch(console.warn);
        let ret = constVal;
        if (retType === 2) return `${ret}`;
        return ret;
      },
      set(newValue) {
        let oldValue = hashMap.get(this);
        Promise.resolve([oldValue, newValue, new Date]).then(fSet).catch(console.warn);
        hashMap.set(this, newValue);
        return true;
      }
    });
  }

  function defineProp2(youThereData, key, qKey) {
    Object.defineProperty(youThereData, key, {
      enumerable: true,
      configurable: true,
      get() {
        const r = this[qKey];
        if ((r || 0).length >= 1) r.length = 0;
        return r;
      },
      set(nv) {
        return true;
      }
    });
  }

  function warnPropertySignature() {
    if (!propertySignatureWarned) {
      propertySignatureWarned = true;
      console.warn('[Disable YouTube Music AutoPause] Unexpected timer property; skipping field');
    }
  }

  function canHookProperty(data, key) {
    const descriptor = Object.getOwnPropertyDescriptor(data, key);
    if (descriptor ? descriptor.configurable && descriptor.writable && 'value' in descriptor :
      !(key in data) && Object.isExtensible(data)) return true;
    warnPropertySignature();
    return false;
  }

  function hookField(callback) {
    try {
      callback();
    } catch (e) {
      warnPropertySignature();
    }
  }

  function hookYouThereData(youThereData) {
    if (!youThereData || typeof youThereData !== 'object') return;
    const tenPU = Math.floor(Number.MAX_SAFE_INTEGER * 0.1);
    const mPU = Math.floor(tenPU / 1000);

    hookField(() => {
      if (!('playbackPauseDelayMs' in youThereData) || youThereDataHashMapPauseDelay.has(youThereData) ||
        !canHookProperty(youThereData, 'playbackPauseDelayMs')) return;
      const retPauseDelay = youThereData.playbackPauseDelayMs;
      if (!(fixTimerOverflow ? validTimer(retPauseDelay, 4 * tenPU) :
        (typeof retPauseDelay === 'number' || typeof retPauseDelay === 'string') && retPauseDelay >= 0 && retPauseDelay < 4 * tenPU)) return;
      const retType = typeof retPauseDelay === 'string' ? 2 : +(typeof retPauseDelay === 'number');
      if (retType >= 1) {
        defineProp1(youThereData, 'playbackPauseDelayMs', retType, fixTimerOverflow ? maxTimerDelayMs : 5 * tenPU, d => {
          delayLog(`${websiteName} is trying to pause video...`, d.toLocaleTimeString());
        }, args => {
          const [oldValue, newValue, d] = args;
          console.log(`${websiteName} is trying to change value 'playbackPauseDelayMs' from ${oldValue} to ${newValue} ...`, d.toLocaleTimeString());
        }, youThereDataHashMapPauseDelay);
        youThereDataHashMapPauseDelay.set(youThereData, retPauseDelay);
        if (fixTimerOverflow) logTimerFix();
      }
    });

    hookField(() => {
      if (!youThereDataHashMapPauseDelay.has(youThereData) || !('showPausedActions' in youThereData) ||
        !canHookProperty(youThereData, 'tvTyh') || youThereData.tvTyh ||
        !canHookProperty(youThereData, 'showPausedActions')) return;
      if (typeof ((youThereData.showPausedActions || 0).length) === 'number') {
        youThereData.tvTyh = [];
        defineProp2(youThereData, 'showPausedActions', 'tvTyh');
      }
    });

    hookField(() => {
      if (!('promptDelaySec' in youThereData) || youThereDataHashMapPromptDelay.has(youThereData) ||
        !canHookProperty(youThereData, 'promptDelaySec')) return;
      const retPromptDelay = youThereData.promptDelaySec;
      if (!(fixTimerOverflow ? validTimer(retPromptDelay, 4 * mPU) :
        (typeof retPromptDelay === 'number' || typeof retPromptDelay === 'string') && retPromptDelay >= 0 && retPromptDelay < 4 * mPU)) return;
      const retType = typeof retPromptDelay === 'string' ? 2 : +(typeof retPromptDelay === 'number');
      // lact -> promptDelaySec -> showDialog -> playbackPauseDelayMs -> pause
      if (retType >= 1) {
        defineProp1(youThereData, 'promptDelaySec', retType, fixTimerOverflow ? Math.floor(maxTimerDelayMs / 1000) : 5 * mPU, d => {
          delayLog(`${websiteName} is trying to pause video...`, d.toLocaleTimeString());
        }, args => {
          const [oldValue, newValue, d] = args;
          console.log(`${websiteName} is trying to change value 'promptDelaySec' from ${oldValue} to ${newValue} ...`, d.toLocaleTimeString());
        }, youThereDataHashMapPromptDelay);
        youThereDataHashMapPromptDelay.set(youThereData, retPromptDelay);
        if (fixTimerOverflow) logTimerFix();
      }
    });

    hookField(() => {
      if (!('lactThresholdMs' in youThereData) || youThereDataHashMapLactThreshold.has(youThereData) ||
        !canHookProperty(youThereData, 'lactThresholdMs')) return;
      const retLactThreshold = youThereData.lactThresholdMs;
      if ((typeof retLactThreshold !== 'number' && typeof retLactThreshold !== 'string') ||
        !(retLactThreshold >= 0 && retLactThreshold < 4 * tenPU)) return;
      const retType = typeof retLactThreshold === 'string' ? 2 : +(typeof retLactThreshold === 'number');
      // lact -> promptDelaySec -> showDialog -> playbackPauseDelayMs -> pause
      if (retType >= 1) {
        defineProp1(youThereData, 'lactThresholdMs', retType, 5 * tenPU, d => {
          // console.log(`${websiteName} is trying to pause video...`, d.toLocaleTimeString());
        }, args => {
          const [oldValue, newValue, d] = args;
          console.log(`${websiteName} is trying to change value 'lactThresholdMs' from ${oldValue} to ${newValue} ...`, d.toLocaleTimeString());
        }, youThereDataHashMapLactThreshold);
        youThereDataHashMapLactThreshold.set(youThereData, retLactThreshold);
      }
    });
  }

  // Music build Axq68AtvRb0 (2027-01-01): jN=function(a){return a.player.playerResponse}
  function warnStoreSignature() {
    if (!storeSignatureWarned) {
      storeSignatureWarned = true;
      console.warn('[Disable YouTube Music AutoPause] Unexpected player store signature; using existing hooks');
    }
  }

  function subscribePlayerStore(store) {
    let previous;
    let enabled = true;
    const update = () => {
      if (!enabled) return;
      try {
        const state = store.getState();
        if (!state || !state.player || !('playerResponse' in state.player)) {
          warnStoreSignature();
          return;
        }
        const response = state.player.playerResponse;
        if (response === previous) return;
        previous = response;
        if (!response || !Array.isArray(response.messages)) return;
        for (const message of response.messages) {
          if (!message || !message.youThereRenderer) continue;
          const data = getYouThereData(message);
          if (!data) {
            warnStoreSignature();
            continue;
          }
          hookYouThereData(data);
          if (!earlyFixLogged) {
            earlyFixLogged = true;
            console.log('[Disable YouTube Music AutoPause] fixEarlyRenderer fix applied');
          }
        }
      } catch (e) {
        warnStoreSignature();
      }
    };
    try {
      const state = store.getState();
      if (!state || !state.player || !('playerResponse' in state.player)) {
        warnStoreSignature();
        return false;
      }
      const unsubscribe = store.subscribe(update);
      if (typeof unsubscribe !== 'function') {
        enabled = false;
        storeSubscriptions.set(store, null);
        warnStoreSignature();
        return false;
      }
      const oldStore = activeStoreRef && activeStoreRef.deref();
      storeSubscriptions.set(store, () => { enabled = false; unsubscribe(); });
      activeStoreRef = new WeakRef(store);
      if (oldStore && storeSubscriptions.has(oldStore)) {
        const stopOldStore = storeSubscriptions.get(oldStore);
        storeSubscriptions.delete(oldStore);
        try { stopOldStore(); } catch (e) { warnStoreSignature(); }
      }
      update();
      return true;
    } catch (e) {
      enabled = false;
      warnStoreSignature();
      return false;
    }
  }

  function watchPlayerStore() {
    if (!fixEarlyRenderer) return false;
    const player = document.querySelector('#player');
    const app = document.querySelector('ytmusic-app');
    const store = (player && insp(player).store) || (app && insp(app).store);
    if (!store) return false;
    if (typeof WeakRef !== 'function' || typeof store.getState !== 'function' || typeof store.subscribe !== 'function') {
      warnStoreSignature();
      return false;
    }
    if (activeStoreRef && activeStoreRef.deref() === store) return true;
    if (storeSubscriptions.has(store)) return false;
    return subscribePlayerStore(store);
  }

  let symbol877 = Symbol();

  // e.performDataUpdate -> f.playerData = a.playerResponse;
  // youthereDataChanged_(playerData.messages)
  // youthereDataChanged_ -> b.youThereRenderer && fFb(this.youThereManager_, b.youThereRenderer)
  // a.youThereData_ = b.configData.youThereData;
  // a.youThereData_.playbackPauseDelayMs

  let psChangeRid = 0;

  function onPlayerStateChange(evtValue) {
    if (evtValue == 1 || evtValue == 3) { // the event is just the state value
      // this is after getPlayerState()
      // in case youThereData is added after onPlayerStateChange
      const tid = psChangeRid = (psChangeRid & 1073741823) + 1;
      requestAnimationFrame(() => { // assume no update of messages in background; delayed to save processing energy
        if (tid !== psChangeRid) return;
        messageHook();
      });
    }
  }

  let detectionOfYouThereRenderer = false;
  let detectionOfYouThereData = false;

  function getYouThereData(message) {
    try {
      const data = message && message.youThereRenderer && message.youThereRenderer.configData &&
        message.youThereRenderer.configData.youThereData;
      return data && typeof data === 'object' ? data : null;
    } catch (e) {
      return null;
    }
  }

  function messageHook() {

    const listOfMessages = new Set();

    const playerElm = document.querySelector('#player') || 0;
    try {
      const playerData = playerElm && (insp(playerElm).__data || playerElm.__data || 0);
      const response = playerData.playerResponse_ || playerData.playerResponse;
      if (response) listOfMessages.add(response.messages);
    } catch (e) { }

    const playerApi = playerElm && (insp(playerElm).playerApi_ || playerElm.playerApi_ || insp(playerElm).playerApi || playerElm.playerApi || 0);
    if (playerApi && typeof playerApi.getPlayerResponse === 'function') {
      try {
        const response = playerApi.getPlayerResponse();
        if (response) listOfMessages.add(response.messages);
      } catch (e) { }
    }

    const moviePlayerElm = document.querySelector('#movie_player') || 0;
    const moviePlayerApi = moviePlayerElm && (insp(moviePlayerElm).getPlayerResponse ? insp(moviePlayerElm) : moviePlayerElm);
    if (moviePlayerApi && typeof moviePlayerApi.getPlayerResponse === 'function') {
      try {
        const response = moviePlayerApi.getPlayerResponse();
        if (response) listOfMessages.add(response.messages);
      } catch (e) { }
    }

    const youThereDataSet = new Set();
    for (const messages of listOfMessages) {
      if (Array.isArray(messages)) {
        for (const message of messages) {
          if (message && message.youThereRenderer) {
            if (!detectionOfYouThereRenderer) {
              detectionOfYouThereRenderer = true;
              console.log('Detected message.youThereRenderer');
            }
            const youThereData = getYouThereData(message);
            if (youThereData) youThereDataSet.add(youThereData);
          }
        }
      }
    }
    if (youThereDataSet.size > 0) {
      if (!detectionOfYouThereData) {
        detectionOfYouThereData = true;
        console.log('Detected youThereData');
      }
      for (const youThereData of youThereDataSet) {
        hookYouThereData(youThereData);
      }
      youThereDataSet.clear();
    }

  }


  let messagesRunnerRid = 0;

  function messagesRunner() {

    watchPlayerStore();
    messageHook();

    /*

    , fhb = function(a, b) {
        a.reset();
        if (1 === a.JSC$10962_playerApi.getPlayerState() || 3 === a.JSC$10962_playerApi.getPlayerState())
            if (a.youThereData = Fa("configData.youThereData", b),
                a.youThereData) {
                var c = a.JSC$10962_playerApi.getCurrentTime();
                a.showPromptJobId = mp(0, function() {
                    ghb(a, b)
                }, 1E3 * Math.max((a.youThereData.promptDelaySec || 0) - c, 0))
            }
    }

    */

    const playerElm = document.querySelector('#player') || 0;
    const playerApi = insp(playerElm).playerApi_ || playerElm.playerApi_ || insp(playerElm).playerApi || playerElm.playerApi || 0;
    if (typeof playerApi === 'object') {

      if (typeof playerApi[symbol877] === 'undefined' && typeof playerApi.getPlayerState === 'function') {
        playerApi[symbol877] = playerApi.getPlayerState;
        playerApi.getPlayerState = function () {
          let res = this[symbol877](...arguments);
          if (res == 1 || res == 3) {
            try {
              messageHook();
            } catch (e) { }
          }
          return res;
        };
      }
      if ('removeEventListener' in playerApi && 'addEventListener' in playerApi) {
        playerApi.removeEventListener("onStateChange", onPlayerStateChange, false);
        playerApi.addEventListener("onStateChange", onPlayerStateChange, false);
      }
    }

  }


  async function canplayHandlerAsync() {
    noDelayLogUntil = Date.now() + 3400; // no delay log for video changes

    const tid = messagesRunnerRid = (messagesRunnerRid & 1073741823) + 1;
    await Promise.resolve(0);
    if (tid !== messagesRunnerRid) return;
    messagesRunner();

    // run at 3.2s and 8.6s to ensure the page update is finished.
    // avoid duplicated calls if canplay is called more than one time (page is rapidly changing)
    await new Promise(r => setTimeout(r, 3200));
    if (tid !== messagesRunnerRid) return;
    messagesRunner();

    await new Promise(r => setTimeout(r, 5400));
    if (tid !== messagesRunnerRid) return;
    messagesRunner();

  }

  function canplayHandler(evt) {
    if (evt.target.nodeName != 'VIDEO') return;
    if (!evt.target.closest('#player')) return;
    canplayHandlerAsync().catch(console.warn);
  }

  document.addEventListener('canplay', canplayHandler, true);
  if (fixEarlyRenderer) {
    watchPlayerStore();
    document.addEventListener('DOMContentLoaded', watchPlayerStore, {once: true});
    if (window.customElements && !customElements.get('ytmusic-app')) {
      customElements.whenDefined('ytmusic-app').then(watchPlayerStore).catch(warnStoreSignature);
    }
  }

})(Promise);
