/*

MIT License

Copyright 2022 CY Fung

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
// @name                Disable YouTube AutoPause
// @name:en             Disable YouTube AutoPause
// @name:ja             Disable YouTube AutoPause
// @name:zh-TW          Disable YouTube AutoPause
// @name:zh-CN          Disable YouTube AutoPause
// @namespace           http://tampermonkey.net/
// @version             2027.01.01.002
// @license             MIT License
// @description         "Video paused. Continue watching?" and "Still watching? Video will pause soon" will not appear anymore.
// @description:en      "Video paused. Continue watching?" and "Still watching? Video will pause soon" will not appear anymore.
// @description:ja      「動画が一時停止されました。続きを視聴しますか？」と「視聴を続けていますか？動画がまもなく一時停止されます」は二度と起こりません。
// @description:zh-TW   「影片已暫停，要繼續觀賞嗎？」和「你還在螢幕前嗎？影片即將暫停播放」不再顯示。
// @description:zh-CN   「视频已暂停。是否继续观看？」和「仍在观看？视频即将暂停」不再显示。
// @author              CY Fung
// @match               https://www.youtube.com/*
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
  const websiteName = 'YouTube';
  // Desktop build 7y4BxdKEazE (2027-01-01): N.youThereData_=g.configData.youThereData
  // Scheduler fallback: return window.setTimeout(N,g)
  const fixTimerOverflow = true;
  const fixEarlyRenderer = true;
  const maxTimerDelayMs = 0x7fffffff;
  let timerFixLogged = false;
  let timerSignatureWarned = false;
  let propertySignatureWarned = false;
  let earlyFixLogged = false;
  let earlySignatureWarned = false;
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
      console.warn('[Disable YouTube AutoPause] Unexpected timer signature; skipping field');
    }
    return valid;
  }

  function logTimerFix() {
    if (!timerFixLogged) {
      timerFixLogged = true;
      console.log('[Disable YouTube AutoPause] fixTimerOverflow fix applied');
    }
  }

  function defineProp1(youThereData, key, retType, constVal, fGet, fSet, hashMap) {
    Object.defineProperty(youThereData, key, {
      enumerable: true,
      configurable: true,
      get() {
        Promise.resolve(new Date).then(fGet).catch(console.warn);
        const ret = constVal;
        return retType === 2 ? `${ret}` : ret;
      },
      set(newValue) {
        const oldValue = hashMap.get(this);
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
      console.warn('[Disable YouTube AutoPause] Unexpected timer property; skipping field');
    }
  }

  function canHookProperty(data, key) {
    const descriptor = Object.getOwnPropertyDescriptor(data, key);
    if (descriptor ? !descriptor.configurable || !('value' in descriptor) || !descriptor.writable :
      key in data || !Object.isExtensible(data)) {
      warnPropertySignature();
      return false;
    }
    return true;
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
    let applied = false;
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
        applied = true;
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
        applied = true;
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
        applied = true;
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
        applied = true;
      }
    });
    return applied;
  }

  function warnEarlySignature() {
    if (!earlySignatureWarned) {
      earlySignatureWarned = true;
      console.warn('[Disable YouTube AutoPause] Unexpected youThere renderer signature; using existing hooks');
    }
  }

  function hookEarlyMessages(messages) {
    try {
      if (!Array.isArray(messages)) return;
      for (const message of messages) {
        const renderer = message && message.youThereRenderer;
        const data = renderer && renderer.configData && renderer.configData.youThereData;
        if (!renderer) continue;
        if (!data || typeof data !== 'object') { warnEarlySignature(); continue; }
        if (hookYouThereData(data) && !earlyFixLogged) {
          earlyFixLogged = true;
          console.log('[Disable YouTube AutoPause] fixEarlyRenderer fix applied');
        }
      }
    } catch (e) {
      warnEarlySignature();
    }
  }

  function onPageDataFetched(evt) {
    try {
      const pageData = evt.detail && evt.detail.pageData;
      const response = pageData && pageData.playerResponse;
      if (response) hookEarlyMessages(response.messages);
    } catch (e) {
      warnEarlySignature();
    }
  }

  let detectionOfYouThereRenderer = false;
  let detectionOfYouThereData = false;

  function messageHook() {

    const listOfMessages = new Set();

    const pageMgrElm = document.querySelector('#page-manager') || 0;
    try {
      const playerData = pageMgrElm && (insp(pageMgrElm).data || pageMgrElm.data || insp(pageMgrElm).__data || pageMgrElm.__data || 0);
      const response = playerData.playerResponse;
      if (response) listOfMessages.add(response.messages);
    } catch (e) { }

    const playerElm = document.querySelector('#ytd-player') || 0;
    const playerApi = playerElm && (insp(playerElm).player_ || playerElm.player_ || insp(playerElm).player || playerElm.player || 0);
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
            let youThereData = null;
            try {
              youThereData = message.youThereRenderer.configData.youThereData;
            } catch (e) { }
            if (!youThereData || typeof youThereData !== 'object') continue;
            youThereDataSet.add(youThereData);
            youThereData = null;
            break;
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

  // e.performDataUpdate -> f.playerData = a.playerResponse;
  // youthereDataChanged_(playerData.messages)
  // youthereDataChanged_ -> b.youThereRenderer && fFb(this.youThereManager_, b.youThereRenderer)
  // a.youThereData_ = b.configData.youThereData;
  // a.youThereData_.playbackPauseDelayMs
  function onPageFinished() {
    if (arguments.length === 1) noDelayLogUntil = Date.now() + 3400; // no delay log for video changes
    Promise.resolve(0).then(() => {

      messageHook();

      const ytdFlexyElm = document.querySelector('ytd-watch-flexy') || 0;
      const ytdFlexyCnt = insp(ytdFlexyElm);

      if (ytdFlexyCnt) {
        const youThereManager_ = ytdFlexyCnt.youThereManager_ || ytdFlexyElm.youThereManager_ || 0;
        const youThereData_ = (youThereManager_ || 0).youThereData_ || 0;
        if (youThereData_) hookYouThereData(youThereData_);
        const f = ytdFlexyCnt.youthereDataChanged_;
        if (typeof f === 'function' && !f.lq2S7) {
          console.log('detected ytdFlexyCnt.youthereDataChanged_');
          ytdFlexyCnt.youthereDataChanged_ = (function (f) {
            return function () {
              console.log('youthereDataChanged_()');
              if (fixEarlyRenderer) hookEarlyMessages(arguments[0]);
              const ret = f.apply(this, arguments);
              onPageFinished();
              return ret;
            }
          })(f);
          ytdFlexyCnt.youthereDataChanged_.lq2S7 = 1;
        }
      }

    }).catch(console.warn)
  }
  document.addEventListener('yt-page-data-updated', onPageFinished, false);
  document.addEventListener('yt-navigate-finish', onPageFinished, false);
  document.addEventListener('spfdone', onPageFinished, false);
  if (fixEarlyRenderer) window.addEventListener('yt-page-data-fetched', onPageDataFetched, true);

})(Promise);
