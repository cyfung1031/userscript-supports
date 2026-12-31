// ==UserScript==
// @name        YouTube JS Engine Tamer
// @name:ja     YouTube JS Engine Tamer
// @name:zh-TW  YouTube JS Engine Tamer
// @name:zh-CN  YouTube JS Engine Tamer
// @namespace   UserScripts
// @version     0.43.22
// @match       https://www.youtube.com/*
// @match       https://www.youtube-nocookie.com/embed/*
// @match       https://studio.youtube.com/live_chat*
// @license     MIT
// @author      CY Fung
// @icon        https://raw.githubusercontent.com/cyfung1031/userscript-supports/main/icons/yt-engine.png
// @grant       none
// @require     https://cdn.jsdelivr.net/gh/cyfung1031/userscript-supports@c2b707e4977f77792042d4a5015fb188aae4772e/library/nextBrowserTick.min.js
// @run-at      document-start
// @unwrap
// @inject-into page
// @allFrames   true
// @exclude     /^https?://\S+\.(txt|png|jpg|jpeg|gif|xml|svg|manifest|log|ini)[^\/]*$/
//
// @description         To enhance YouTube performance by modifying YouTube JS Engine
// @description:ja      YouTubeのJSエンジンを変更してパフォーマンスを向上させる
// @description:zh-TW   修改 YouTube 的 JS 引擎以提升效能
// @description:zh-CN   修改 YouTube 的 JS 引擎以提升性能
//
// ==/UserScript==

(() => {

  /** @type {WeakMapConstructor} */
  const WeakMap = window.WeakMapOriginal || window.WeakMap;
  const EventTarget_F = EventTarget;
  const Object_ = Object;

  const HOOK_ACTIVE_MODULES = true; // added in 0.37.0
  const HOOK_ACTIVE_MODULES_fetchUpdatedMetadata = true; // added in 0.37.0 (make likeCount update)
  
  const NATIVE_CANVAS_ANIMATION = false; // for #cinematics
  const FIX_schedulerInstanceInstance = 2 | 4;
  const FIX_yt_player = true; // DONT CHANGE
  const FIX_Animation_n_timeline = true;
  const FIX_Animation_n_timeline_cinematic = true;
  const FIX_ytScheduler = true;
  const NO_PRELOAD_GENERATE_204 = false;
  const ENABLE_COMPUTEDSTYLE_CACHE = true;
  const NO_SCHEDULING_DUE_TO_COMPUTEDSTYLE = true;
  const CHANGE_appendChild = false; // discussions#236759; set false in 2026.10.04
  const FIX_bind_self_this = false; // EXPERIMENTAL !!!!! this affect page switch after live ends

  const FIX_error_many_stack = true; // should be a bug caused by uBlock Origin

  const IGNORE_bindAnimationForCustomEffect = true; // prevent `v.bindAnimationForCustomEffect(this);` being executed

  const FIX_ytdExpander_childrenChanged = false; // yt code changed - disabled since 2026.10.08
  const FIX_paper_ripple_animate = true;
  const FIX_avoid_incorrect_video_meta = true; // [legacy feature for rolling number fixing] 2025.05.10 - obsoleted -> y.fetchUpdatedMetadata(t, e.continuation)
  const FIX_avoid_incorrect_video_meta_emitterBehavior = true; // [legacy feature for rolling number fixing] 2025.05.10 - obsoleted -> y.fetchUpdatedMetadata(t, e.continuation)

  const FIX_doIdomRender = true;

  const FIX_Shady = true;

  // [[ 2024.04.24 ]]
  const MODIFY_ShadyDOM_OBJ = true; // DON'T CHANGE. MUST BE TRUE
  // << if MODIFY_ShadyDOM_OBJ >>
  const WEAKREF_ShadyDOM = true;
  const OMIT_ShadyDOM_EXPERIMENTAL = 1 | 0; // 1 => enable; 2 => composedPath
  const OMIT_ShadyDOM_settings = 0 | 0 | 0; // 1: inUse; 2: handlesDynamicScoping; 4: force // {{ PRELIM TESTING PURPOSE }}
  // << end >>

  const WEAK_REF_BINDING_CONTROL = 1 | 2; // 2 - conflict control with ShadyDOM weakref

  const FIX_ytAction_ = true; // ytd-app
  const FIX_onVideoDataChange = false;
  // const FIX_onClick = true;
  const FIX_onStateChange = false; // set false in 2026.10.04
  const FIX_onLoopRangeChange = false; // set false in 2026.10.04
  // const FIX_maybeUpdateFlexibleMenu = true; // ytd-menu-renderer
  const FIX_VideoEVENTS_v2 = false; // true might cause bug in switching page // set false in 2026.10.04

  const FIX_stampDomArray_ = true; // v0.30.0
  const FIX_stampDomArray = FIX_stampDomArray_ && typeof WeakRef === "function" && typeof FinalizationRegistry === "function";
  // const stampDomArray_MemoryFix_Flag001 = false;
  const XFlag = true; // root issue tbc
  
  const MemoryFix_Flag002 = 1 | 2 | 4 | 8 | 0 | 32 | 64 | 0 | 256; 
  // 32 required for new stampDomArray
  // 128 to be tested

  const FIX_perfNow = true; // history state issue; see https://bugzilla.mozilla.org/show_bug.cgi?id=1756970
  const ENABLE_ASYNC_DISPATCHEVENT = false; // problematic

  const FIX_Polymer_dom = true;
  const FIX_Polymer_AF = true;

  const SCRIPTLET_REMOVE_PRUNE_propNeedles = true; // brave scriptlet related
  const DEBUG_removePrune = false; // true for DEBUG

  const FIX_XHR_REQUESTING = true;

  const LOG_FETCHMETA_UPDATE = false; // for DEBUG

  const IGNORE_bufferhealth_CHECK = false; // experimental; true will make "Stats for nerds" no info.

  const DENY_requestStorageAccess = true; // remove document.requestStorageAccess
  const DISABLE_IFRAME_requestStorageAccess = true; // no effect if DENY_requestStorageAccess is true

  const REMOVE_BLANK_DUMMY_IFRAME = true;

  const DISABLE_COOLDOWN_SCROLLING = 3; // YT cause scroll hang in MacOS - 1 for enable, 2 for css hack

  const FIX_removeChild = true;
  const FIX_fix_requestIdleCallback_timing = true;

  const HOOK_CSSPD_LEFT = true; // global css hack for style.left
  const FORCE_NO_REUSEABLE_ELEMENT_POOL = true;

  const FIX_TRANSCRIPT_SEGMENTS = true; // Based on Tabview Youtube's implementation
  const FIX_MODERN_TRANSCRIPT_SEGMENTS = false; // placeholder only; requires FIX_XHR_REQUESTING
  const DISABLE_MODERN_TRANSCRIPT = true; // modern transcript is incomplete feature as of 2026.05.03

  const FIX_POPUP_UNIQUE_ID = true; // currently only for channel about popup;

  // ------------------------------------------------------------------

  const MEMORY_RELEASE_NF00 = false; // need investigation of the implementation (no time) -> disable
  const MEMORY_RELEASE_NF00_SHOW_MESSAGE = false;
  const MEMORY_RELEASE_MAP_SET_REMOVE_NODE = true;
  const FULLY_REMOVE_ALL_EVENT_LISTENERS = false; // require MEMORY_RELEASE_NF00
  const WEAK_CE_ROOT = true; // shadowRoot of the return value of attachShadow on the node

  const FIX_TEMPLATE_BINDING = true;
  const FIX_TEMPLATE_BINDING_SHOW_MESSAGE = false;

  const FIX_SHADY_METHODS = true;
  const FIX_FRAGEMENT_HOST = true;

  const USE_fastDomIf = 2; // fastDomIf is seem to be experimental  0 = no change, 1 = enable, 2 = disable
  const ENHANCE_DOMIF_createAndInsertInstance = true; // root does not need to store in the instance
  const ENHANCE_DOMIF_TEARDOWN = true; // require MEMORY_RELEASE_NF00

  const FIX_DOM_IF_DETACH = true;
  const FIX_DOM_IF_REPEAT = true; // semi-experimental (added in 0.17.0)
  const FIX_DOM_IF_TEMPLATE = true;
  // const FIX_DOM_REPEAT_TEMPLATE = true; // to be implemented

  const DEBUG_DBR847 = false;
  const FIX_DOM_IFREPEAT_RenderDebouncerChange_SET_TO_PROPNAME = true; // default true. false might be required for future change

  // --------
  // tp-yt-app-header, tp-yt-app-header-layout, yt-page-header-renderer, yt-page-header-view-model, ...
  // example: https://www.youtube.com/channel/UC5WKyq8V6qy1WqKi0jO97QA
  const FIX_RESIZED_HEADER_HEIGHT = true; // ensure performUpdate is called after _interestedResizables get resized * required for delayed rendering
  const ENHANCE_RESIZABLE_HEADER_LAYOUTING_WITH_NEXTTICK = true; // instead of RAF, just use nextTick
  const ENABLE_SUB_COMPONENT_RELAYOUT = true; // relayout the child components as well
  // const ENABLE_FAST_SCROLLHANDLER = true; // smoother CSS effect
  // --------

  const FIX_ICON_RENDER = true;
  const FIX_GUIDE_ICON = true;
  const FIX_ACTIONS_TOOLTIPS = true;

  const FIX_VIDEO_PLAYER_MOUSEHOVER_EVENTS = true; // avoid unnecessary reflows due to cursor moves on the web player.

  const DISABLE_isLowLatencyLiveStream = false; // TBC

  const FIX_FlexibleItemSizing = true;
  
  const FIX_ROLLING_NUMBER_UPDATE = true;

  const FIX_CHAT_FRAME_LEAKAGE = true; // the previous live chat pages were kept by window.top["havuokmhhs-*"]
  const FIX_OBSERVED_COMPONENTS_LEAKAGE = true; // the previous engagement panels were kept by ytd-watch-flexy
  const FIX_LAST_HOST_ELEMENT_LEAKAGE = true; // the last created element of every component (with its whole DOM tree) was kept by the prototype of the component
  const FIX_STAMPER_CACHE_LEAKAGE = true; // the removed lists were kept by the global cache of the stamper
  const FIX_DOM_REPEAT_TEMPLATE_LEAKAGE = true; // the first dom-repeat of every template (with its whole DOM tree) was kept by the cached class of the template
  const FIX_PLAYER_ANNOTATION_LEAKAGE = true; // the player kept the annotations (channel watermark and cards, with the video data) of every video watched
  const FIX_PLAYER_WATERMARK_MISSING = true; // the channel watermark was sometimes not shown after changing the video
  const FIX_LAZY_LIST_SCROLL_LEAKAGE = true; // the removed lists (with the whole DOM tree) were kept until the next scroll of the page
  const FIX_UNLOAD_CALLBACK_LEAKAGE = true; // every ad component (with its whole DOM tree) was kept by the callbacks for page unload
  const FIX_VISIBILITY_HANDLERS_LEAKAGE = true; // the removed elements were kept by the visibility observer if they had never been visible
  const FIX_FLATTENED_NODES_LEAKAGE = true; // the replaced elements (e.g. the video cards of previous channel tab) were kept by the outer control flow component
  const HISTORY_CACHE_MAX_PAGES = 10; // YouTube keeps the full responses of the last 100 pages for the back button. The older pages are requested again. (0 = no change)
  const FIX_HISTORY_WRONG_PAGE = true; // Back/Forward pressed quickly: the previous page was shown under the URL of another page (e.g. search results in /watch, no video)
  const FIX_SEARCH_PAGE_TITLE = true; // the tab kept the title of the video after going back to the search results
  const FIX_OBSOLETE_LIVE_METADATA = true; // the title (and view count, date, description) of the previous live stream was shown in the next video
  const FIX_HIDDEN_TAB_WEB_LOCK = true; // every YouTube tab waits for the lock of the offline downloads forever. The browser cannot freeze a background tab which holds or waits for a lock.
  const FIX_IDLE_DATABASE_CONNECTIONS = true; // YouTube never closes its databases (~12 connections per tab). Close the idle ones in the background tab. YouTube opens them again when needed.
  const SHARE_COMPONENT_ACCESSORS = true; // YouTube defines the same getters & setters (up to ~140) for every single element. Use one set for each component.

  // ----------------------------- POPUP UNIQUE ID ISSUE -----------------------------
  // example. https://www.youtube.com/channel/UCgPev1KKSCMbnNRsvN83Hag/about
  // first tp-yt-paper-dialog: show once the page is loaded.
  // second tp-yt-paper-dialog: click "...more"
  // third tp-yt-paper-dialog: click "... and 3 more links"
  // check with document.querySelectorAll('ytd-popup-container tp-yt-paper-dialog').length
  // currently, uniqueId is preassigned by the network resolveCommand.
  // so don't modify the source side, just modify the display side (popup display) via handleOpenPopupAction
  // other related functions e.g. handleClosePopupCommand_, getAndMaybeCreatePopup_, handleClosePopupAction_, getAndMaybeCreatePopup_

  // handleOpenPopupAction -> createCacheKey
  // handleClosePopupAction_ -> createCacheKey
  // handleGetPopupOpenedAction_ -> createCacheKey
  // getAndMaybeCreatePopup_ -> createCacheKey
  // closePopup -> createCacheKey

  // yt-close-popup-command -> handleClosePopupCommand_

  // ensurePopup_ -> getAndMaybeCreatePopup_

  // yt-close-popup-action -> handleClosePopupAction_
  // closePopup -> handleClosePopupAction_
  // handleOpenPopupAction -> handleClosePopupAction_
  // handleClosePopupCommand_ -> handleClosePopupAction_
  // closeSheet -> handleClosePopupAction_("yt-sheet-view-model")

  // yt-open-popup-action -> handleOpenPopupAction


  // yt-close-popup-action -> handleClosePopupAction_ -> createCacheKey
  // yt-close-popup-command -> handleClosePopupCommand_ -> handleClosePopupAction_ -> createCacheKey

  // Experimental flag "ytpopup_disable_default_html_caching" is disabled by default.
  // Not sure enabling it can make GC or not (Yt Components are usually not GC-able)
  // ----------------------------- POPUP UNIQUE ID ISSUE -----------------------------


  const PROP_OverReInclusion_AVOID = true;
  const PROP_OverReInclusion_DEBUGLOG = false;
  const PROP_OverReInclusion_LIST = new Set([
    'hostElement72',
    'parentComponent72',
    'localVisibilityObserver_72',
    'cachedProviderNode_72',
    '__template72',
    '__templatizeOwner72',
    '__templateInfo72',
    '__dataHost72',
    '__CE_shadowRoot72',
    'elements_72',

    'ky36',
    'kz62',
    'm822',



    // To be reviewed.

    // chat messages
    'disabled', 'allowedProps',
    'filledButtonOverrides', 'openPopupConfig', 'supportsInlineActionButtons', 'allowedProps',

    'dimension', 'loadTime', 'pendingPaint',

    'countdownDurationMs', 'countdownMs', 'lastCountdownTimeMs', 'rafId', 'playerProgressSec', 'detlaSincePausedSecs', 'behaviorActionMap', 'selected', 'maxLikeCount', 'maxReplyCount', 'isMouseOver',

    'respectLangDir', 'noEndpoints',


    'objectURL',
    'buttonOverrides', 'queuedMessages',
    'STEP', 'BLOCK_ON', 'MIN_PROGESS', 'MAX_PROGESS',
    'DISMISSED_CONTENT_KEYSPACE', 'followUpDialogPromise', 'followUpDialogPromiseResolve', 'followUpDialogPromiseReject',
    'hoverJobId', 'JSC$14573_touched',


    // tbc
    'toggleable', 'isConnected',
    'scrollDistance', 'dragging', 'dragMouseStart', 'dragOffsetStart', 'containerWidthDiff',
    'disableDeselectEvent',
    'emojiSize',

    'buttonOverride',
    'shouldUseStickyPreferences', 'longPressTimeoutId',

    // others
    'observeVisibleOption', 'observeHiddenOption', 'observePrescanOption', 'visibilityMonitorKeys',
    // 'filledButtonOverrides', 'openPopupConfig', 'supportsInlineActionButtons',
    'observeVisibleOption', 'observeHiddenOption', 'observePrescanOption', 'visibilityMonitorKeys',
    //  'dimension', 'loadTime', 'pendingPaint',
    //  'disabled', 'allowedProps',


    // 'enableMssLazyLoad', 'popupContainerConfig', 'actionRouterNode', 'actionRouterIsRoot', 'actionMap', 'dynamicActionMap',
    // 'actionMap',

    // 'sharedTooltipPosition', 'sharedTooltipAnimationDelay', 'disableEmojiPickerIncrementalLoading', 'useResolveCommand', 'activeRequest', 'popoutWindowCheckIntervalId', 'supportedTooltipTargets', 'closeActionPanelTimerId', 'delayCloseActionPanelTimerId', 'tooltipTimerIds', 'queuedTooltips', 'isPopupConfigReady', 'popoutWindow', 'actionMap',

    'clearTimeout',
    'switchTemplateAtRegistration', 'hasUnmounted',
    'switchTemplateAtRegistration', 'stopKeyboardEventPropagation',
    'tangoConfiguration',
    'itemIdToDockDurationMap',
    'actionMap',

    'emojiManager', 'inputMethodEditorActive', 'suggestionIndex', 'JSC$10745_lastSuggestionRange',
    'actionMap', 'asyncHandle', 'shouldAnimateIn', 'lastFrameTimestamp', 'scrollClampRaf',
    'scrollRatePixelsPerSecond', 'scrollStartTime', 'scrollStopHandle'

    // 'buttonOverrides', 'queuedMessages', 'clearTimeout', 'actionMap',
    // 'stopKeyboardEventPropagation', 'emojiSize',
    // 'switchTemplateAtRegistration', 'hasUnmounted',
    // 'buttonOverrides', 'queuedMessages', 'clearTimeout', 'actionMap',
    // 'isReusable', 'tangoConfiguration',
    // 'itemIdToDockDurationMap', 'bottomAlignMessages', 'actionMap',
    // */

  ]);


  // const CAN_TUNE_VOLUMN_AFTER_RESUME_OR_PAUSE = false; // NO USE; TO BE REVIEWED

  // ----------------------------- Shortkey Keyboard Control -----------------------------

  /*
    window.addEventListener('edm',()=>{
      let p = [...this.onerror.errorTokens][0].token; (()=>{ console.log(p); throw new Error(p);console.log(334,p) })()
    });

    window.addEventListener('edn',()=>{
      let p = [...this.onerror.errorTokens][0].token+"X"; (()=>{ console.log(p); throw new Error(p);console.log(334,p) })()
    });
    window.addEventListener('edr',()=>{
      let p = '123'; (()=>{ console.log(p); throw new Error(p);console.log(334,p) })()
    });
  */

  // only for macOS with Chrome/Firefox 100+
  const advanceLogging = typeof AbortSignal !== 'undefined' && typeof (AbortSignal || 0).timeout === 'function' && typeof navigator !== 'undefined' && /\b(Macintosh|Mac\s*OS)\b/i.test((navigator || 0).userAgent || '');

  const win = this instanceof Window ? this : window;

  // Create a unique key for the script and check if it is already running
  const hkey_script = 'jswylcojvzts';
  if (win[hkey_script]) throw new Error('Duplicated Userscript Calling'); // avoid duplicated scripting
  win[hkey_script] = true;



  const wk = Symbol();

  // const [setTimeoutX0, clearTimeoutX0] = [setTimeout, clearTimeout];

  // let BY_PASS_KEYBOARD_CONTROL = false;


  // const setImmediate = ((self || 0).jmt || 0).setImmediate;
  /** @type {(f: ()=>{})=>{}} */
  const nextBrowserTick_ = typeof nextBrowserTick !== 'undefined' ? nextBrowserTick : null;
  if (typeof nextBrowserTick_ !== "function" || (nextBrowserTick_.version || 0) < 2) {
    console.log('nextBrowserTick is not found.');
    return;
  }

  let p59 = 0;

  let _x69;
  try {
    _x69 = EventTarget_F.prototype.addEventListener;
  } catch (e) { }
  const pureAddEventListener = _x69;
  if (!pureAddEventListener) return console.warn("pureAddEventListener cannot be obtained.");

  const Promise = (async () => { })().constructor;
  const reflectApply = Reflect.apply;
  const objectHasOwn = Object.hasOwn || ((object, property) => {
    return reflectApply(Object.prototype.hasOwnProperty, object, property);
  });

  const PromiseExternal = ((resolve_, reject_) => {
    const h = (resolve, reject) => { resolve_ = resolve; reject_ = reject };
    return class PromiseExternal extends Promise {
      constructor(cb = h) {
        super(cb);
        if (cb === h) {
          /** @type {(value: any) => void} */
          this.resolve = resolve_;
          /** @type {(reason?: any) => void} */
          this.reject = reject_;
        }
      }
    };
  })();

  const FinalizationRegistry_ = typeof FinalizationRegistry !== "undefined" ? FinalizationRegistry : class FinalizationRegistry__ {
    constructor(callback = undefined) {

    }
    register(target, heldValue, unregisterToken = undefined) {

    }
    unregister(unregisterToken) {

    }
  }

  let ttpHTML = (s) => {
    ttpHTML = s => s;
    if (typeof trustedTypes !== 'undefined' && trustedTypes.defaultPolicy === null) {
      let s = s => s;
      trustedTypes.createPolicy('default', { createHTML: s, createScriptURL: s, createScript: s });
    }
    return s;
  }


  /** @type { typeof HTMLElement } */
  const HTMLElement_ = Reflect.getPrototypeOf(HTMLTitleElement);

  const propChecker = (p, o) => {
    if (p && typeof p === "object") {
      for (const k of Object.keys(o)) {
        const v = p[k];
        const a = o[k];
        const b1 = typeof v === "function" && (
          typeof a === "number" ? v.length === a : a.includes(v.length)
        );
        if (!b1) {
          console.warn(`Code Changed: [${(p || 0).is || (p || 0).localName || ((p || 0).nodeName || "").toLowerCase()}] method ${k}`);
        }
      }
    } else {
      console.warn("propChecker error");
      return;
    }
  };

  const isChatRoomURL = location.pathname.startsWith('/live_chat');

  // In the chat frame, YouTube loads scheduler.js before setting EXPERIMENT_FLAGS.
  // If an adblocker scriptlet has trapped EXPERIMENT_FLAGS (key exists but no value yet), scheduler.js throws an error and no scheduler is created.
  // The scriptlet can be executed at any time before scheduler.js, and it cannot work if a value is given before its execution.
  // Therefore the empty object is given only when scheduler.js reads the config. YouTube will replace it with the actual flags later.
  if (isChatRoomURL) {
    const hookConfig = () => {
      if (document.readyState === 'loading' && !document.querySelector('script[src*="/scheduler.js"]')) return;
      configObserver.disconnect();
      const isYtConfig = !!(window.yt || 0).config_;
      const owner = isYtConfig ? window.yt : window.ytcfg;
      const key = isYtConfig ? 'config_' : 'data_';
      const pd = owner ? Object.getOwnPropertyDescriptor(owner, key) : null;
      if (!pd || !pd.configurable) return;
      const restore = () => Object.defineProperty(owner, key, pd);
      const cfg = owner[key];
      Object.defineProperty(owner, key, {
        get() {
          if (((document.currentScript || 0).src || '').includes('/scheduler.js')) {
            restore();
            if (cfg && 'EXPERIMENT_FLAGS' in cfg && !cfg.EXPERIMENT_FLAGS) cfg.EXPERIMENT_FLAGS = {};
          }
          return cfg;
        },
        set(nv) {
          restore();
          owner[key] = nv;
        },
        configurable: true,
        enumerable: true
      });
    };
    const configObserver = new MutationObserver(hookConfig);
    configObserver.observe(document, { childList: true, subtree: true });
  }


  const TRANSLATE_DEBUG = false;


  let xdeadc00 = null; // a deteched node with __domApi
  let xlivec00 = null; // a deteched node with __domApi

  // let removeTNodeRM = null;
  // let removeTNodeBP = false;


  if (Node.isConnectedOverrided === undefined) {
    const pdConnected = Object.getOwnPropertyDescriptor(Node.prototype, 'isConnected');
    if (pdConnected && pdConnected.get && pdConnected.configurable) {
      Node.isConnectedOverrided = null;
      const get_ = pdConnected.get;
      const get = function () {
        const overrided = Node.isConnectedOverrided;
        if (typeof overrided === 'boolean') return overrided;
        return reflectApply(get_, this, []);
      }
      Object.defineProperty(Node.prototype, 'isConnected', {
        ...pdConnected,
        get
      });
    }
  }

  const _nmSet = new Set();
  _nmSet.add = _nmSet.addOriginal || _nmSet.add;
  const _nmMap = new Set();
  _nmMap.add = _nmMap.addOriginal || _nmMap.add;
  const _nmMapV = new Set();
  _nmMapV.add = _nmMapV.addOriginal || _nmMapV.add;
  if (MEMORY_RELEASE_NF00 && MEMORY_RELEASE_MAP_SET_REMOVE_NODE && !Set.prototype.addOriginal && !Map.prototype.setOriginal) {
    const Node_ = Node;
    Set.prototype.addOriginal = Set.prototype.add;
    Set.prototype.add = function (n) {
      if (n instanceof Node_) {
        if (!this[wk]) this[wk] = mWeakRef(this);
        _nmSet.add(this[wk]);
      }
      return this.addOriginal(n);
    };
    Map.prototype.setOriginal = Map.prototype.set;
    Map.prototype.set = function (n, v) {
      if (n instanceof Node_) {
        if (!this[wk]) this[wk] = mWeakRef(this);
        _nmMap.add(this[wk]);
      }
      if (v instanceof Node_) {
        if (!this[wk]) this[wk] = mWeakRef(this);
        _nmMapV.add(this[wk]);
      }
      return this.setOriginal(n, v);
    };
  }

  window.showNM00 = () => {
    const nmSet = [..._nmSet].map(e => kRef(e)).filter(e => !!e);
    const nmMap = [..._nmMap].map(e => kRef(e)).filter(e => !!e);
    const nmMapV = [..._nmMapV].map(e => kRef(e)).filter(e => !!e);
    return { nmSet, nmMap, nmMapV };
  };

  window.testNM00 = (x) => {
    const nmSet = [..._nmSet].map(e => kRef(e)).filter(e => !!e);
    const nmMap = [..._nmMap].map(e => kRef(e)).filter(e => !!e);
    const nmMapV = [..._nmMapV].map(e => kRef(e)).filter(e => !!e);
    for (const s of nmSet) if (s.has(x)) return 1;
    for (const m of nmMap) if (m.has(x)) return 2;
    for (const m of nmMapV) {
      for (const [u, v] of m.entries()) {
        if (v === x) return 4;
      }
    }
    return 0;
  };

  let FORCE_NO_REUSEABLE_ELEMENT_POOL_fired = false;

  const FORCE_NO_REUSEABLE_ELEMENT_POOL_fn = (mainCnt) => {

    if (FORCE_NO_REUSEABLE_ELEMENT_POOL_fired) return;

    FORCE_NO_REUSEABLE_ELEMENT_POOL_fired = true;

    if (typeof mainCnt.createComponent_ !== 'function' || (mainCnt.createComponent_.length !== 3 && mainCnt.createComponent_.length !== 4)) {
      console.warn('FORCE_NO_REUSEABLE_ELEMENT_POOL_fn failed.')
      return;
    }

    const mapGet = Map.prototype.get;
    const setHas = Set.prototype.has;

    /** @type {Map | null} */
    let qcMap = null;

    Set.prototype.has = function (a) {
      if (a === 'dummy-4718') return false; // false to allow re-use?
      return reflectApply(setHas, this, [a]);
    }

    Map.prototype.get = function (a) {
      if (a === 'dummy-4718') qcMap = this;
      return reflectApply(mapGet, this, [a]);
    };
    let r;
    try {
      r = mainCnt.createComponent_('dummy-4718', {}, true);
    } catch (e) {

    }

    Map.prototype.get = mapGet;
    Set.prototype.has = setHas;

    if (r && (r.nodeName || '').toLowerCase() === 'dummy-4718') {


      // clearInterval(ckId);
      // ckId = 0;

      if (qcMap !== null && qcMap instanceof Map) {

        console.log('[yt-js-engine-tamer] qcMap', qcMap);
        qcMap.__qcMap8781__ = true;

        const setArrayC = (c) => {
          if (c instanceof Array) {
            c.length = 0;
            c.push = function () { };
            c.pop = function () { };
            c.shift = function () { };
            c.unshift = function () { };
            c.splice = function () { };
            c.sort = function () { };
            c.reverse = function () { };
          }
        }

        const cleaning = function (m) {
          m.forEach(setArrayC);
          m.clear();
        }

        qcMap.set = function (b, c) {
          if (!this.__qcMap8781__) return reflectApply(Map.prototype.set, this, [b, c]);

          setArrayC(c);

          // console.log('qcMap.set', b, c);

          if (this.size > 0) {
            // play safe

            console.log('[yt-js-engine-tamer] qcMap', 'clear 01')
            cleaning(this);
          }

          return this;

        }
        qcMap.get = function (b) {
          if (!this.__qcMap8781__) return reflectApply(Map.prototype.get, this, [b]);

          // console.log('qcMap.get', b);

          if (this.size > 0) {
            // play safe

            console.log('[yt-js-engine-tamer] qcMap', 'clear 02')
            cleaning(this);
          }

        }


        if (qcMap.size > 0) {

          console.log('[yt-js-engine-tamer] qcMap', 'clear 03')
          cleaning(qcMap);
        }

      }

    }

    r = null;
    qcMap = null;

  }

  // __renderPath522__ is only for the debug of MEMORY_RELEASE_NF00
  const renderPathMake = (elements) => {
    if (!MEMORY_RELEASE_NF00 || !elements) return;
    if (!elements.length) elements = [elements];
    const s = new Set();
    s.add = s.addOriginal || s.add;
    for (const element of elements) {
      if (element && element.nodeType >= 1) {
        s.add(element);
        if (element.querySelectorAll) {
          for (const e of element.querySelectorAll('*')) {
            s.add(e);
          }
        }
      }
    }
    const y = [...s];
    s.clear();

    const f = (elm) => {
      let x = elm.nodeName.toLowerCase();
      let y = elm.id;
      return y ? `${x}#${y}` : `${x}`;
    }
    for (const element of y) {
      if (element && (element.nodeType >= 1) && !element.__renderPath522__) {
        let t = element;
        let w = [f(t)];
        if (!element.is) {
          while (t = t.parentNode) {
            w.unshift(f(t))
            if (t.is) break;
          }
        }
        element.__renderPath522__ = w.join('/');
      }
    }
  }


  const dispatchYtEvent = function (a, b, c, d) {
    d || (d = {
      bubbles: !0,
      cancelable: !1,
      composed: !0
    });
    c !== null && c !== void 0 && (d.detail = c);
    b = new CustomEvent(b, d);
    a.dispatchEvent(b);
    return b
  };

  if (DISABLE_isLowLatencyLiveStream) {
    const sm = Symbol();
    const f = () => {
      const ytInitPlayerRes = typeof ytInitialPlayerResponse === "object" ? ytInitialPlayerResponse : null;
      if (!ytInitPlayerRes) return;
      try {
        const videoDetails = ytInitPlayerRes.videoDetails;
        if (videoDetails && videoDetails.isLowLatencyLiveStream) {
          videoDetails.isLowLatencyLiveStream = false;
        }
        if (videoDetails && videoDetails.latencyClass === 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_LOW') {
          videoDetails.latencyClass = 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_NORMAL';
        }
        if (videoDetails && videoDetails.latencyClass === 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_ULTRA_LOW') {
          videoDetails.latencyClass = 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_NORMAL';
        }
      } catch (e) { }
    }
    Object.defineProperty(Object.prototype, 'isLowLatencyLiveStream', {
      get() {
        const v = this[sm];
        if (typeof v === 'undefined') return v;
        f();
        return v;
      },
      set(nv) {
        f();
        if (nv === true) nv = false;
        this[sm] = nv;
      },
      enumerable: false,
      configurable: true
    });

    const sm3 = Symbol();
    Object.defineProperty(Object.prototype, 'latencyClass', {
      get() {
        const v = this[sm3];
        if (typeof v === 'undefined') return v;
        f();
        return v;
      },
      set(nv) {
        f();
        if (nv === 'ULTRALOW' || nv === 'LOW') {
          nv = 'NORMAL';
        } else if (nv === 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_LOW' || nv === 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_ULTRA_LOW') {
          nv = 'MDE_STREAM_OPTIMIZATIONS_RENDERER_LATENCY_NORMAL';
        }
        this[sm3] = nv;
      },
      enumerable: false,
      configurable: true
    });

  }

  class PlainHTMLElement extends HTMLTitleElement {

  }

  const removeShady = function (shady) {
    if (!shady || typeof shady !== 'object') return;
    const props = [...Object.getOwnPropertyNames(shady), ...Object.getOwnPropertySymbols(shady)];
    for (const prop of props) {
      const node = shady[prop];
      if (typeof (node || 0) !== 'object') continue;
      if (node.nodeType >= 1 && node.isConnected === false) _removedElements.addNode(node);
    }
  }

  const shadys = new Set();
  shadys.add = shadys.addOriginal || shadys.add;

  window.showShadys00 = ()=>[...shadys].map(e=>kRef(e));

  const _removedElements = new Set();
  _removedElements.add = _removedElements.addOriginal || _removedElements.add;
  _removedElements.addNode_ = MEMORY_RELEASE_NF00 ? function (node) {
    if (!node || node.__keepInstance038__ || node.t792 || node instanceof HTMLTitleElement || node.nodeName === 'defs' || node.nodeName === 'TITLE') return;
    if (node && node.nodeType >= 1 && node.nodeType !== 9) {
      if (!node[wk]) node[wk] = mWeakRef(node);
      return this.add(node[wk]);
    }
  } : () => { };

  _removedElements.addNode = MEMORY_RELEASE_NF00 ? (node) => {
    if (!node || node.__keepInstance038__ || node.t792 || node instanceof HTMLTitleElement || node.nodeName === 'defs' || node.nodeName === 'TITLE') return;
    if (node && node.nodeType >= 1 && node.nodeType !== 9) {
      try {
        const rootNode = node.getRootNode();
        if (rootNode && rootNode !== node) {
          if (rootNode.nodeType >= 1 && rootNode.nodeType !== 9) _removedElements.addNode_(rootNode);
        }
      } catch (e) { }
      _removedElements.addNode_(node);
    }
  } : () => { };

  if (WEAK_CE_ROOT) {
    Object.defineProperty(Object.prototype, '__CE_shadowRoot', {
      get() {
        return kRef(this.__CE_shadowRoot366);
      },
      set(nv) {
        if (typeof nv !== 'object') { // null is okay
          if (this.__CE_shadowRoot366) this.__CE_shadowRoot366 = null;
          return false;
        }
        if (!nv || typeof nv !== 'object') {
          this.__CE_shadowRoot366 = nv;
        } else {
          if (!nv[wk]) nv[wk] = mWeakRef(nv);
          this.__CE_shadowRoot366 = nv[wk];
        }
        return true;
      }
    });
  }

  const _emptyElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const _emptyTipsElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const _emptyVisibilityElement = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  // const _emptyShady = new (class EmptyShady { });

  const nf00 = new FinalizationRegistry_((x) => {
    if (MEMORY_RELEASE_NF00_SHOW_MESSAGE) console.log(`NF00: node[${x}] fully removed`);
  });
  let ud00 = 0;
  const ng00 = new Set();
  nf00.registerNode = function (node) {
    if (node && node.nodeType >= 1) {
      if (!node.t792) {
        node.t792 = (ud00 = (ud00 & 1073741823) + 1);
        const x = `${node.nodeName.toLowerCase()}#${node.t792}`;
        this.register(node, x);
        if (MEMORY_RELEASE_NF00_SHOW_MESSAGE) console.log(`NF00: try remove node[${x}]`);
        ng00.add(mWeakRef(node));
      }
    }
  }
  window.showNg00 = () => {
    const ng01 = new Set();
    ng01.add = ng01.addOriginal || ng01.add;
    for (const e of ng00) {
      const f = kRef(e);
      if (!f) continue;
      ng01.add(f);
    }
    const ng02 = [...ng01];
    ng01.clear();
    window.showNg01 = [...ng02];
    return window.showNg01;
  }
  window.showTemplates00 = () => {
    const result = {};
    const elements = document.querySelectorAll('*');
    for (const element of elements) {
      const tag = element.nodeName.toLocaleLowerCase();
      const r = result[tag] || [];
      const cnt = insp(element);
      if (cnt !== element) {
        if (cnt.templateInfo) {
          r.push(['cnt0', cnt.templateInfo, element]);
        }
        if (element._templateInfo) {
          r.push(['cnt1', cnt._templateInfo, element]);
        }
        if (element.__templateInfo) {
          r.push(['cnt2', cnt.__templateInfo, element]);
        }
      }
      if (element.templateInfo) {
        r.push(['elm0', element.templateInfo, element]);
      }
      if (element._templateInfo) {
        r.push(['elm1', element._templateInfo, element]);
      }
      if (element.__templateInfo) {
        r.push(['elm2', element.__templateInfo, element]);
      }
      if (r.length >= 1) result[tag] = r;
    }
    const strCmp = (a, b) => {
      if (a === b) return 0;
      let u = [a, b].sort();
      return u[0] === a ? -1 : 1;
    }
    const counting1 = Object.entries(result).map(e => [e[0], [...new Set(e[1].map(t => t[0]))].join('|')]).sort((a, b) => {
      return strCmp(`${a[1]}.${a[0]}`, `${b[1]}.${b[0]}`);
    });

    const counting2 = Object.entries(result).map(e => [e[0], [...new Set(e[1].map(t => t[1]))]]);

    const counting3 = Object.entries(result).map(e => {
      const a = [...new Set(e[1].map(t => t[1]))];
      const b = [...new Set(a.map(e => e.nodeList || e))];

      const r = [e[0], b];
      return r;
    });

    return {result, counting1, counting2, counting3};
  };

  window.showFrag00 = function(){

    const result = {};
    const elements = document.querySelectorAll('*');
    for (const element of elements) {
      const tag = element.nodeName.toLocaleLowerCase();
      const r = result[tag] || [];
      const cnt = insp(element);
      if (cnt !== element) {
        if (cnt.templateInfo) {
          r.push(['cnt0', cnt.templateInfo, element]);
        }
        if (element._templateInfo) {
          r.push(['cnt1', cnt._templateInfo, element]);
        }
        if (element.__templateInfo) {
          r.push(['cnt2', cnt.__templateInfo, element]);
        }
      }
      if (element.templateInfo) {
        r.push(['elm0', element.templateInfo, element]);
      }
      if (element._templateInfo) {
        r.push(['elm1', element._templateInfo, element]);
      }
      if (element.__templateInfo) {
        r.push(['elm2', element.__templateInfo, element]);
      }
      if (r.length >= 1) result[tag] = r;
    }
    return result;

  }

  const detachShadyRef = (node) => {

    const shadyArr = [...shadys];
    for (let shady of shadyArr) {
      shady = kRef(shady);
      if (!shady) continue;
      const keys = [...Object.getOwnPropertyNames(shady), ...Object.getOwnPropertySymbols(shady)];
      for (const p of keys) {
        const v = keys[p];
        if (!v) continue;
        if (v instanceof Node) {
          if (node === v || node.contains(v)) keys[p] = _emptyElement;
        } else if (typeof v === 'object' && v.splice && v.length > 0) {
          for (let i = v.length - 1; i >= 0; i--) {
            const t = v[i];
            if (t instanceof Node) {
              if (node === t || node.contains(t)) v.splice(i, 1);
            }
          }
        }
      }
    }
    shadyArr.length = 0;


  }

  if (MEMORY_RELEASE_NF00) {

    const __removedElements = new Set();
    __removedElements.add = __removedElements.addOriginal || __removedElements.add;

    setInterval(() => {
      const nodesSet = new Set();
      nodesSet.add = nodesSet.addOriginal || nodesSet.add;

      for (const nodeWr of __removedElements) {
        __removedElements.delete(nodeWr);
        const node = kRef(nodeWr);
        if (node && node.nodeType >= 1 && node.isConnected === false) {
          let rootNode;
          try {
            rootNode = node.getRootNode();
          } catch (e) { }
          if (rootNode && rootNode.nodeType >= 1 && rootNode.nodeType !== 9 && rootNode.isConnected === true) {
            // do nothing
          } else {
            nodesSet.add(node);
            if (node.querySelectorAll) {
              for (const p of node.querySelectorAll('*')) {
                nodesSet.add(p);
              }
            }
          }
        }
      }
      for (const nodeWr of _removedElements) {
        _removedElements.delete(nodeWr);
        const node = kRef(nodeWr);
        if (node && node.isConnected === false) {
          __removedElements.add(nodeWr);
        }
      }

      if(nodesSet.size === 0) return;

      const nmSet = [..._nmSet].map(e => kRef(e)).filter(e => !!e);
      const nmMap = [..._nmMap].map(e => kRef(e)).filter(e => !!e);
      // const nmMapV = [..._nmMapV].map(e => kRef(e)).filter(e => !!e);

      for (const node of nodesSet) {
        if (node === _emptyElement || node.__keepInstance038__ || node.t792) continue;
        const hasToolTips = !!((insp(node).$ || 0).tooltip);

        if (node && node.__shady_getRootNode) {
          let k = null;
          try {
            k = node.__shady_getRootNode();
          } catch (e) {
            // ignored
           }
          if (k && k.__keepInstance038__) k.__keepInstance038__ = false;
          if (k && k.nodeType >= 1 && k.isConnected === false) _removedElements.addNode(k);
        }
        if (node && node.getRootNode) {
          const k = node.getRootNode();
          if (k && k.__keepInstance038__) k.__keepInstance038__ = false;
          if (k && k.nodeType >= 1 && k.isConnected === false) _removedElements.addNode(k);
        }

        if (node.__instances) {
          for (const k of node.__instances) {
            if (k && k.__keepInstance038__) k.__keepInstance038__ = false;
            if (k && k.nodeType >= 1 && k.isConnected === false) _removedElements.addNode(k);
          }
          // node.__instances.length = 0;
        }
        if (node && node.nodeType === 1) {
          if (typeof insp(node).__teardownInstance === 'function') {
            try {
              insp(node).__teardownInstance();
            } catch (e) { }
          } else if (typeof node.__teardownInstance === 'function') {
            try {
              node.__teardownInstance();
            } catch (e) { }
          }
        }
        if (node && node.nodeType === 1 && node.__detachAndRemoveInstance && (node.__instances || 0).length >= 1) {
          for (let i = node.__instances.length - 1; i >= 0; i--) {
            node.__detachAndRemoveInstance(i)
          }
        }

        if (node && node.nodeType === 1 && node.is === void 0) {
          if (typeof insp(node).dispose === 'function') {
            insp(node).dispose();
          } else if (typeof node.dispose === 'function') {
            node.dispose();
          }
        }

        if (node && node.nodeType === 1) {
          if (typeof insp(node).unobserve_ === 'function') {
            insp(node).unobserve_();
          } else if (typeof node.unobserve_ === 'function') {
            node.unobserve_();
          }
        }

        if (node) {
          if (typeof insp(node).unobserveNodes === 'function') {
            insp(node).unobserveNodes();
          } else if (typeof node.unobserveNodes === 'function') {
            node.unobserveNodes();
          }
        }

        // if (node && node.nodeType === 1) {
        //   const cnt = insp(node);
        //   const paths = cnt.__dataLinkedPaths;
        //   if (paths && paths.length >= 1 && typeof cnt.unlinkPaths === 'function') {
        //     for (let k in paths) {
        //       cnt.unlinkPaths(k);
        //     }
        //   }
        // }

        const visibilityMonitorKeys = insp(node).visibilityMonitorKeys || node.visibilityMonitorKeys;
        if (visibilityMonitorKeys) {
          for (const entry of visibilityMonitorKeys) {
            if (entry.element) { entry.element = null }
          }
          visibilityMonitorKeys.length = 0;
        }
        const __instances = node.__instances;
        if (__instances) {
          for (const k of __instances) {
            if (k && k.__keepInstance038__) k.__keepInstance038__ = false;
            if (k && k.nodeType >= 1 && k.isConnected === false) _removedElements.addNode(k);
          }
          __instances.length = 0;
        }
        const sp = node.__shady_parentNode;
        if (sp && sp.nodeType >= 1 && sp.isConnected === false) _removedElements.addNode(sp);
        FULLY_REMOVE_ALL_EVENT_LISTENERS && node.removeAllEventListener001();
        if (node && node.remove) node.remove();

        /*
        if (node._templateInfo && node._templateInfo.content) {
          const templateInfoContent = node._templateInfo.content;
          if (templateInfoContent.nodeType >= 1 && templateInfoContent.isConnected === false) {
            _removedElements.addNode(templateInfoContent);
          }
          try{
            node._templateInfo.content = null;
          }catch(e){}
        }
        */
        if (node.__domApi) {
          node.__domApi = null;
        }

        const __shady = node.__shady;
        if (__shady) {
          delete node.__shady;
          if (shadyKey) {
            const shadyRootNode = __shady[shadyKey];
            if (shadyRootNode) {
              // console.log(shadyRootNode);
              __shady[shadyKey] = null;
              for (const key of [...Object.getOwnPropertyNames(__shady), ...Object.getOwnPropertySymbols(__shady)]) {
                shadyRootNode[key] = null;
              }
            }
          }
        }


        const ceRoot = node.__CE_shadowRoot;
        if (ceRoot) {
          node.__CE_shadowRoot = null;
          if (ceRoot.nodeType >= 1 && ceRoot.isConnected === false) {
            _removedElements.addNode(ceRoot);
          }

        }

        // xTeardownTemplateInfo
        const snChildNodes = node.__shady_native_childNodes;
        if (snChildNodes.length > 0) {
          for (const node of snChildNodes) {
            if (node && node.nodeType >= 1 && node.isConnected === false) {
              _removedElements.addNode(node);
            }
          }
          snChildNodes.length = 0;
        }
        node.__shady_native_childNodes = null;


        const __templateInfo = node.__templateInfo;
        if (__templateInfo) {
          node.__templateInfo = null;
          // xTeardownTemplateInfo(__templateInfo);
        }

        if (hasToolTips && insp(node).$) {
          insp(node).$.tooltip = _emptyTipsElement;
        }

        if (node && node.nodeType >= 1) {
          const pd = Object.getOwnPropertyDescriptor(node, 'visibilityMonitorKeys');
          if (pd && pd.value && pd.value.length >= 1) {
            const arr = pd.value;
            for (let i = 0; i < arr.length; i++) {
              arr[i].element = _emptyVisibilityElement;
              arr[i] = null;
            }
          }
        }

        if (node.__dataHost) {
          try {
            delete node.__dataHost
          } catch (e) { }
          try {
            node.__dataHost = null;
          } catch (e) { }
        }

        if (node.root) {
          try {
            delete node.root
          } catch (e) { }
          try {
            node.root = null;
          } catch (e) { }
        }

        if (node.children && node.children.splice) {
          try {
            delete node.children
          } catch (e) { }
          try {
            node.children = null;
          } catch (e) { }
        }

        if (node.__shady && typeof node.__shady === 'object') { 
          try {
            node.__shady = null;
          } catch (e) { }
        }

        if (node.nodeType === 1) Reflect.setPrototypeOf(node, PlainHTMLElement.prototype);

        for (const prop of Object.getOwnPropertyNames(node)) {
          if (prop === 'host' && typeof (node.host || 0) === 'object') {
            if (node.nodeType === 11) {
              const nodeHost = node.host;
              if (nodeHost && nodeHost.nodeType >= 1) {
                node.host = _emptyElement;
                if (nodeHost.isConnected === false && nodeHost !== _emptyElement) {
                  _removedElements.addNode(nodeHost);
                }
              } else {
                node.host = null;
              }
            } else {
              node.host = null;
            }
            continue;
          }
          const pd = Object.getOwnPropertyDescriptor(node, prop);
          if (pd.value) {
            const v = pd.value;
            if (typeof (v || 0) === 'object') node[prop] = null;
            else if (typeof (v || 0) === 'function') delete node[prop];
          }
        }

        for (const prop of Object.getOwnPropertySymbols(node)) {
          const v = node[prop];
          if (typeof (v || 0) === 'object' && !v.deref) node[prop] = null;
        }

        if (node.__shady_native_childNodes) {
          node.__shady_native_childNodes = _emptyElement.childNodes;
        }
        if (node.__shady_children) {
          node.__shady_children = _emptyElement.children;
        }

        for (const s of nmSet) s.delete(node);
        for (const m of nmMap) m.delete(node);

        mightTeardownShadyDomWrap(node);

        detachShadyRef(node);

        nf00.registerNode(node);



        // console.log(1883001, node)
        // console.log(3772001, node, node.countEvent767())
      }

      nodesSet.clear();

    }, 400);

  }

  if (FULLY_REMOVE_ALL_EVENT_LISTENERS && !EventTarget.prototype.addEventListener828 && !EventTarget.prototype.removeAllEventListener001) {
    const handlerMap = new WeakMap();

    /*
    * Keep stable references to the original native methods.
    *
    * Do not call methods through `this`, because an instance may define
    * properties with the same names and change wrapper behavior.
    */
    const nativeAdd = EventTarget.prototype.addEventListener;
    const nativeRemove = EventTarget.prototype.removeEventListener;

    EventTarget.prototype.addEventListener828 = nativeAdd;
    EventTarget.prototype.removeEventListener828 = nativeRemove;

    /*
    * Per DOM listener matching rules, only `capture` participates in
    * listener identity from the options argument.
    *
    * passive / once / signal / options object identity do not.
    */
    const getCapture = option =>
      typeof option === 'boolean' ? option : !!(option && option.capture);

    /*
    * Our registry stores [type, handler, capture].
    *
    * A Set cannot deduplicate arrays by value, so listener identity must
    * be checked manually before inserting a new entry.
    */
    const findEntry = (listeners, type, handler, capture) => {
      if (!listeners) return null;

      for (const entry of listeners) {
        if (
          entry[0] === type &&
          entry[1] === handler &&
          entry[2] === capture
        ) {
          return entry;
        }
      }

      return null;
    };

    EventTarget.prototype.addEventListener = function (type, handler, option = void 0) {
      const capture = getCapture(option);

      /*
      * Call the browser first.
      *
      * If native addEventListener throws, no registry entry should be
      * created for a listener that was never registered.
      */
      const result = reflectApply(nativeAdd, this, [type, handler, option]);

      // A null callback does not create an event listener.
      if (handler == null) return result;

      const wr = this[wk] || (this[wk] = mWeakRef(this));
      let hds = handlerMap.get(wr);

      if (!hds) {
        hds = new Set();
        handlerMap.set(wr, hds);
      }

      // Native addEventListener ignores duplicate type/handler/capture pairs.
      if (!findEntry(hds, type, handler, capture)) {
        hds.add([type, handler, capture]);
      }

      return result;
    };

    EventTarget.prototype.removeEventListener = function (type, handler, option = void 0) {
      const capture = getCapture(option);

      /*
      * Native removal only needs type + handler + capture.
      * Passing the capture boolean is therefore sufficient.
      */
      const result = reflectApply(nativeRemove, this, [type, handler, capture]);

      /*
      * Update bookkeeping only after native removal completes.
      * This keeps the registry consistent if native removal throws.
      */
      const wr = this[wk];
      if (!wr) return result;

      const hds = handlerMap.get(wr);
      if (!hds) return result;

      const entry = findEntry(hds, type, handler, capture);

      if (entry) {
        hds.delete(entry);

        // Drop the strong reference to the handler as soon as possible.
        entry.length = 0;
      }

      // Avoid retaining empty registry Sets.
      if (hds.size === 0) {
        handlerMap.delete(wr);
      }

      return result;
    };

    EventTarget.prototype.countEvent767 = function () {
      const wr = this[wk];

      // Returns the tracked Set itself, or undefined when nothing is tracked.
      return wr ? handlerMap.get(wr) : void 0;
    };

    EventTarget.prototype.removeAllEventListener001 = function () {
      const wr = this[wk];
      if (!wr) return;

      const hds = handlerMap.get(wr);
      if (!hds) return;

      /*
      * Detach the registry first.
      *
      * This prevents bookkeeping re-entry if another monkey patch causes
      * listener removal to indirectly touch these wrappers again.
      */
      handlerMap.delete(wr);

      for (const entry of hds) {
        const [type, handler, capture] = entry;

        /*
        * The original options object is unnecessary here:
        * removeEventListener matches only type + handler + capture.
        */
        reflectApply(nativeRemove, this, [type, handler, capture]);

        // Release the stored handler reference after removal.
        entry.length = 0;
      }

      hds.clear();
    };
  }

  const globalSetup = (key, setup)=>{
    let symb = Symbol();
    Object.defineProperty(Object.prototype, key, {
      get() {
        return this[symb];
      },
      set(nv) {
        if (typeof nv !== 'function') {
          this[symb] = nv;
          return true;
        }
        if (!(symb in this)) {
          setup(this);
        }
        this[symb] = nv;
        return true;
      },
      configurable: true,
      enumerable: false
    });
  }

  const toActualNode = (e) => {
    return e && e.getNode592177 ? e.getNode592177() : e;
  }

  const removeAllChildNodes = (o)=>{
    if ((o instanceof Node) && o.nodeType >= 1) {
      let t, q = null;
      while ((t = o.firstChild) && t !== q) {
        try {
          t.__keepInstance038__ = false;
          t.remove();
          _removedElements.addNode(t);
          q = t;
        } catch (e) { }
      }
      try {
        o.__keepInstance038__ = false;
        o.remove();
        _removedElements.addNode(o);
      } catch (e) { }
    }
  }

  let shadyInited = false;
  let shadyKey = '';
  let shadyKeyX = '';
  const setupShady = () => {
    shadyInited = true;
    let p = document.createComment('1');
    const x = document.implementation.createHTMLDocument();
    const y = x.firstElementChild;
    y.appendChild(p);
    let key = '';
    p.__shady = new Proxy({}, {
      get(target, prop) {
        key = prop;
        throw new Error();
      },
      set(target, prop, val) {
        throw new Error();
      }
    })
    try {
      p.__shady_getRootNode()
    } catch (e) { }
    
    let __shady = null;
    try {
      p.__shady = null;
      p.__shady_getRootNode()
      __shady = p.__shady;
    } catch (e) {

    }
    y.removeChild(p);


    if (0 && key && __shady && typeof __shady === 'object' && !('nodeType' in __shady) && !('nodeName' in __shady)) {
      const sProto = Reflect.getPrototypeOf(__shady);
      const symb = Symbol('__shady');
      // const symbKeys = ['root', 'firstChild', 'lastChild', 'parentNode', 'nextSibling', 'previousSibling'];
      Object.defineProperty(sProto, key, {
        get() {
          if(!this[wk]) this[wk] = mWeakRef(this);
          shadys.add(this[wk]);
          return kRef(this[symb]);
        },
        set(nv) {
          if(!this[wk]) this[wk] = mWeakRef(this);
          shadys.add(this[wk]);
          if (typeof (nv || 0) === 'object') {
            if (!nv[wk]) nv[wk] = mWeakRef(nv);
            this[symb] = nv[wk];
          } else {
            this[symb] = nv;
          }
          return true;
        },
        enumerable: false,
        configurable: true
      });
      shadyKey = key;
      console.log('[yt-js-engine-tamer] shadyKey', key);

    }


    if (0 && key && __shady && typeof __shady === 'object' && !('nodeType' in __shady) && !('nodeName' in __shady)) {
      const sProto = Reflect.getPrototypeOf(__shady);
      const symb = Symbol('__shady');
      const symbKeys = ['root', 'firstChild', 'lastChild', 'parentNode', 'nextSibling', 'previousSibling'];
      Object.defineProperty(sProto, key, {
        get() {
          if(!this[wk]) this[wk] = mWeakRef(this);
          shadys.add(this[wk]);
          return kRef(this[symb]);
        },
        set(nv) {
          if(!this[wk]) this[wk] = mWeakRef(this);
          shadys.add(this[wk]);
          if (typeof (nv || 0) === 'object') {
            if (!nv[wk]) nv[wk] = mWeakRef(nv);
            this[symb] = nv[wk];
          } else {
            this[symb] = nv;
          }
          return true;
        },
        enumerable: false,
        configurable: true
      });
      shadyKey = key;
      console.log('[yt-js-engine-tamer] shadyKey', key);

      let shadyKeyCached = new Set();
      const fixLastShady = () => {
        const shady = lastShady;
        for (const key of Object.keys(shady)) {
          if (shadyKeyCached.has(key)) continue;
          shadyKeyCached.add(key);
          if ((typeof shady[key] === 'object') && !(shady[key] || 0).deref) {
            if (!shadyKeyX && shady[key] === shady.root) {
              shadyKeyX = key;
              const sProto = Reflect.getPrototypeOf(shady);
              const symb = Symbol();
              Object.defineProperty(sProto, shadyKeyX, {
                get() {
                  return kRef(this[symb])
                },
                set(nv) {
                  if (typeof (nv || 0) === 'object') {
                    nv = kRef(nv);
                    if (!nv[wk]) nv[wk] = mWeakRef(nv);
                    this[symb] = nv[wk];
                  } else {
                    this[symb] = nv;
                  }
                  return true;
                },
                enumerable: false,
                configurable: true,
              });
              delete shady[key];
              shady[key] = shady.root;
            };
            // console.log(12883, shady[key], key);
            // assignedNodes, assignedSlot, ja, K, childNodes, ... (keep strong ref)
          }
        }
      }
      let lastShady = null;

      symbKeys.forEach(key => {
        const symb = Symbol(key);

        Object.defineProperty(sProto, key, {
          get() {
            if (this !== lastShady && lastShady) fixLastShady();
            lastShady = this;
            return kRef(this[symb]);
          },
          set(nv) {
            if (this !== lastShady && lastShady) fixLastShady();
            lastShady = this;
            if (typeof (nv || 0) === 'object') {
              nv = kRef(nv);
              if (!nv[wk]) nv[wk] = mWeakRef(nv);
              this[symb] = nv[wk];
            } else {
              this[symb] = nv;
            }
            return true;
          },
          enumerable: false,
          configurable: true
        });

      });

    }


    

  }

  const stampedNodes = new Map();
  stampedNodes.set = stampedNodes.setOriginal || stampedNodes.set;
  const stampedFragment = new Map();
  stampedFragment.set = stampedFragment.setOriginal || stampedFragment.set;
  const stampedNodesFinalizer = new FinalizationRegistry_(eid => stampedNodes.delete(eid));
  const stampedFragmentFinalizer = new FinalizationRegistry_(fid => stampedFragment.delete(fid));


  class WeakNodeC extends Node {
    constructor() {
    }
    addEventListener(type, listener, option = void 0) {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      return node.addEventListener(type, listener, option);
    }
    removeEventListener(type, listener, option = void 0) {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      return node.removeEventListener(type, listener, option);
    }
    getNode592177() {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      return node;
    }

    set __dataHost(nv) {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      node.__dataHost = nv;
      return true;
    }
    get __dataHost() {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      return node.__dataHost;
    }

    set __dataCompoundStorage(nv) {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      node.__dataCompoundStorage = nv;
      return true;
    }
    get __dataCompoundStorage() {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      return node.__dataCompoundStorage;
    }

    set __shady_className(nv) {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      node.__shady_className = nv;
      // debugger;
      return true;
    }
    get __shady_className() {
      const nodeWr = stampedNodes.get(this.eid);
      const node = kRef(nodeWr);
      if (!node) return;
      return node.__shady_className;
    }
  }

  /*
   * Tracks the synchronous template-reuse notification pulse.
   * 0 = normal Polymer processing
   * 1 = deliberate reset: notifyPath(as, {})
   * 2 = restore:          notifyPath(as, m_)
   */
  const TEMPLATE_REUSE_NOTIFY_RESET322 = 1;
  const TEMPLATE_REUSE_NOTIFY_RESTORE322 = 2;
  let templateReuseNotifyPhase322 = 0;

  if (FIX_TEMPLATE_BINDING) {
    const templateMap = new Map(); /* !!!!!! CAUTION FOR MEMORY LEAKAGE !!!!!!! */
    templateMap.set = templateMap.setOriginal || templateMap.set;
    // const parsedTemplate = new Map();


    const it0 = Date.now() - 80000000000;
    const genId = () => `${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}_${(Date.now() - it0).toString(36)}`;


    /*
    

        M.prototype._bindTemplate = function(N, R) {
            var X = this.constructor._parseTemplate(N)
              , A = this.__preBoundTemplateInfo == X;
            if (!A)
                for (var l in X.propertyEffects)
                    this._createPropertyAccessor(l);
            R ? (X = Object.create(X),
            X.wasPreBound = A,
            this.__templateInfo ? (N = N._parentTemplateInfo || this.__templateInfo,
            R = N.lastChild,
            X.parent = N,
            N.lastChild = X,
            (X.previousSibling = R) ? R.nextSibling = X : N.firstChild = X) : this.__templateInfo = X) : this.__preBoundTemplateInfo = X;
            return X
        }
        ;
    */

    /*
        ** this.constructor._parseTemplate **
          d._parseTemplate = function(N, R) {
              if (!N._templateInfo) {
                  var X = N._templateInfo = {};
                  X.nodeInfoList = [];
                  X.nestedTemplate = !!R;
                  X.stripWhiteSpace = R && R.stripWhiteSpace || N.hasAttribute && N.hasAttribute("strip-whitespace");
                  this._parseTemplateContent(N, X, {
                      parent: null
                  })
              }
              return N._templateInfo
          }

    */


    const exceptionTriggered = new Set();
    const gxx = (window.gxxC572 || (window.gxxC572 = new Set()));

    // let initied1 = false;
    // let _parseTemplateByPass = false;
    const setup1 = (qxx) => {
      // if(initied1) return;
      // initied1 = true;
      const proto = qxx;
      const constructor = proto.constructor;
      const _bindTemplate = proto._bindTemplate;
      // console.log(12883, proto, constructor)


      const _parseTemplate = constructor._parseTemplate;
      if (typeof _parseTemplate === 'function' && _parseTemplate.length === 2 && !constructor._parseTemplate322) {

        FIX_TEMPLATE_BINDING_SHOW_MESSAGE && console.log('Hack00: _parseTemplate', _parseTemplate);
        constructor._parseTemplate322 = _parseTemplate;
        const parsedResults = new WeakMap();

        const _templateInfoPd = {
          get() {
            if (!this || !this[wk]) return undefined;
            const r = parsedResults.get(this[wk]);
            return r;
          },
          set(nv) {
            delete this._templateInfo;
            this._templateInfo = nv;
            console.warn('_templateInfoPd set');
            return true;
          },
          enumerable: true,
          configurable: true
        };
        constructor._parseTemplate = function (N, R) {
          if (!N) return reflectApply(_parseTemplate, this, [N, R]);
          if (!N[wk]) N[wk] = mWeakRef(N);
          let r = parsedResults.get(N[wk]);
          if (r) return r;
          r = reflectApply(_parseTemplate, this, [N, R]);
          if (r && !parsedResults.has(N[wk])) {
            parsedResults.set(N[wk], r);
            r.iAm68 = '_templateInfo';
            N.iHave68 = '_templateInfo';
            if (N._templateInfo && N._templateInfo === r) {
              delete N._templateInfo;
              if (!N._templateInfo) {
                Object.defineProperty(N, '_templateInfo', _templateInfoPd);
              }
            }
          }
          return r;
        }
      }
      if (typeof _bindTemplate === 'function' && _bindTemplate.length === 2 && !proto._bindTemplate322) {

        FIX_TEMPLATE_BINDING_SHOW_MESSAGE && console.log('Hack00: _bindTemplate', _bindTemplate);
        proto._bindTemplate322 = _bindTemplate;
        proto._bindTemplate = function (N, R) {
          // R = boolean true or undefined
          // N = template elemenet
          let M = N;
          if (typeof (N || 0) === 'object' && N instanceof HTMLTemplateElement && (N.content || 0).nodeType === 11) {
            let componentIs = '';
            try {
              componentIs = this ? this.is : '';
            } catch (e) { }
            if (typeof (componentIs || 0) === 'string') {
              if (!templateMap.has(componentIs)) {
                templateMap.set(componentIs, N);
              } else {
                M = templateMap.get(componentIs);
              }
            }
          }
          let r_ = null;
          // Promise.resolve(N).then((N) => {
          //   console.log(3488,N.templateInfo, N.templateInfo === r_);
          // })
          const r = reflectApply(_bindTemplate, this, [M, R]);
          r_ = r;
          return r;
        }
      }

      const _runEffectsForTemplate = proto._runEffectsForTemplate;
      if (typeof _runEffectsForTemplate === 'function' && _runEffectsForTemplate.length === 4 && !proto._runEffectsForTemplate322) {
        proto._runEffectsForTemplate322 = _runEffectsForTemplate;

        // note: fastDomIf does not work well with runEffects ... 
        // so no runEffects actaully?
        const runner = (Tw, Nw, Rw, Xw, Aw) => {

          try {


            // console.log(988003)
            const T = kRef(Tw); // this
            const N = kRef(Nw); // __templateInfo
            const X = kRef(Xw); // temp Data ?
            const A = kRef(Aw); // boolean ?
            if (typeof (X || 0) === 'object') gxx.delete(X);
            if (typeof (A || 0) === 'object') gxx.delete(A);
            if (!T || !N) return;

            // console.log(988004)
            const R = kRef(Rw); // __data

            // console.log(988005)
            const nodeList_ = N.nodeList;

            // console.log(988006, nodeList_)
            const nodeList = nodeList_ ? nodeList_.map(e => toActualNode(e)) : nodeList_;

            // console.log(988007, nodeList)

            const Nx = {
              propertyEffects: N.propertyEffects,
              nodeList: nodeList,
              firstChild: kRef(N.firstChild)
            };

            // if (kRef(N.firstChild)) {
            //   console.log(977001, Nx)
            // }

            // console.log(988009, Nx, R, X, A)


            {


              const o = Nx;
              const { propertyEffects, nodeList, firstChild } = o;
              if (propertyEffects && nodeList && nodeList.length >= 0) {
                const keys = Reflect.ownKeys(propertyEffects);
                for (const effectKey of keys) {
                  const propertyEffectArr = propertyEffects[effectKey];
                  for (let i = propertyEffectArr.length - 1; i >= 0; i--) {
                    const propertyEffect = propertyEffectArr[i];
                    const info = (propertyEffect || 0).info;
                    if (info && typeof info.index === 'number' && !nodeList[info.index]) {
                      propertyEffectArr.splice(i, 1);
                    }
                  }
                }
              }

            }


            // console.log({T, Nx, R, X , A })

            // console.log(1737001, T)
            // console.log(1737002, Nx)

            // console.log(1737003, R)
            // console.log(1737004, X)
            // console.log(1737005, A)

            const hostElement = T.hostElement;
            const pChildren = (MEMORY_RELEASE_NF00 && hostElement instanceof Node && hostElement.isConnected === true) ? [...hostElement.childNodes] : null;
            renderPathMake(pChildren);

            try {
              reflectApply(_runEffectsForTemplate, T, [Nx, R, X, A]);

            } catch (err) {
              // debugger;
              const stack = (err || 0).stack || `${err}`;

              /*
               * Phase 1 intentionally exposes {} so Polymer/YouTube observes
               * an actual invalidated state. Computed getters may therefore
               * dereference missing data during that synthetic state.
               *
               * Ignore TypeError from the reset pulse only. Do not add its
               * stack to exceptionTriggered: if the same failure also occurs
               * after restoring m_, phase 2 must still report it.
               */
              const isTemplateReuseResetTypeError =
                templateReuseNotifyPhase322 === TEMPLATE_REUSE_NOTIFY_RESET322 &&
                (err instanceof TypeError || (err || 0).name === 'TypeError');

              if (!isTemplateReuseResetTypeError && !exceptionTriggered.has(stack)) {
                exceptionTriggered.add(stack);

                const phaseSuffix =
                  templateReuseNotifyPhase322 === TEMPLATE_REUSE_NOTIFY_RESET322 ? ' [template-reuse reset]'
                    : templateReuseNotifyPhase322 === TEMPLATE_REUSE_NOTIFY_RESTORE322 ? ' [template-reuse restore]'
                      : '';

                console.warn(
                  `[yt-js-engine-tamer] _runEffectsForTemplate EXCEPTION${phaseSuffix}\n\n`,
                  err
                );
              }
            }

            (pChildren || 0).length >= 1 && Promise.resolve(pChildren).then((pChildren) => {
              for (const node of pChildren) {
                if (node.parentNode !== hostElement && node.__weakNodeCId57__) {
                  _removedElements.addNode(node); // rn54001b
                }
                // if (node.isConnected === false) {
                //   let tNode = node;
                //   let pNode;
                //   while ((pNode = tNode.parentNode) && pNode.nodeType >= 1) {
                //     tNode = pNode;
                //   }
                //   // _removedElements.addNode(tNode); // rn54001
                // }
              }
              pChildren.length = 0;
              pChildren = null;
            });


          } catch (err) {
            // debugger;
            // const stack = err.stack;
            // if (!exceptionTriggered.has(stack)) {
            // exceptionTriggered.add(stack);
            // console.warn(`[yt-js-engine-tamer] _runEffectsForTemplate EXCEPTION`, err);
            console.error(err);
            // }
          }

        };


        proto._runEffectsForTemplate = function (N, R, X, A) {

          // console.log(988001)
          /*
           N {wasPreBound: true, nodeList: Array(23)}

           R  {showInput: false, narrow: false, menuStrings: {…}, pageDarkTheme: true, theater: false, …}
           X {showInput: undefined, narrow: undefined, menuStrings: undefined, pageDarkTheme: undefined, theater: undefined, …}
           A  false
           */

          const Nw = (!N || typeof N !== 'object') ? N : (N[wk] || (N[wk] = mWeakRef(N))); // __templateInfo
          const Xw = (!X || typeof X !== 'object') ? X : (X[wk] || (X[wk] = mWeakRef(X)));

          const Rw = (!R || typeof R !== 'object') ? R : (R[wk] || (R[wk] = mWeakRef(R))); // __data
          const Aw = (!A || typeof A !== 'object') ? A : (A[wk] || (A[wk] = mWeakRef(A)));

          if (typeof (X || 0) === 'object') gxx.add(X);
          if (typeof (A || 0) === 'object') gxx.add(A);

          const Tw = (!this || typeof this !== 'object') ? this : (this[wk] || (this[wk] = mWeakRef(this)));


          if (N.runEffects) {
            N.runEffects(() => {
              runner(Tw, Nw, Rw, Xw, Aw);
            }, R, A);
          } else {
            runner(Tw, Nw, Rw, Xw, Aw);
          }

          // console.log(988002)

          // const N_ = 

          // var l = this
          //   , k = function (T, W) {
          //     XK(l, N.propertyEffects, T, X, W, N.nodeList);
          //     for (var w = N.firstChild; w; w = w.nextSibling)
          //       l._runEffectsForTemplate(w, T, X, W)
          //   };
          // N.runEffects ? N.runEffects(k, R, A) : k(R, A)
        }

      }


      const _registerHost = proto._registerHost;
      if (_registerHost && !proto._registerHost322 && _registerHost.length === 0) {
        proto._registerHost322 = _registerHost;
        const map = new WeakMap();
        map.set = map.setOriginal || map.set;
        proto._registerHost = function () {
          if (!map.has(this)) {
            map.set(this, (this.__dataHost || null));
            Object.defineProperty(this, '__dataHost', {
              get() {
                return kRef(map.get(this)) || null
              },
              set(nv) {
                const w = kRef(nv);
                if (!w) {
                  map.set(this, null);
                } else {
                  if (!w[wk]) w[wk] = mWeakRef(w);
                  let byPass = false;
                  if (this.is === 'ytd-masthead') byPass = true;
                  if (byPass) {
                    map.set(this, w);
                  } else {
                    map.set(this, w[wk]);
                  }
                }
                return true;
              },
              enumerable: true,
              configurable: true
            });
          }
          let previousDataHost = this.__dataHost;
          renderPathMake(previousDataHost)
          let r = reflectApply(_registerHost, this, []);
          let currentDataHost = this.__dataHost;
          if (currentDataHost !== previousDataHost) { // future use only
            if (previousDataHost && previousDataHost.nodeType >= 1 && previousDataHost.isConnected === false) {
              _removedElements.addNode(previousDataHost); // rn54002
            }
          }
          return r;
        }
      }

    }
    globalSetup('_removeBoundDom', setup1);


    /*

        M.prototype._stampTemplate = function(N, R) {
            R = R || this._bindTemplate(N, !0);
            aU.push(this);
            N = d.prototype._stampTemplate.call(this, N, R);
            aU.pop();
            R.nodeList = N.nodeList;
            if (!R.wasPreBound)
                for (var X = R.childNodes = [], A = N.firstChild; A; A = A.nextSibling)
                    X.push(A);
            N.templateInfo = R;
            X = R.nodeList;
            A = R.nodeInfoList;
            if (A.length)
                for (var l = 0; l < A.length; l++) {
                    var k = X[l]
                      , T = A[l].bindings;
                    if (T)
                        for (var W = 0; W < T.length; W++) {
                            var w = T[W]
                              , p = k
                              , h = w;
                            if (h.isCompound) {
                                for (var I = p.__dataCompoundStorage || (p.__dataCompoundStorage = {}), O = h.parts, y = Array(O.length), c = 0; c < O.length; c++)
                                    y[c] = O[c].literal;
                                O = h.target;
                                I[O] = y;
                                h.literal && h.kind == "property" && (O === "className" && (p = (0,
                                _.FK)(p)),
                                p[O] = h.literal)
                            }
                            gM2(k, this, w)
                        }
                    k.__dataHost = this
                }
            this.__dataClientsReady && (this._runEffectsForTemplate(R, this.__data, null, !1),
            this._flushClients());
            return N
        }
        ;

    */

    // WeakNodeC created since the last check; released after the check
    const wnc = new Set();
    const wncKeys = new Set();

    const __listWeakNodeC__ = window.__listWeakNodeC__ = () => {
      __listWeakNodeC0__();
      return [...wncKeys].sort();
    }

    const __listWeakNodeC0__ = () => {
      for (const nodeC of wnc) {
        for (const k of Object.getOwnPropertyNames(nodeC)) {
          wncKeys.add(k)
        }
      }
      wnc.clear();
      return wncKeys;
    }

    setInterval(() => {
      if (wnc.size > 0 && __listWeakNodeC0__().size !== 1) console.warn(`[yt-js-engine-tamer] WARNING 0xF04E: ${__listWeakNodeC__()}`);
    }, 400);


    const dollarStore = new Map();

    const makeDollarClass = (idsJoined, ids) => {
      const $ = class {};
      const a = $.prototype;
      ids.forEach(id => {
        const p = `## ${id}`;
        Object.defineProperty(a, id, {
          get() {
            return kRef(this[p]);
          },
          set(nv) {
            if (nv instanceof Node) {
              if (!nv[wk]) nv[wk] = mWeakRef(nv);
              this[p] = nv[wk];
            } else {
              this[p] = nv;
            }
            return true;
          },
          enumerable: true,
          configurable: true
        });
      });
      a.__w646__ = true;
      dollarStore.set(idsJoined, $);
      return $;
    }

    // let initied2 = false;
    const setup2 = (qxx) => {
      // if(initied2) return;
      // initied2 = true;
      const proto = qxx;
      // const constructor = proto.constructor;
      const _stampTemplate = proto._stampTemplate;
      // console.log(12883, proto, constructor)
      if (typeof _stampTemplate === 'function' && _stampTemplate.length === 2 && !proto._stampTemplate374) {
        proto._stampTemplate374 = _stampTemplate;
        proto._stampTemplate = function (N, R) {

          if (!shadyInited) setupShady();

          let e__ = null;
          try {
            // R = boolean true or binded template
            // N = template elemenet
            let M = N;
            let r_ = null;
            const r = reflectApply(_stampTemplate, this, [M, R]); // return the fragment created with nodeList
            r_ = r;
            // if (r && r.host) {
            //   console.log(2883, R.host)
            // }
            if (r && r.$ && !r.$.__w646__) {
              const $ = r.$;
              const ids = Object.getOwnPropertyNames($)
              const idsJoined = ids.join(' ');
              const C = dollarStore.get(idsJoined) || makeDollarClass(idsJoined, ids);
              const objVals = { ...$ };
              Reflect.setPrototypeOf($, C.prototype);
              for (const id of ids) {
                delete $[id];
                $[id] = objVals[id];
              }
            }
            if (r && r.nodeType === 11 && !r.__fragId57__) {

              const fid = genId();

              r.__fragId57__ = fid;
              if (!r[wk]) r[wk] = mWeakRef(r);
              stampedFragment.set(fid, r[wk]);
              stampedFragmentFinalizer.register(r, fid);

              if (r.nodeList) {
                const nl = r.nodeList;
                nl.__belongFragId57__ = fid;
                for (let i = 0, l = nl.length; i < l; i++) {
                  const t = nl[i];
                  if (t && t.nodeType >= 1 && !(t instanceof ShadowRoot)) {
                    if (!t[wk]) t[wk] = mWeakRef(t);
                    const eid = `${fid}::${i}`;
                    const wn = Object.create(WeakNodeC.prototype);
                    wn.eid = eid;
                    wnc.add(wn);
                    nl[i] = wn;
                    // we believe the stampedNodes shall be attached to the document DomTree
                    stampedNodes.set(eid, t[wk]);
                    stampedNodesFinalizer.register(t, eid);
                    t.__weakNodeCId57__ = eid;
                  } else {
                    if (t instanceof ShadowRoot) {
                      console.warn('[yt-js-engine-tamer]', 'ShadowRoot in _stampTemplate');
                    }
                  }
                }
              }

            }

            return r;
          } catch (e) { console.error(e); e__ = e; }
          throw e__;

        }
      }
    }

    globalSetup('_addMethodEventListenerToNode', setup2);

  }


  if (FIX_FRAGEMENT_HOST && !DocumentFragment.prototype.host577) {
    const proto = DocumentFragment.prototype;
    const patchChecked = new WeakSet();

    Object.defineProperty(proto, 'host577', { value: true });

    const finalizer = new FinalizationRegistry_(ref => {
      const frag = kRef(ref);
      if (!frag || frag.hostCleared55) return;
      frag.hostCleared55 = true;

      for (const p of Reflect.ownKeys(frag)) {
        const v = frag[p];
        if (v && typeof v === 'object') {
          frag[p] = null;
          if (typeof v.length === 'number') v.length = 0;
        }
      }
    });

    const setupProps = p => {
      if (!p || patchChecked.has(p)) return;
      patchChecked.add(p);

      for (const k of ['ownerDocument', 'baseURI', 'isConnected']) {
        const a = Object.getOwnPropertyDescriptor(p, k) || 0;
        const b = Object.getOwnPropertyDescriptor(Node.prototype, k) || 0;

        if (a.get && b.get && a.configurable) {
          Object.defineProperty(p, k, {
            configurable: true,
            enumerable: a.enumerable,
            get() {
              return reflectApply(this.host ? a.get : b.get, this, []);
            }
          });
        }
      }
    };

    Object.defineProperty(proto, 'host', {
      get() {
        const host = kRef(this.host677);
        if (host) setupProps(Reflect.getPrototypeOf(this));
        return host;
      },
      set(host) {
        host = kRef(host);
        finalizer.unregister(this);

        if ((host || 0).nodeType === 1) {
          this.host677 = host[wk] = (host[wk] || mWeakRef(host));
          finalizer.register(host, mWeakRef(this), this);
        } else {
          this.host677 = host;
        }
        return true;
      },
      enumerable: true,
      configurable: true
    });
  }


  if (XFlag) {

    // the classes for dom-if & dom-repeat are created per element and refer to that element
    const cMap = new WeakSet();
    const yMap = new WeakSet();
    const ydMap = new WeakSet();

    window.yMap = yMap;
    window.cMap = cMap;
    window.ydMap = ydMap;

    const constructAts = new Set();
    constructAts.add = constructAts.addOriginal || constructAts.add;
    window.constructAts = constructAts;

    const kMap = new WeakMap();

    const kRefProp = (wr, prop)=>{
      let o = kRef(wr);
      return o ? o[prop] : null;
    }

    const wrObj = (objRef, props) => {
      let wr = mWeakRef(objRef);
      if (wr === objRef || !props || !props.length) return wr;
      let properties = {};
      props.forEach(k => {
        properties[k] = {
          get() {
            return kRefProp(this, k)
          },
          enumerable: false,
          configurable: true
        };
      });
      Object.defineProperties(wr, properties);
      return wr;
    }

    const sProtos = {};

    let unloadCallbackHost = null;
    const weakUnloadCallbacks = new WeakSet();

    const lazyListScrollKeys = new WeakMap();

    const fixLazyListScroll = (cProto) => {
      // YouTube: deepLazyListObserver_() { ... this.renderElementsOutsideVisibleArea_ = new Mv(2, "eocs"), D5d(window, "scroll", () => this.renderDeferredElements()) }
      // cancelPendingTasks_() sets renderElementsOutsideVisibleArea_ to null, then the "once" listener has nothing to do. But it is not removed.
      const { deepLazyListObserver_, cancelPendingTasks_ } = cProto;
      cProto.deepLazyListObserver_ = function () {
        const counter = window.ytEventsEventsCounter;
        const before = (counter || 0).count;
        const pending = this.renderElementsOutsideVisibleArea_;
        const r = reflectApply(deepLazyListObserver_, this, arguments);
        if (before >= 0 && !pending && this.renderElementsOutsideVisibleArea_) {
          const listeners = window.ytEventsEventsListeners || 0;
          for (let i = before + 1; i <= counter.count; i++) {
            const entry = listeners[i];
            if (entry && entry[0] === window && entry[1] === 'scroll') {
              lazyListScrollKeys.set(this, i);
              break;
            }
          }
        }
        return r;
      };
      cProto.cancelPendingTasks_ = function () {
        const r = reflectApply(cancelPendingTasks_, this, arguments);
        const key = lazyListScrollKeys.get(this);
        if (key && !this.renderElementsOutsideVisibleArea_) {
          lazyListScrollKeys.delete(this);
          const listeners = window.ytEventsEventsListeners || 0;
          const entry = listeners[key];
          if (entry) {
            // [target, type, handler, wrapped handler, options]
            window.removeEventListener('scroll', entry[3], !!(entry[4] || 0).capture);
            delete listeners[key];
          }
        }
        return r;
      };
    };

    const fixUnloadPlugins = (plugins) => {
      // YouTube: ready() { Q8Y(() => { this.isAttached && ... }) }; Q8Y -> plugins.push({ document_disposed: { callback } })
      // It is never uninstalled. Let the component own its callback.
      Object.defineProperty(plugins, 'push', {
        value: function (plugin) {
          const host = unloadCallbackHost;
          const disposed = (plugin || 0).document_disposed || 0;
          const callback = disposed.callback;
          if (host && typeof callback === 'function' && !weakUnloadCallbacks.has(callback)) {
            const wr = mWeakRef(host);
            const callbacks = new WeakMap([[host, callback]]);
            disposed.callback = function () {
              const host = kRef(wr);
              if (host) return reflectApply(callbacks.get(host), this, arguments);
            };
            weakUnloadCallbacks.add(disposed.callback);
          }
          return reflectApply(Array.prototype.push, this, arguments);
        },
        writable: true, enumerable: false, configurable: true
      });
    };

    const fixUnloadCallback = (cProto) => {
      const ready = cProto.ready;
      cProto.ready = function () {
        const previousHost = unloadCallbackHost;
        unloadCallbackHost = this;
        const push = Array.prototype.push;
        const findPlugins = !fixUnloadCallback.done;
        if (findPlugins) {
          Array.prototype.push = function (plugin) {
            if (((plugin || 0).document_disposed || 0).callback && !Object.hasOwn(this, 'push')) {
              fixUnloadCallback.done = true;
              fixUnloadPlugins(this);
              return this.push(plugin);
            }
            return reflectApply(push, this, arguments);
          };
        }
        try {
          return reflectApply(ready, this, arguments);
        } finally {
          if (findPlugins) Array.prototype.push = push;
          unloadCallbackHost = previousHost;
        }
      };
    };

    class WeakHandlers {
      // same usage as Map<Element, Map>, without keeping the elements
      constructor(entries) {
        this.map = new WeakMap();
        this.refs = new Set();
        this.registry = new FinalizationRegistry((ref) => this.refs.delete(ref));
        for (const [element, value] of entries) this.set(element, value);
      }
      get(element) {
        return (this.map.get(element) || 0).value;
      }
      has(element) {
        return this.map.has(element);
      }
      set(element, value) {
        const entry = this.map.get(element);
        if (entry) {
          entry.value = value;
        } else {
          const ref = new WeakRef(element);
          this.map.set(element, { ref, value });
          this.refs.add(ref);
          this.registry.register(element, ref, ref);
        }
        return this;
      }
      delete(element) {
        const entry = this.map.get(element);
        if (!entry) return false;
        this.refs.delete(entry.ref);
        this.registry.unregister(entry.ref);
        return this.map.delete(element);
      }
      clear() {
        for (const [element] of this) this.delete(element);
      }
      *[Symbol.iterator]() {
        for (const ref of this.refs) {
          const element = ref.deref();
          if (element) yield [element, this.map.get(element).value];
        }
      }
    }

    const fixVisibilityHandlers = (cProto) => {
      const configureVisibilityObserver = cProto.configureVisibilityObserver_;
      if (configureVisibilityObserver.weakHandlers) return;
      const f = cProto.configureVisibilityObserver_ = function () {
        const observer = this.visibilityObserver;
        const handlers = (observer || 0).handlers;
        if (handlers instanceof Map && typeof observer.handleObserveEvent === 'function') observer.handlers = new WeakHandlers(handlers);
        return reflectApply(configureVisibilityObserver, this, arguments);
      };
      f.weakHandlers = true;
    };

    const setupCProto = function (cProto) {

      if(cProto === Object.prototype) return;

      if (!kMap.get(cProto)) kMap.set(cProto, `protoKey0_${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}_${Date.now()}`);
      cProto[kMap.get(cProto)] = true;
      // debugger;

      if (FIX_LAST_HOST_ELEMENT_LEAKAGE) {
        // YouTube: (h) => { h && (e.prototype.hostElement = h); var H = new e; H.root = H; H.hostElement = h; return H }
        // The value on the prototype is only for the constructor.
        const pd = Object.getOwnPropertyDescriptor(cProto, 'hostElement');
        if (pd && pd.value instanceof Node && pd.configurable && cProto.constructor.prototype === cProto) {
          let wr = mWeakRef(pd.value);
          Object.defineProperty(cProto, 'hostElement', {
            get() {
              return kRef(wr);
            },
            set(nv) {
              if (this === cProto) {
                wr = nv ? mWeakRef(nv) : null;
              } else {
                Object.defineProperty(this, 'hostElement', { value: nv, writable: true, enumerable: true, configurable: true });
              }
              return true;
            },
            enumerable: true,
            configurable: true
          });
        }
      }

      if (FIX_UNLOAD_CALLBACK_LEAKAGE) {
        const is = (Object.getOwnPropertyDescriptor(cProto, 'is') || 0).value; // the getter of some prototypes throws error
        if (typeof is === 'string' && is.includes('-ad-') && typeof cProto.ready === 'function') fixUnloadCallback(cProto);
      }

      if (FIX_LAZY_LIST_SCROLL_LEAKAGE && typeof cProto.deepLazyListObserver_ === 'function' && typeof cProto.cancelPendingTasks_ === 'function') fixLazyListScroll(cProto);

      if (FIX_VISIBILITY_HANDLERS_LEAKAGE && typeof cProto.configureVisibilityObserver_ === 'function') fixVisibilityHandlers(cProto);

      if (FIX_SHADY_METHODS && cProto.appendChild && cProto.cloneNode && cProto.contains && cProto.getRootNode && cProto.insertBefore && cProto.querySelector && cProto.querySelectorAll && cProto.removeAttribute && cProto.removeChild && cProto.replaceChild && cProto.setAttribute && cProto.is === undefined && !(cProto instanceof Node)) {
        if (!cProto.krmv757) {
          cProto.krmv757 = true;
          // const props = Object.entries(Object.getOwnPropertyDescriptors(cProto)).filter(a => {
          //   const e = a[1];
          //   return typeof e.value === 'function' && e.writable === true && e.enumerable === true && e.configurable === true
          // });
          // const keys = props.map(a => a[0]);
          const keys = ['querySelector', 'querySelectorAll'];
          keys.forEach(key => {
            if (!(key in HTMLTitleElement.prototype)) return;
            const bey = `${key}588`;
            cProto[bey] = cProto[key];
            const isDomChange = key === 'appendChild' || key === 'insertBefore' || key === 'removeChild' || key === 'replaceChild';
            cProto[key] = function () {
              const p = ((this || 0).root || 0).node;
              if (!isDomChange && (p instanceof Element) && p.nodeType === 1) {
                return p[key](...arguments);
              } else {
                return this[bey](...arguments);
              }
            }
          });
        }
      }

      const constructAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];
      constructAts.add(constructAt)

      if (MemoryFix_Flag002 & 32) {
        if (!cProto.dk322 && (cProto.__attachInstance || cProto.__detachInstance)) {
          fixDetachFn(cProto);
        }
      }

      if (MemoryFix_Flag002 & 2) {
        if (cProto._setPendingProperty && !cProto.__setPropDX38__) {
          cProto.__setPropDX38__ = true;

          if (cProto._setPendingProperty.length === 3) {
            cProto._setPendingProperty.bind = sProtos._setPendingProperty$bind || (sProtos._setPendingProperty$bind = function (obj, ...args) {
              let wobj = obj[wk] || (obj[wk] = mWeakRef(obj));
              return () => {
                const obj = kRef(wobj);
                let u = reflectApply(this, obj, args);
                args.length = 0;
                wobj = null;
                return u;
              };
            });
          }

        }
      }


      const cProtoConstructor = cProto.constructor;

      if (MemoryFix_Flag002 & 8) {
        if (cProtoConstructor._parseBindings && !cProtoConstructor.__parseBindingsDX38__) {
          cProtoConstructor.__parseBindingsDX38__ = true;

          ydMap.add(cProtoConstructor);

          if (cProtoConstructor._parseBindings.length === 2) {

            cProtoConstructor._parseBindings3858 = cProtoConstructor._parseBindings;

            cProtoConstructor._parseBindings = sProtos._parseBindings || (sProtos._parseBindings = function (c, d) {
              let p = this._parseBindings3858(c, d);
              this.__bindingsArrs__ = this.__bindingsArrs__ || [];
              if (p) this.__bindingsArrs__.push(p);
              return p;
            });

          }
        }
      }

      /*
      
          a.prototype._initializeProperties = function() {
              if (Em && this.hasAttribute("disable-upgrade"))
                  this.__isUpgradeDisabled = !0;
              else {
                  var e = Object.getPrototypeOf(this);
                  e.hasOwnProperty("__hasRegisterFinished") || (this._registered(),
                  e.__hasRegisterFinished = !0);
                  b.prototype._initializeProperties.call(this);
                  this.root = this;
                  this.created();
                  fpb && !this._legacyForceObservedAttributes && (this.hasAttributes() ? this._takeAttributes() : this.parentNode || (this.__needsAttributesAtConnected = !0));
                  this._applyListeners()
              }
          }
      
      */
      /*
      
          bOa = function(a, b, c) {
              var d = bya(a.prototype, $Na, a.prototype.behaviors);
              d.prototype.is = b;
              d.prototype.localName = b;
              c && aOa(d, c);
              return function(e) {
                  e && (d.prototype.hostElement = e);
                  var g = new d;
                  g.root = g;
                  g.hostElement = e;
                  return g
              }
          }
      
      */


    }
    const symDH = Symbol();

    const wfStore = new WeakMap();

    const wrapF = function (f, key) {
      if (wfStore.get(f)) return wfStore.get(f);

      let g = function () {
        const o = kRef(this);
        if (!o) return;
        // const cnt = insp(o);
        // if (cnt === o) return;
        // if (!('ready' in cnt)) return;
        return reflectApply(f, o, arguments);
      };
      g.key38 = key;
      g.originalFunc38 = f;
      g.__wrapF84__ = true;
      wfStore.set(f, g);
      wfStore.set(g, g);
      return g;
    };

    if (MemoryFix_Flag002 & 16) {
      ['_createPropertyAccessor', '_addPropertyToAttributeMap', '_definePropertyAccessor', 'ready', '_initializeProperties', '_initializeInstanceProperties', '_setProperty', '_getProperty', '_setPendingProperty', '_isPropertyPending', '_invalidateProperties', '_enableProperties', '_flushProperties', '_shouldPropertiesChange', '_propertiesChanged', '_shouldPropertyChange', 'attributeChangedCallback', '_attributeToProperty', '_propertyToAttribute', '_valueToNodeAttribute', '_serializeValue', '_deserializeValue'].forEach(key => {

        Object.defineProperty(Node.prototype, key, {
          get() {
            return this[`__a0939${key}__`];
          },
          set(nv) {
            if (typeof nv !== 'function') return;
            const g = (nv.__wrapF84__) ? nv : wrapF(nv, key);
            this[`__a0939${key}__`] = g;
            return true;
          }
        });


      });
    }



    // const wm = new WeakMap();

    const fixDetachFn = (tpProto) => { // & 32

      if (tpProto.dk322) return;
      tpProto.dk322 = true;

      window.__fixTemplateReuse1058__ = true;


      tpProto.__ensureTemplatized994 = tpProto.__ensureTemplatized;
      if (typeof tpProto.__ensureTemplatized994 === 'function' && tpProto.__ensureTemplatized994.length === 0) {
        tpProto.__ensureTemplatized = function () {
          // console.log(18470001)
          return this.__ensureTemplatized994();
        }
      }


      tpProto.__updateInstances994 = tpProto.__updateInstances;
      if (typeof tpProto.__updateInstances994 === 'function' && tpProto.__updateInstances994.length === 3) {
        let bypass = false;
        tpProto.__updateInstances = function (a, b, c) {

          // const a_ = [...a];
          if (!bypass && a === this.items && (a || 0).length >= 1) {

            bypass = true;
            try {
              // console.log(18470002, a, b,c)
              let e;
              for (e = 0; e < b; e++) {
                let g = this.__instances[e]
                  , k = c[e]
                  , m = a[k];
                if (g && typeof (m || 0) === 'object') {
                  // const q = g._shouldPropertyChange;
                  // g._shouldPropertyChange = ()=>true;
                  // g[this.as] = {};
                  // a_[k]=a[k] = m;
                  // g[this.as] = m;

                  // use public interface notifyPath instead of internal interface _setPendingProperty
                  const m_ = a[k] = Object.assign({}, a[k]);

                  /*
                   * Keep the required hard-reset -> real-item sequence.
                   *
                   * The phase marker exists only so _runEffectsForTemplate can
                   * distinguish an expected TypeError caused by the deliberate
                   * {} state from a failure after the real item is restored.
                   */
                  const previousNotifyPhase = templateReuseNotifyPhase322;

                  try {
                    templateReuseNotifyPhase322 = TEMPLATE_REUSE_NOTIFY_RESET322;

                    try {
                      g.notifyPath(this.as, {});
                    } catch (e) { }

                    templateReuseNotifyPhase322 = TEMPLATE_REUSE_NOTIFY_RESTORE322;

                    try {
                      g.notifyPath(this.as, m_);
                    } catch (e) { }

                  } finally {
                    templateReuseNotifyPhase322 = previousNotifyPhase;
                  }

                  // g._setPendingProperty(this.as, {});
                  // g._setPendingProperty(this.as, m);
                  // g._setPendingProperty(this.indexAs, e);
                  // g._setPendingProperty(this.itemsIndexAs, k);
                  // delete g._shouldPropertyChange;
                  // if(g._shouldPropertyChange !== q) g._shouldPropertyChange = q;
                }
              }

            } finally {
              /*
               * Never leave this template-reuse patch permanently bypassed if
               * cloning or notification unexpectedly throws.
               */
              bypass = false;
            }

          }
          const r = this.__updateInstances994(a,b,c);

        //   for (e = 0; e < b; e++) {
        //     let g = this.__instances[e]
        //       , k = c[e]
        //       , m = a_[k];
        //     if(g){
        //       // const q = g._shouldPropertyChange;
        //       // g._shouldPropertyChange = ()=>true;
        //       // g[this.as] = m;
        //       // g._setPendingProperty(this.as, {});
        //       // g._setPendingProperty(this.as, m);
        //       // g._setPendingProperty(this.indexAs, e);
        //       // g._setPendingProperty(this.itemsIndexAs, k);
        //       // delete g._shouldPropertyChange;
        //       // if(g._shouldPropertyChange !== q) g._shouldPropertyChange = q;
        //     } 
        // }

          return r;
        }
      }

      tpProto.__detachInstance994 = tpProto.__detachInstance;
      if (typeof tpProto.__detachInstance994 === 'function' && tpProto.__detachInstance994.length === 1) {
        tpProto.__detachInstance = function (a) {
          const u = this.__instances[a];
          if (u && !u.__keepInstance038__) u.__keepInstance038__ = true;
          const children = (u || 0).children;
          if (children && children.length >= 1) {
            const pp = document.createDocumentFragment();
            for (const s of [...children]) {
              pp.appendChild(s);
            }
          }
          try {
            return this.__detachInstance994(a);
          } catch (e) { }
          return u;
        }
      }

      tpProto.__attachInstance994 = tpProto.__attachInstance;
      if (typeof tpProto.__attachInstance994 === 'function' && tpProto.__attachInstance994.length === 2) {
        tpProto.__attachInstance = function (a, b) {
          const u = this.__instances[a];
          if (u && !u.__keepInstance038__) u.__keepInstance038__ = true;
          if (u && u.root && b) {
            const root = u.root;
            const pp = document.createDocumentFragment();
            pp.appendChild(root);
            root.appendChild(pp);
            const r = this.__attachInstance994(a, b);
            if (!this.__chunkingId) this.__chunkingId = 0.25;
            return r;
          }
        }
      }

    }

    const ytTemplateDomEntry = (tpProto) => {

      console.log('ytTemplateDomEntry triggered')


      const convertToWeakArr = (arr) => {

        if (arr.isWeak) return;

        for (let i = 0, l = arr.length; i < l; i++) {
          const o = arr[i]
          if (o) {
            let p = kRef(o)
            if (!p) arr[i] = null;
            else {
              if (!o[wk]) o[wk] = mWeakRef(o);
              arr[i] = o[wk];
            }
          }
        }
        arr.isWeak = true;

      }

      const convertToNormalArr = (arr) => {

        if (!arr.isWeak) return;

        for (let i = 0, l = arr.length; i < l; i++) {
          const o = arr[i]
          if (o) {
            let p = kRef(o)
            arr[i] = p;
          }
        }
        arr.isWeak = false;

      }

      if (MemoryFix_Flag002 & 256) {
        Object.defineProperty(tpProto, '__instances', {
          get() {
            this.dk322 || fixDetachFn(Reflect.getPrototypeOf(this));
            let arr = this.__instances_actual471__;
            if (arr && arr.isWeak) {
              convertToNormalArr(arr);
              for (let i = arr.length - 1; i >= 0; i--) {
                const t = arr[i];
                if (!t) arr.splice(i, 1);
                else if (!t.__keepInstance038__) t.__keepInstance038__ = true;
              }
              Promise.resolve(arr).then(convertToWeakArr);
            }
            return arr;
          },
          set(nv) {
            this.dk322 || fixDetachFn(Reflect.getPrototypeOf(this));
            this.__instances_actual471__ = nv;
            if (nv && !nv.isWeak) {
              Promise.resolve(nv).then(convertToWeakArr);
            }
            return true;
          },
          enumerable: false,
          configurable: true
        });
      }

      // console.log(91901, tpProto.__detachInstance)
      if (MemoryFix_Flag002 & 32) {
        if (tpProto.__detachInstance) {
          fixDetachFn(tpProto);
        } else {
          Promise.resolve(tpProto).then((tpProto) => {
            // console.log(91902, tpProto.__detachInstance)
            fixDetachFn(tpProto);
          })
        }
      }

    }

    if (MemoryFix_Flag002 & 32) {
      Object.defineProperty(Object.prototype, '__ensureTemplatized', {
        set(nv) {
          if (nv === true) return false;
          const tpProto = this;
          if ('connectedCallback' in tpProto && tpProto !== Node.prototype && !tpProto.__domDX37__) {
            tpProto.__domDX37__ = true;
            ytTemplateDomEntry(tpProto);
          }
          this.__ensureTemplatized949__ = nv;
          return true;
        },
        get() {
          return this.__ensureTemplatized949__;
        }
      });
    }


    if (MemoryFix_Flag002 & 64) {
      HTMLElement_.prototype.__dataHostBinding374 = true;
      Object.defineProperty(HTMLElement_.prototype, '__dataHost', {
        get() {
          return kRef(this.__dataHostWr413__);
        },
        set(nv) {
          if (nv && typeof nv === 'object' && !nv.deref) {
            if (!nv[wk]) nv[wk] = mWeakRef(nv);
            nv = nv[wk];
          }
          this.__dataHostWr413__ = nv;
          return true;
        }
      });
    }


    const setupYProto = function (yProto) {

      if(yProto === Object.prototype) return;

      if (!kMap.get(yProto)) kMap.set(yProto, `protoKey1_${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}_${Date.now()}`);
      yProto[kMap.get(yProto)] = true;

      if (FIX_DOM_IF_DETACH && !yProto.disconnectedCallback277 && yProto.disconnectedCallback && typeof yProto._readyClients === 'function' && typeof yProto._canApplyPropertyDefault === 'function' && typeof yProto._attachDom === 'function' && !yProto.is && typeof yProto.constructor._finalizeTemplate === 'function') {
        const disconnectedCallback277 = yProto.disconnectedCallback;
        yProto.disconnectedCallback277 = true;
        yProto.disconnectedCallback = function () {
          reflectApply(disconnectedCallback277, this, []);
          if (this.nodeName === 'DOM-IF' && this.__instance && typeof this.__teardownInstance === 'function') {
            const shadyParent = (this.__shady_parentNode || 0);
            const actualParent = (this.parentNode || 0);
            if (shadyParent !== actualParent && shadyParent.nodeType === 11 && actualParent.nodeType === 11) {
              // && (shadyParent.compareDocumentPosition(actualParent) & (1|8|16) === 1)
              // if (!this.restamp && !this.id && this.__ctor && this.isConnected === false) {
                const children = (this.__instance.children || 0).length;
                if (children >= 1) {
                  try {
                    this.__teardownInstance();
                  } catch (e) { }
                }
              // }
            }
          }
        }
      }


      if (MemoryFix_Flag002 & 32) {
        if (!yProto.dk322 && (yProto.__attachInstance || yProto.__detachInstance)) {
          fixDetachFn(yProto);
        }
      }

      if (MemoryFix_Flag002 & 128) {
        if (!yProto.__dataHostBinding374) {
          yProto.__dataHostBinding374 = true;
          Object.defineProperty(yProto, '__dataHost', {
            set(nv) {
              let dh = nv;
              if (dh && typeof dh === 'object' && !dh.deref) {
                const wr = dh[wk] || (dh[wk] = mWeakRef(dh));
                dh = wr;
              }
              this[symDH] = dh;
              return true;
            },
            get() {
              let wr = this[symDH];
              let obj = typeof wr === 'object' ? kRef(wr) : wr;
              return obj;
            },
            enumerable: false,
            configurable: true
          });
        }



        if (yProto._registerHost && yProto._enqueueClient && yProto.__enableOrFlushClients && !yProto._registerHostDX38__) {
          yProto._registerHostDX38__ = true;

          // yProto._registerHost7133 = yProto._registerHost;

          yProto.__enableOrFlushClients = function () {
            const c_ = this.__dataPendingClients;
            if (c_) {
              const c = c_.slice();
              c_.length = 0;
              for (let d = 0, l = c.length; d < l; d++) {
                let e = kRef(c[d]);
                if (e) {
                  e.__dataEnabled ? e.__dataPending && e._flushProperties() : e._enableProperties()
                }
              }
            }
          }

          yProto._enqueueClient = function (c) {
            if (c === this || !c || typeof c !== 'object') return;
            if (c.deref) c = kRef(c);
            const m = this.__dataPendingClients || (this.__dataPendingClients = []);
            if (!c[wk]) c[wk] = mWeakRef(c);
            m.push(c[wk]);
          }

        }
      }



    }
    const setupRendering = function () {

      const cnt = this;
      const cProto = Reflect.getPrototypeOf(cnt);
      let yProto = Reflect.getPrototypeOf(cProto);

      const yProtos = new Set();

      if (!yMap.has(yProto)) {
        // capture all ancenstor constructors of a and b (non-specific component type)

        do {
          if (yProto === Object.prototype || yProto === null) break;
          if (yProto === Element.prototype || yProto === Node.prototype || yProto === EventTarget.prototype || yProto === HTMLElement_.prototype) break;
          yProtos.add(yProto);
          yProto = Reflect.getPrototypeOf(yProto);
        } while (!yProtos.has(yProto));

        for (const yProto of yProtos) {
          yMap.add(yProto);
          setupYProto(yProto)
        }

      }


      if (!cMap.has(cProto)) {
        cMap.add(cProto); // cProto constrcutor is either a or b?  (specific component type)
        setupCProto(cProto);
      }

    }

    /*

    jF = function(M) {
            var d = YNV.call(this) || this;
            d._configureProperties(M);
            d.root = d._stampTemplate(d.__dataHost);
            var N = [];
            d.children = N;
            for (var R = d.root.firstChild; R; R = R.nextSibling)
                N.push(R),
                R.__templatizeInstance = d;
            d.__templatizeOwner && d.__templatizeOwner.__hideTemplateChildren__ && d._showHideChildren(!0);
            N = d.__templatizeOptions;
            (M && N.instanceProps || !N.instanceProps) && d._enableProperties();
            return d
        };
        */

    const sb1 = Symbol();
    Object.defineProperty(Object.prototype, 'root', {
      get() {
        return this[sb1];
      },
      set(nv){
        const p = this ? kRef(this) : null;
        const mv = nv ? kRef(nv) : null;

        // if (typeof (this.host || 0) === 'object' && !this.host6833) {
        //   const host = this.host;
        //   if (!host[wk]) host[wk] = mWeakRef(host);
        //   this.host6833 = host[wk];
        //   delete this.host;
        //   console.log(21883, host)
        //   Object.defineProperty(this, 'host', {
        //     get() {
        //       return kRef(this.host6833);
        //     },
        //     set(nv) {
        //       if (!nv) {
        //         this.host6833 = nv;
        //       } else {
        //         if (!nv[wk]) nv[wk] = mWeakRef(nv);
        //         this.host6833 = nv[wk];
        //       }
        //       return true;
        //     }, enumerable: false, configurable: true
        //   });
        // }

        if (mv && (mv instanceof Node) && !p.__setupRendered399__) {
          p.__setupRendered399__ = true;
          reflectApply(setupRendering, p, []);
        }
        if (mv && mv.is && !mv.__setupRendered399__) {
          mv.__setupRendered399__ = true;
          reflectApply(setupRendering, mv, []);
        }

        this[sb1] = nv;
        return true;
      }
    });


  }

  let _cssSheet = null;
  const addNewCSS = typeof CSSStyleSheet !== 'undefined' && document.adoptedStyleSheets ? (css) => {
    if (!_cssSheet) {
      _cssSheet = new CSSStyleSheet();
      document.adoptedStyleSheets.push(_cssSheet);
    }
    _cssSheet.insertRule(`${css}`);
  } : (css) => {
    let nonce = document.querySelector('style[nonce]');
    nonce = nonce ? nonce.getAttribute('nonce') : null;
    const st = document.createElement('style');
    if (typeof nonce === 'string') st.setAttribute('nonce', nonce);
    st.textContent = `${css}`;
    let parent;
    if (parent = document.head) parent.appendChild(st);
    else if (parent = (document.body || document.documentElement)) parent.insertBefore(st, parent.firstChild);
  }

  function getTranslate() {

    pLoad.then(() => {
      addNewCSS(".yt-formatted-string-block-line{display:block;}");
    });

    const snCache = new Map();

    if (TRANSLATE_DEBUG) {
      console.log(11)
    }

    /** @type {(str: string?) => string} */
    function _snippetText(str) {
      // str can be underfinded
      if (!str || typeof str !== 'string') return '';
      let res = snCache.get(str);
      if (res === undefined) {
        let b = false;
        res = str.replace(/[\s\u3000\u200b]*[\u200b\xA0\x20\n]+[\s\u3000\u200b]*/g, (m) => {
          b = true;
          return m.includes('\n') ? '\n' : m.replace(/\u200b/g, '').replace(/[\xA0\x20]+/g, ' ');
        });
        res = res.replace(/^[\s\u3000]+|[\u3000\s]+$/g, () => {
          b = true;
          return '';
        });
        if (b) {
          snCache.set(str, res);
          snCache.set(res, null);
        } else {
          res = null;
          snCache.set(str, null);
        }
      }
      return res === null ? str : res;
    }

    /** @type {(snippet: Object) => string} */
    function snippetText(snippet) {
      let runs = snippet.runs;
      const n = runs.length;
      if (n === 1) return _snippetText(runs[0].text);
      let res = new Array(n);
      let ci = 0;
      for (const s of runs) {
        res[ci++] = _snippetText(s.text);
      }
      return res.join('\n');
    }

    const _DEBUG_szz = (t) => t.map(x => {
      const tsr = x.transcriptSegmentRenderer;
      return ({
        t: tsr.snippet.runs.map(x => x.text).join('//'),
        a: tsr.startMs,
        b: tsr.endMs
      });
    });

    const fixRuns = (runs) => {
      if (runs.length === 1 && ((runs[0] || 0).text || 0).includes('\n')) {
        // https://www.youtube.com/watch?v=dmHJJ5k_G-A
        const text = runs[0].text;
        const nlc = text.includes('\r\n') ? '\r\n' : text.includes('\n\r') ? '\n\r' : text.includes('\r') ? '\r' : '\n';
        const s = text.split(nlc);
        let bi = 0;
        runs.length = s.length;
        for (const text of s) {
          runs[bi++] = { ...runs[0], text, ...{blockLine: true} };
        }
      }
      for (const s of runs) {
        s.text = _snippetText(s.text);
      }
    }

    function translate(initialSegments) {
      // 2023.07.13 - fix initialSegments with transcriptSectionHeaderRenderer

      if (!initialSegments) return initialSegments;

      if (TRANSLATE_DEBUG) {
        console.log(12);
        Promise.resolve(JSON.stringify(initialSegments)).then((r) => {
          let obj = JSON.parse(r);
          console.log(7558, 1, obj)
          return obj;
        }).then(p => {
          let obj = _DEBUG_szz(p)
          console.log(7558, 2, obj)
        })
      }


      //let mapRej = new WeakSet();

      const n1 = initialSegments.length;
      let n2 = 0;

      const fRes = new Array(n1);
      if (!n1) return fRes;
      // -----------------------------------------------------------------------------------------

      const s8 = Symbol();

      {

        /** @type {Map<String, Object>} */
        let cacheTexts = new Map(); // avoid duplicate with javascript object properties

        // /-* * @type {Map<String, number>} *-/
        // let mh1 = new Map(); // avoid duplicate with javascript object properties
        // 1: ok
        // 2: abandoned effect text

        for (const initialSegment of initialSegments) {
          const transcript = (initialSegment || 0).transcriptSegmentRenderer;
          if (!transcript) {
            // https://www.youtube.com/watch?v=dmHJJ5k_G-A - transcriptSectionHeaderRenderer
            fRes[n2++] = initialSegment;
            continue;
          }
  
          const runs = transcript.snippet.runs
          if (!runs || runs.length === 0) {
            initialSegment[s8] = true;
            continue;
          }
  
  
          let startMs = (+transcript.startMs || 0); //integer
          let endMs = (+transcript.endMs || 0); //integer
  
          if (startMs === endMs) {
            // effect text
            // https://www.youtube.com/watch?v=Ud73fm4Uoq0
            //mapRej.add(initialSegment)
            continue;
          }
          if (endMs - startMs < 30) {
            continue;
          }
  
          const text = snippetText(transcript.snippet);
          const hEntry = cacheTexts.get(text);
          const mh1e = hEntry === undefined ? 0 : hEntry === null ? 2 : 1;
          if (mh1e === 2) continue;
  
          const entry = {
            startMs,
            endMs,
            initialSegment,
            text
          };
  
          if (mh1e === 0) {
  
            if (/^[,.\x60\x27\x22\u200b\xA0\x20;-]*$/.test(text)) {
              initialSegment[s8] = true;
              cacheTexts.set(text, null);
              //effect only
              // https://www.youtube.com/watch?v=zLak0dxBKpM
              //mapRej.add(initialSegment)
              continue;
            }
          } else if (hEntry) {

            const timeDiff = entry.startMs - hEntry.endMs;
            let shouldMerge = false;

            if (timeDiff >= 0) {

              if (timeDiff < 25) {
                shouldMerge = true;
              } else if (timeDiff < 450 && entry.endMs - entry.startMs < 900) {
                shouldMerge = true;
              } else if (timeDiff < 150 && entry.endMs - entry.startMs > 800) {
                shouldMerge = true;
              }

              if (shouldMerge && hEntry.endMs <= endMs && startMs <= endMs) {
                // abandon the current entry.
                // absorbed by previous entry
                hEntry.endMs = entry.endMs;
                hEntry.initialSegment.transcriptSegmentRenderer.endMs = entry.initialSegment.transcriptSegmentRenderer.endMs; // update fRes & initialSegments as well using object reference
                //mapRej.add(entry.initialSegment);
                continue;
              }

            } else if (entry.startMs < hEntry.startMs && hEntry.startMs < entry.endMs) {

              // abandon the current entry.
              // absorbed by previous entry
              if (entry.endMs > hEntry.endMs) {
                hEntry.endMs = entry.endMs;
                hEntry.initialSegment.transcriptSegmentRenderer.endMs = entry.initialSegment.transcriptSegmentRenderer.endMs; // update fRes & initialSegments as well using object reference
              }
              //mapRej.add(entry.initialSegment);
              continue;

            }

          }
  
          //if not abandoned
          cacheTexts.set(text, entry); //replace the previous valid entry object if any
  
          // for (const s of runs) {
          //   s.text = _snippetText(s.text);
          // }
          fixRuns(runs);
  
          fRes[n2++] = initialSegment;
  
        }

        // cacheTexts.clear(); // let GC do it.
        cacheTexts = null;
        // mh1.clear(); // let GC do it.
        // mh1 = null;

      }

      const si_length = fRes.length = n2;
      const sj_length = n1;

      if (si_length !== sj_length) { // for equal length, no fix is required & ignore spacing fix
       
        // collect the abandon text to become second subtitle

        let sj_start = 0;
        let invalid_sj = -1;
        for (let si = 0; si < si_length; si++) {
          const segment = fRes[si];
          let transcript = segment.transcriptSegmentRenderer;
          if (!transcript) continue; // e.g. transcriptSectionHeaderRenderer
          const runs = transcript.snippet.runs;
          // fixRuns(runs);
          if (runs.length > 1 || runs[0].text.includes('\n')) continue; // skip multi lines
          const main_startMs = (+transcript.startMs || 0);
          const main_endMs = (+transcript.endMs || 0);
          transcript = null;

          /** @type {Map<string, number>} */
          let tMap = new Map(); // avoid duplicate with javascript object properties

          // assume that it is asc-ordered array of key startMs;
          for (let sj = sj_start; sj < sj_length; sj++) {
            const initialSegment = initialSegments[sj];

            if (!initialSegment || initialSegment[s8]) continue; // should invalid_sj be set ?

            const tSegment = initialSegment.transcriptSegmentRenderer;

            if (!tSegment) {
              // https://www.youtube.com/watch?v=dmHJJ5k_G-A - transcriptSectionHeaderRenderer
              invalid_sj = sj; // should invalid_sj be set ?
              continue;
            }

            const startMs = (+tSegment.startMs || 0)
            const isStartValid = startMs >= main_startMs;
            if (!isStartValid) {
              invalid_sj = sj;
              continue;
            }
            // isStartValid must be true
            if (startMs > main_endMs) {
              sj_start = invalid_sj + 1;
              break;
            }

            const endMs = (+tSegment.endMs || 0)
            if (endMs <= main_endMs) {
              const mt = snippetText(tSegment.snippet);
              const prev = tMap.get(mt);
              if (endMs >= startMs) {
                tMap.set(mt, (prev || 0) + 1 + (endMs - startMs));
              }
            }

          }

          if (tMap.size <= 1) continue; // no second line
          let rg = [...tMap.entries()]; // N x 2 2D-array [string,number][]
          tMap = null;

          // https://www.youtube.com/watch?v=Ud73fm4Uoq0

          rg.sort((a, b) => b[1] - a[1]); //descending order of number

          let targetZ = rg[1][1];
          if (targetZ > 4) {
            let az = 0;
            let fail = false;
            for (let idx = 2, rgl = rg.length; idx < rgl; idx++) {
              az += rg[idx][1];
              if (az >= targetZ) {
                fail = true;
                break;
              }
            }
            if (!fail) {
              const rgA = rg[0][0];
              const rgB = rg[1][0];
              const isDiff = rgB.replace(/\s/g, '') !== rgA.replace(/\s/g, '');
              if (isDiff && rgA === _snippetText(runs[0].text)) {
                if (runs[0] && runs[0].text) runs[0].blockLine = true;
                runs.push({ text: rgB, blockLine: true });
              }
            }
          }
          rg = null;
        }

        TRANSLATE_DEBUG && Promise.resolve(fRes).then((r) => {

          let obj = r;
          console.log(7559, 1, obj)
          return obj;
        }).then(p => {
          let obj = _DEBUG_szz(p)
          console.log(7559, 2, obj)

        });
      }

      // -----------------------------------------------------------------------------------------
      snCache.clear();
      return fRes;

    }


    return translate

  }


  let translateFn = null;

  FIX_TRANSCRIPT_SEGMENTS && !isChatRoomURL && (() => {

    const wmx = new WeakMap();

    function fixSegments(ytObj) {
      let a, b;
      let seg = ((a = ytObj.data) == null ? void 0 : a[b = 'searchResultSegments']) || ((a = ytObj.data) == null ? void 0 : a[b = 'initialSegments']) || [];
      if (!seg || !a || !b || typeof (seg || 0) !== 'object' || !Number.isFinite(seg.length * 1)) return;
      translateFn = translateFn || getTranslate();
      let cSeg;
      cSeg = wmx.get(seg);
      if (!cSeg) {
        let vSeg = null;
        try {
          vSeg = translateFn(seg);
        } catch (e) {
        }
        if (seg && typeof seg === 'object' && seg.length >= 1 && vSeg && typeof vSeg === 'object' && vSeg.length >= 1) {
          // console.log('translated', vSeg);
          cSeg = vSeg;
          wmx.set(seg, cSeg);
          wmx.set(cSeg, cSeg);
        }
      }
      if (cSeg && cSeg !== seg) {
        a[b] = cSeg;
      }
    }

    const dfn = Symbol();
    Object_[dfn] = Object_.defineProperties;
    let activation = true;
    Object_.defineProperties = function (obj, pds) {
      let segments, get_;
      if (activation && pds && (segments = pds.segments) && (get_ = segments.get)) {
        activation = false;
        console.log('[yt-js-engine-tamer]', "traditional transcript segments getter fixed");
        segments.get = function () {
          console.log('[yt-js-engine-tamer]', "traditional transcript segments fix applied");
          fixSegments(this);
          return reflectApply(get_, this, []);
        };
      }
      return Object_[dfn](obj, pds);
    };

  })();


  let pf31 = new PromiseExternal();

  // native RAF
  let __requestAnimationFrame__ = typeof webkitRequestAnimationFrame === 'function' ? window.webkitRequestAnimationFrame.bind(window) : window.requestAnimationFrame.bind(window);

  // 1st wrapped RAF
  const baseRAF = (callback) => {
    return p59 ? __requestAnimationFrame__(callback) : __requestAnimationFrame__((hRes) => {
      pf31.then(() => {
        callback(hRes);
      });
    });
  };

  // 2nd wrapped RAF
  window.requestAnimationFrame = baseRAF;

  const insp = o => o ? (o.polymerController || o.inst || o || 0) : (o || 0);
  const indr = o => insp(o).$ || o.$ || 0;
  const inup = o => {
    if (!o) return null;
    let instance = null, t;
    if ((t = o.__instance) && t.props) instance = t;
    else if ((t = o.instance) && t.props) instance = t;
    else if ((t = insp(o)) && t.props) instance = t;
    else if ((t = (o)) && t.props) instance = t;
    return instance;
  };

  const prototypeInherit = (d, b) => {
    const m = Object.getOwnPropertyDescriptors(b);
    for (const p in m) {
      if (!Object.getOwnPropertyDescriptor(d, p)) {
        Object.defineProperty(d, p, m[p]);
      }
    }
  };


  const firstObjectKey = (obj) => {
    for (const key in obj) {
      if (objectHasOwn(obj, key) && typeof obj[key] === 'object') return key;
    }
    return null;
  };

  function searchNestedObject(obj, predicate, maxDepth = 64) {
    // normal case: depth until 36
    const result = [];
    const visited = new WeakSet();

    function search(obj, depth) {
      visited.add(obj);
      for (const [key, value] of Object.entries(obj)) {
        // Recursively search nested objects and arrays
        if (value !== null && typeof value === 'object') {
          // Prevent infinite loops by checking if the object is already visited or depth exceeded
          if (depth + 1 <= maxDepth && !visited.has(value)) {
            search(value, depth + 1);
          }
        } else if (predicate(value)) {
          result.push([obj, key]);
        }
      }
    }

    typeof (obj || 0) === 'object' && search(obj, 0);
    return result;
  }

  /** @type {(o: Object | null) => WeakRef | null} */
  const mWeakRef = typeof WeakRef === 'function' ? (o => o ? new WeakRef(o) : null) : (o => o || null);

  /** @type {(wr: Object | null) => Object | null} */
  const kRef = (wr => (wr && wr.deref) ? wr.deref() : wr);

  const isIterable = (obj) => (Symbol.iterator in Object_(obj));

  if (typeof Document.prototype.requestStorageAccessFor === 'function') {
    if (DENY_requestStorageAccess) {
      // https://developer.mozilla.org/en-US/docs/Web/API/Document/requestStorageAccessFor
      Document.prototype.requestStorageAccessFor = undefined;
      console.log('[yt-js-engine-tamer]', 'requestStorageAccessFor is removed.');
    } else if (DISABLE_IFRAME_requestStorageAccess && window !== top) {
      Document.prototype.requestStorageAccessFor = function () {
        return new Promise((resolve, reject) => {
          reject();
        });
      };
    }
  }

  const traceStack = (stack) => {
    let result = new Set();
    let p = new Set();
    let u = ''
    for (const s of stack.split('\n')) {
      if (s.split(':').length < 3) continue;
      let m = /(([\w-_\.]+):\d+:\d+)[^:\r\n]*/.exec(s);
      if (!m) continue;
      p.add(m[2]);
      if (p.size >= 3) break;
      if(!u) u = m[2];
      else if(p.size === 2 && u && u=== m[2]) break;
      result.add(s);
    }
    return [...result].join('\n');
  }

  if (FIX_bind_self_this && !Function.prototype.bind488 && !Function.prototype.bind588) {
    // window.m3bb = new Set();

    // const smb = Symbol();
    const vmb = 'dtz02' // Symbol(); // return kThis for thisArg
    const vmc = 'dtz04' // Symbol(); // whether it is proxied fn
    const vmd = 'dtz08' // Symbol(); // self fn proxy (fn--fn)

    const thisConversionFn = (thisArg) => {
      if (!thisArg) return null;
      const kThis = thisArg[vmb];
      if (kThis) {
        const ref = kThis.ref;
        return (ref ? kRef(ref) : null) || null;
      }
      return thisArg;
    }

    const pFnHandler2 = {
      get(target, prop) {
        if (prop === vmc) return target;
        return Reflect.get(target, prop);
      },
      apply(target, thisArg, argumentsList) {
        thisArg = thisConversionFn(thisArg);
        if (thisArg) return reflectApply(target, thisArg, argumentsList);
      }
    }


    const proxySelfHandler = {
      get(target, prop) {
        if(prop === vmb) return target;
        const ref = target.ref;
        const cnt = kRef(ref);
        if (!cnt) return;
        if (typeof cnt[prop] === 'function' && !cnt[prop][vmc] && !cnt[prop][vmb]) {
          if (!cnt[prop][vmd]) cnt[prop][vmd] = new Proxy(cnt[prop], pFnHandler2);
          return cnt[prop][vmd];
        }
        return cnt[prop];
      },
      set(target, prop, value) {
        const cnt = kRef(target.ref);
        if (!cnt) return true;
        if(value && (value[vmc] || value[vmb])){
          cnt[prop] = value[vmc] || thisConversionFn(value);
          return true;
        }
        cnt[prop] = value;
        return true;
      }
    };

    const weakWrap = (thisArg) => {
      thisArg = thisConversionFn(thisArg);
      if (!thisArg) {
        console.error('thisArg is not found');
        return null;
      }
      return new Proxy({ ref: mWeakRef(thisArg) }, proxySelfHandler);
    }

    if (!window.getComputedStyle533 && typeof window.getComputedStyle === 'function') {
      const getComputedStyle533 = window.getComputedStyle533 = window.getComputedStyle;
      window.getComputedStyle = function (a, ...args) {
        a = thisConversionFn(a);
        if (a) {
          if (typeof this.getComputedStyle533 === "function") {
            return this.getComputedStyle533(a, ...args);
          } else if (typeof window.getComputedStyle533 === "function") {
            return window.getComputedStyle533(a, ...args);
          } else {
            return getComputedStyle533(a, ...args);
          }
        }
        return null;
      }
    }

    Function._count_bind_00 = 0;
    // Function._count_bind_01 = 0;

    // let matchNativeCode = (Object+"");
    // let matchNativeCode1 = matchNativeCode.includes("[native code]");
    // let matchNativeLen = matchNativeCode.length  - Object.name.length;

    // const matchConstructor = (thisArg) => {
    //   const f = `${(thisArg || 0).constructor}`;
    //   if (f.length > 45) return true;
    //   if (matchNativeCode1 && f.length - thisArg.constructor.name.length === matchNativeLen) {
    //     if (f.includes('[native code]')){
    //       return false;
    //     }
    //     return true;
    //   }
    //   return false;
    // }

    // const acceptThis = (thisArg)=>{
    //   // if(!thisArg || typeof thisArg !=='object') return false;
    //   // // if((((thisArg||0).constructor||0).name || 'XXXXXXXX').length < 3) return true;
    //   // if(typeof thisArg.path === 'string') return true;
    //   // if(typeof thisArg.fn === 'function') return true;
    //   // if(typeof thisArg.id === 'string') return true;
    //   // if(typeof thisArg.isLoaded === 'boolean') return true;
    //   return false;
    // }

    const patchFn = (fn) => {

      let s = `${fn}`;
      if (s.length < 11 || s.includes('\n')) return false;
      if(s.includes('bind(this')) return true;
      if(s.includes('=this') && /[,\s][a-zA-Z_][a-zA-Z0-9_]*=this[;,]/.test(s) ) return true;
      // var a=this;
      // f.bind(this)


      return false;
    }

    Function.prototype.bind488 = Function.prototype.bind;
    Function.prototype.bind = function(thisArg, ...args){

      if (thisConversionFn(thisArg) !== thisArg) {
        return this.bind488(thisArg, ...args);
      }
      if( thisArg && patchFn(this) ){

        // console.log(599,`${this}`)

        try {
          // let b1 = thisArg && typeof thisArg === 'object' && typeof thisArg.isAttached === 'boolean' && !thisArg.dtz06; // ready cnt
          // let b2 = !b1 && thisArg && (thisArg instanceof Node) && typeof thisArg.nodeName === 'string' && !thisArg.dtz06; // dom
          // let b3 = !b1 && !b2 && thisArg && typeof thisArg === 'object' && typeof thisArg.is === 'string' && !thisArg.dtz06; // init stage ?
          // // let b4 = !b1 && !b2 && !b3 && thisArg && typeof thisArg === 'object' && !thisArg.dtz06 && matchConstructor(thisArg);
          // // let b5 = !b1 && !b2 && !b3 && !b4 && thisArg && typeof thisArg === 'object' && !thisArg.dtz06 && acceptThis(thisArg);
          // // let b5 = !b1 && !b2 && !b3 && thisArg && typeof thisArg === 'object' && !thisArg.dtz06  && !(thisArg instanceof Window);
          // // let b4 = false;
          // let b4 =  !b1 && !b2 && !b3 && thisArg && !thisArg.dtz06;

          // // b3 = false;
          // // b4 = false;
          // // b5 = false;

          // if (b1 || b2 || b3 ||b4  ) {
            const f = this;
            const ps = thisArg.__proxySelf0__ || (thisArg.__proxySelf0__ = weakWrap(thisArg));
            if (ps && ps[vmb]) {
              Function._count_bind_00++;
              return f.bind488(ps, ...args)
            }
          // }
        } catch (e) {
          console.warn(e)
         }
      }
      return this.bind488(thisArg, ...args);
    }
    Function.prototype.bind588 = 1;
  }

  const ytSchedulerMethods = {
    addJob(a, b, c) {
      const instance = typeof yt !== 'undefined' ? ((yt || 0).scheduler || 0).instance : null;
      if (instance) {
        return instance.addJob(a, b, c);
      } else {
        return setTimeout(a, c);
      }
    },
    addImmediateJob(a) {
      const instance = typeof yt !== 'undefined' ? ((yt || 0).scheduler || 0).instance : null;
      if (instance) {
        return instance.addImmediateJob(a);
      } else {
        a();
      }
    },
    cancelJob(id) {
      const instance = typeof yt !== 'undefined' ? ((yt || 0).scheduler || 0).instance : null;
      if (instance) {
        return instance.cancelJob(id);
      } else {
        return clearTimeout(id);
      }
    }
  };

  if (FIX_ytScheduler) {

    const clearInterval_ = clearInterval;
    const setInterval_ = setInterval;

    let ytSchedulerFixed = 0;


    let fcjLastLen = null;
    let fcjTimerId = 0;
    let fcjJobId = 0;
    let fcjRequestFinish = false;
    let fcjCheckLater = 0;
    let fcjFn;

    let cancelFixedJob = null; // the jobs in fixAddJob are also run by the timers here, so they have to be cancelled as well

    const fetchCommentJobDone = () => {
      fcjRequestFinish = false;
      clearInterval_(fcjTimerId);
      fcjTimerId = 0;
      fcjCheckLater = 0;
      console.log('[yt-js-engine-tamer] fetchCommentJob done');
    }

    // [Intended design] The job is polled here and can run before its 1000ms, more than once, until the comments appear.
    // A cancellation from YouTube also stops the polling. See cancelFixedJob.
    const fetchCommentJobTimerFn = () => {
      if (!fcjTimerId) return;
      if (fcjRequestFinish) fcjLastLen = -1;

      const selector = 'ytd-comments, ytd-comments > *, ytd-comments [id] > *, ytd-comments ytd-continuation-item-renderer';

      const len0 = fcjLastLen;
      const len1 = fcjLastLen = document.querySelectorAll(selector).length;
      let sFinal = false;
      if (len1 !== len0) {
        fcjCheckLater = 0;
        const jobId = fcjJobId;
        fcjJobId = 0; // YouTube cancels the job inside the job itself
        fcjFn();
        fcjJobId = jobId;
        const len2 = fcjLastLen = document.querySelectorAll(selector).length;
        if (len2 !== len1) {
          sFinal = true;
        }
      }
      if (!sFinal) {
        if (fcjCheckLater < 99) ++fcjCheckLater;
        if (fcjCheckLater > 10 || document.querySelector('ytd-comments:not([hidden]) [id]')) {
          sFinal = true;
        }
      }
      if (fcjRequestFinish || sFinal) {
        if (fcjTimerId > 0) {
          fetchCommentJobDone();
        }
      }
    };

    const fetchCommentJob = (a, cid) => {
      if (fcjTimerId > 0) {
        fetchCommentJobDone();
      }
      fcjFn = a;
      fcjJobId = cid;
      fcjLastLen = -1;
      console.log('[yt-js-engine-tamer] fetchCommentJob start');
      fcjTimerId = setInterval_(fetchCommentJobTimerFn, 78.0975);
    };

    const fcjNvFn = () => { if (fcjTimerId > 0) fcjRequestFinish = true; };


    // yt.scheduler.instance.addJob
    const fixAddJob = (nv) => {

      /*
      
          function Z() {
              var a = w("ytglobal.schedulerInstanceInstance_");
              if (!a || a.s)
                  a = new M(I("scheduler") || {}),
                  x("ytglobal.schedulerInstanceInstance_", a);
              return a
          }
      
          */

      /*
      
      
          function R(a, b, c, d) {
              ++a.D;
              if (c === 10)
                  return P(a, b),
                  a.D;
              var e = a.D;
              a.h[e] = b;
              a.l && !d ? a.u.push({
                  id: e,
                  priority: c
              }) : (a.i[c].push(e),
              a.C || a.l || (a.g !== 0 && S(a) !== a.m && T(a),
              a.start()));
              return e
          }
      
          */

      /*
      
          function sa(a, b, c) {
              if (!c)
                  return c = c === void 0,
                  -R(Z(), a, b, c);
              var d = window.setTimeout(function() {
                  var e = R(Z(), a, b);
                  W[d] = e
              }, c);
              return d
          }
      
          */
      window.originalAddJob = nv;


      let qa = null;
      let qaId = 0;
      let qasf = '';

      cancelFixedJob = (id) => {
        if (id === qaId) {
          qa = null;
          qaId = 0;
        }
        if (id === fcjJobId && fcjTimerId > 0) fetchCommentJobDone();
      };


      document.addEventListener("fullscreenchange", (evt) => {
        if (evt.isTrusted !== true) return;
        if (qa) {
          // qa();
          nextBrowserTick_(qa);
        }
        // const pr = new Promise(resolve => { setTimeout(resolve, 94.25) });
        // pr72 = pr72.then(() => {
        //   return pr
        // });
      }, true);

      window.addEventListener("resize", (evt) => {
        if (evt.isTrusted !== true) return;
        if (qa) {
          // qa();
          nextBrowserTick_(qa);
        }
        // const pr = new Promise(resolve => { setTimeout(resolve, 94.25) });
        // pr72 = pr72.then(() => {
        //   return pr
        // });
      }, true);


      setInterval(() => {
        const f = qa;
        if (typeof f !== 'function') return;
        qa = null;
        // pr72 = pr72.then(() => {
        //   f();
        // });
        // nextBrowserTick_(()=>{
        f();
        // });
      }, 475.25);



      return function (a, b, c) {


        const f = a;

        if (!c) return arguments.length < 3 ? nv(f, b) : nv(f, b, c);

        const c_ = c;

        if (c > 0.25 && (c % 1) === 0) c -= 0.125;

        if (b === 1 && c_ === 500) {
          const sf = `${a}`;
          if (qasf ? (sf === qasf) : (sf.includes('.mediaElement') && sf.includes('.getCurrentTime') && sf.includes('.seekTo'))) {
            qasf = sf;
            qa = a;
            // console.log(12883, a)
            return (qaId = nv(() => {
              if (qa === a) {
                qa = null;
                a();
              }
            }, b, c));
          }
        }


        if (!b && c_ === 5000 && `${a}`.includes('.cleanupJob=0')) {
          // console.log('[yt-js-engine-tamer] cleanupJob 01');
          // const pr = new Promise(resolve => { setTimeout(resolve, 94.25) });
          // pr72 = pr72.then(() => {
          //   return pr
          // });
          // try {
            // yt.scheduler.instance.cancelAllJobs();
            // yt.scheduler.instance.dispose();
            // if(ytglobal.schedulerInstanceInstance_) ytglobal.schedulerInstanceInstance_.dispose();
            // console.log('[yt-js-engine-tamer] cleanupJob 02');
          // } catch (e) { }
          return  nv(f, b, c);
        }

        // if(!b && c > 50) c = 50;
        // console.log(58372,a,b,c)
        // function(){xxx(xxx)}
        if (!b && c_ === 1000 && `${a}`.length <= 20 && a.name === '' && /function\(\)\{\w{1,3}\(\w{1,3}\)\}/.test(`${a}`)) {

          /*

            V.setCommentsJobId = _.et(_.r0, function() {
                F5V(V)
            }, 1E3)

            */

          fcjRequestFinish = false;
          const cid = nv(fcjNvFn, b, 1000);
          fetchCommentJob(a, cid);

          // queueMicrotask_(a);
          // nextBrowserTick_(a);
          // a(); // no need to delay
          return cid

          // return nv(a, b, 1.125);

          // return cid;
        } else {

          return nv(f, b, c);

        }
      }
    }

    const fixCancelJob = (nv) => {
      window.originalCancelJob = nv;
      return function (a) {
        if (a < 0) return nv(a);
        // cancelStore[a] = true; // tbc
        if (a && cancelFixedJob) cancelFixedJob(a);
        nv(a);
      }
    }

    const schedulerInstance =
      typeof yt !== 'undefined'
        ? ((yt || 0).scheduler || 0).instance
        : null;

    const { addJob, cancelJob } = schedulerInstance || {};

    const sk44 = Symbol();
    Object.defineProperty(Object.prototype, 'addJob', {
      get() {
        return this[sk44];
      },
      set(nv) {
        if (typeof nv === 'function' && !(ytSchedulerFixed & 1) && typeof yt !== 'undefined' && this === ((yt || 0).scheduler || 0).instance) {
          ytSchedulerFixed |= 1;
          nv = fixAddJob(nv);
        }
        this[sk44] = nv;
        return true;
      },
      enumerable: false,
      configurable: true
    });



    const sk45 = Symbol();
    Object.defineProperty(Object.prototype, 'cancelJob', {
      get() {
        return this[sk45];
      },
      set(nv) {
        if (typeof nv === 'function' && !(ytSchedulerFixed & 2) && typeof yt !== 'undefined' && this === ((yt || 0).scheduler || 0).instance) {
          ytSchedulerFixed |= 2;
          nv = fixCancelJob(nv);
        }
        this[sk45] = nv;
        return true;
      },
      enumerable: false,
      configurable: true
    });

    if (schedulerInstance) {
      if (typeof addJob === 'function') {
        schedulerInstance.addJob = null;
        schedulerInstance.addJob = addJob;
      }

      if (typeof cancelJob === 'function') {
        schedulerInstance.cancelJob = null;
        schedulerInstance.cancelJob = cancelJob;
      }
    }


  }

  const isWatchPageURL = (url) => {
    const pathname = url.pathname || location.pathname;
    return pathname === '/watch' || pathname.startsWith('/live/')
  };

  const isCustomElementsProvided = typeof customElements !== "undefined" && typeof (customElements || 0).whenDefined === "function";

  const promiseForCustomYtElementsReady = isCustomElementsProvided ? Promise.resolve(0) : new Promise((callback) => {
    const EVENT_KEY_ON_REGISTRY_READY = "ytI-ce-registry-created";
    if (typeof customElements === 'undefined') {
      if (!('__CE_registry' in document)) {
        // https://github.com/webcomponents/polyfills/
        Object.defineProperty(document, '__CE_registry', {
          get() {
            // return undefined
          },
          set(nv) {
            if (typeof nv == 'object') {
              delete this.__CE_registry;
              this.__CE_registry = nv;
              this.dispatchEvent(new CustomEvent(EVENT_KEY_ON_REGISTRY_READY));
            }
            return true;
          },
          enumerable: false,
          configurable: true
        })
      }
      let eventHandler = (evt) => {
        document.removeEventListener(EVENT_KEY_ON_REGISTRY_READY, eventHandler, false);
        const f = callback;
        callback = null;
        eventHandler = null;
        f();
      };
      document.addEventListener(EVENT_KEY_ON_REGISTRY_READY, eventHandler, false);
    } else {
      callback();
    }
  });

  const whenCEDefined = isCustomElementsProvided
    ? (nodeName) => customElements.whenDefined(nodeName)
    : (nodeName) => promiseForCustomYtElementsReady.then(() => customElements.whenDefined(nodeName));

  FIX_perfNow && performance.timeOrigin > 9 && (() => {
    if (performance.now23 || performance.now16 || typeof Performance.prototype.now !== 'function') return;
    const f = performance.now23 = Performance.prototype.now;

    let k = 0; // 0 <= k < 9998m
    let u = 0;
    let s = ((performance.timeOrigin % 7) + 1) / 7 - 1e-2 / 7; // s > 0.14

    // By definition, performance.now() is mono increasing.
    // Fixing in YouTube.com is required to ensure performance.now() is strictly increasing.
    performance.now = performance.now16 = function () {
      /**
       * Bug 1842437 - When attempting to go back on youtube.com, the content remains the same
       *
       * If consecutive session history entries had history.state.entryTime set to same value,
       * back button doesn't work as expected. The entryTime value is coming from performance.now()
       * and modifying its return value slightly to make sure two close consecutive calls don't
       * get the same result helped with resolving the issue.
       */
      // see https://bugzilla.mozilla.org/show_bug.cgi?id=1756970
      // see https://bugzilla.mozilla.org/show_bug.cgi?id=1842437

      let v = typeof (this || 0).now23 === 'function' ? this.now23() + s : reflectApply(f, performance, []) + s; // v > 0.14
      if (u + 0.0015 < (u = v)) k = 0; // note: hRes should be accurate to 5 µs in isolated contexts
      else if (k < 0.001428) k += 1e-6 / 7; // M = 10000 * m; m * 9996 = 0.001428
      else { // more than 9998 consecutive calls
        /**
         *
         * max no. of consecutive calls
         *
         * Sample Size: 4800
         * Sample Avg = 1565.375
         * Sample Median = 1469.5
         * Sample Max = 5660 << 7500 << 9999
         *
         *
         *  */
        k = 0;
        s += 1 / 7;
        u = v += 1 / 7; // same shift as the next call; otherwise it is smaller than the previous one
      }
      return v + k; // 0 < v - M < v - M + k < v
    }

    let loggerMsg = '';
    if (`${performance.now()}` === `${performance.now()}`) {
      const msg1 = 'performance.now is modified but performance.now() is not strictly increasing.';
      const msg2 = 'performance.now cannot be modified and performance.now() is not strictly increasing.';
      loggerMsg = performance.now === performance.now16 ? msg1 : msg2; // might not able to set in Firefox
    }
    loggerMsg && console.warn(loggerMsg);
  })();

  // let __forceRemoveMode__ = false;
  FIX_removeChild && (() => {
    const childNodeIndexOf = Array.prototype.indexOf;
    if (typeof Node.prototype.removeChild === 'function' && typeof Node.prototype.removeChild062 !== 'function') {
      let internalByPass = false;
      const fragD = document.createDocumentFragment();
      fragD.appendChild4201 = fragD.appendChild;
      fragD.removeChild4201 = fragD.removeChild;
      Node.prototype.removeChild062 = Node.prototype.removeChild;
      let targetErrorMessage = "**UNDEFINED**";
      try {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        if (node) node.removeChild(node);
      } catch (e) { targetErrorMessage = (e || 0).message || targetErrorMessage; }
      // [Intended design] Tolerant removeChild. If the child is not under this parent, it is returned without throwing NotFoundError,
      // because an exception here would break the rest of YouTube's rendering or cleanup. Other errors are still thrown.
      // The warning "Node is not removed from parent" is for information only. e.g. destroy() in YouTube's annotations_module.js
      Node.prototype.removeChild = function (child) {
        let err;
        try {
          return this.removeChild062(child);
        } catch (e) {
          err = e;
        }
        const errMessage = (err || 0).message;
        if (errMessage === targetErrorMessage) {
          if (internalByPass) return child;
          if (this instanceof Node && child instanceof Node && this.nodeType === 11 && child.parentNode !== this && this.contains(child)) { // eg. child = DOM-IF
            let idx = (this.childNodes || 0).length >= 1 ? reflectApply(childNodeIndexOf, this.childNodes, [child]) : -1;
            if (idx >= 0) {
              internalByPass = true;
              try {
                child.parentNode !== fragD && fragD.appendChild4201(child);
                this.childNodes[idx] === child && typeof this.childNodes.splice === 'function' && this.childNodes.splice(idx, 1);
                fragD.removeChild4201(child);
              } catch (e) {
                console.warn(e);
              }
              internalByPass = false;
              return child;
            }
          }
          // if (this instanceof Node && child instanceof Node && child.parentNode && child.parentNode.nodeType === 11 && child.parentNode !== this && !this.contains(child)) {
          //   // force removal
          //   internalByPass = true;
          //   child.parentNode !== fragD && fragD.appendChild4201(child);
          //   fragD.removeChild4201(child);
          //   internalByPass = false;
          //   return child;
          // }
          if (this && child) {
            if (this.childNodes && this.childNodes.splice) { // tbc
              let idx = (this.childNodes || 0).length >= 1 ? reflectApply(childNodeIndexOf, this.childNodes, [child]) : -1;
              if (idx >= 0) {
                internalByPass = true;
                try {
                  child.parentNode !== fragD && fragD.appendChild4201(child);
                  this.childNodes[idx] === child && typeof this.childNodes.splice === 'function' && this.childNodes.splice(idx, 1);
                  fragD.removeChild4201(child);
                } catch (e) {
                  console.warn(e);
                }
                internalByPass = false;
                return child;
              }
            }

            if (child.parentNode !== this && child.parentNode && child.parentNode === child.__shady_parentNode && child.parentNode.nodeType === 11) {
              if (child.isConnected === false && (this.compareDocumentPosition(child) & (1 | 8 | 16)) === 1) {
                // just ignore   (!e.root && a.localName !== "slot" || f === a.__shady_native_parentNode) && f.__shady_native_removeChild(a));
                return child;
              }
            }

            if (child && child.is === 'tp-yt-paper-tooltip' && !child.parentNode && !child.__shady_parentNode) {
              // skip
              return child;
            }

            console.warn('[yt-js-engine-tamer] Node is not removed from parent', {
              parent: this, child: child,
              isParent: child.parentNode === this,
              isParentParent: (child.parentNode || 0).parentNode === this,
              parentNode: child.parentNode,
              shadyParent: child.__shady_parentNode,
              isShadyParent: child.__shady_parentNode === this,
              isAncestor: this instanceof Node && child instanceof Node && this.contains(child)
            });

          }
          return child;
        } else {
          throw err;
        }
      }
    }
  })();


  FIX_VIDEO_PLAYER_MOUSEHOVER_EVENTS && !isChatRoomURL && (() => {

    const [setIntervalX0, clearIntervalX0] = [setInterval, clearInterval];

    // let cid = 0;

    let mousemoveFn = null;
    let mousemoveDT = 0;
    let mousemoveCount = 0;
    // let qv = false;
    const cif = () => {
      if (!mousemoveFn) return;
      const ct = Date.now();
      if (mousemoveDT + 1200 > ct) { // avoid setTimeout delay too long without execution
        mousemoveFn && mousemoveFn();
      }
      mousemoveFn = null;
    };
    let mousemoveCId = 0;
    let mouseoverFn = null;

    const handlerMouseEnter = (evt) => {
      if (mousemoveCId) return;
      mousemoveCId = setIntervalX0(cif, 380);
    };

    const handlerMouseLeave = (evt) => {
      clearIntervalX0(mousemoveCId);
      mousemoveCId = 0;
    };

    const handleEvent4803 = function (evt) {
      const evt_ = evt;
      const a = evt.type;
      const w7 = `__$$${a}$$1937__`;
      const w8 = `__$$${a}$$1938__`;
      if (!this[w7] || !this[w8]) return;
      if (a === 'mousemove') {
        mouseoverFn && mouseoverFn();
        if (mousemoveDT + 350 > (mousemoveDT = Date.now())) {
          (++mousemoveCount > 1e9) && (mousemoveCount = 9);
        } else {
          mousemoveCount = 0;
        }
        const f = mousemoveFn = () => {
          if (f !== mousemoveFn) return;
          mousemoveFn = null;
          this[w8](evt_);
        };
        if (mousemoveCount <= 1) mousemoveFn();
      } else {
        if (a === 'mouseout' || a === 'mouseleave') {
          mousemoveFn = null;
          mousemoveDT = 0;
          mousemoveCount = 0;
          this[w8](evt_);
          mouseoverFn && mouseoverFn();
        } else { // mouseover, mouseenter
          mousemoveFn = null;
          mousemoveDT = 0;
          mousemoveCount = 0;
          mouseoverFn && mouseoverFn(); // just in case
          const f = mouseoverFn = () => {
            if (f !== mouseoverFn) return;
            mouseoverFn = null;
            this[w8](evt_);
          }
          nextBrowserTick_(mouseoverFn);
        }
      }
    };
    const mouseEventSet = new Set(["mouseenter", "mouseleave", "mouseover", "mouseout", "mousemove"]);
    const touchEventSet = new Set(["touchstart", "touchend", "touchcancel", "touchmove"]);

    let supportsTouch = () => {
      const dv = document.defaultView || window || 0;
      if (dv && 'ontouchcancel' in dv) return true;
      if (typeof navigator === "object") {
        const nav = navigator || 0;
        return nav.maxTouchPoints > 0 || nav.msMaxTouchPoints > 0;
      }
      return false;
    };

    let bTouch = null;

    HTMLElement_.prototype.addEventListener4882 = HTMLElement_.prototype.addEventListener;
    HTMLElement_.prototype.addEventListener = function (a, b, c) {
      if (bTouch !== true && touchEventSet.has(a) && typeof b === "function") {
        b[`__$$${a}$$1951__`] = true;
        if (supportsTouch) {
          bTouch = supportsTouch();
          supportsTouch = null;
        }
        if (!bTouch) return;
      }
      if (this.id === 'movie_player') {
        if (mouseEventSet.has(a) && c === undefined && typeof b === "function") {
          let bool = false;
          const w6 = `__$$${a}$$1926__`;
          if (w6 in b) bool = true;
          else {
            const bt = `${b}`;
            if (bt.length >= 61 && bt.length <= 71 && bt.startsWith('function(){try{return ') && bt.includes('.apply(this,arguments)}catch(')) {
              bool = true;
            }
          }
          if (bool) {
            const w7 = `__$$${a}$$1937__`;
            const w8 = `__$$${a}$$1938__`;
            b[w6] = true;
            this[w7] = (this[w7] || 0) + 1;
            if (this[w7] > 1073741823) this[w7] -= 536870911;
            if (!this[w8]) {
              this[w8] = b;
              if (a === 'mousemove') {
                this.addEventListener4882('mouseenter', handlerMouseEnter, { capture: false, passive: true });
                this.addEventListener4882('mouseleave', handlerMouseLeave, { capture: false, passive: true });
              }
              const f = this[`__handlerEvent4803__`] || (this[`__handlerEvent4803__`] = handleEvent4803.bind(this));
              this.addEventListener4882(a, f, c);
            }
            return;
          }
        }
      }
      return this.addEventListener4882(a, b, c)
    }

    HTMLElement_.prototype.removeEventListener4882 = HTMLElement_.prototype.removeEventListener;
    HTMLElement_.prototype.removeEventListener = function (a, b, c) {
      if (bTouch === false && touchEventSet.has(a) && typeof b === "function") {
        if (b[`__$$${a}$$1951__`]) {
          return;
        }
      }
      if (this.id === 'movie_player') {
        if (mouseEventSet.has(a) && c === undefined && typeof b === "function") {
          const w6 = `__$$${a}$$1926__`;
          if (b[w6]) {
            b[w6] = false;
            const w7 = `__$$${a}$$1937__`;
            if (this[w7]) this[w7] -= 1;
            return;
          }
        }
      }
      return this.removeEventListener4882(a, b, c)
    }


  })();


  FIX_DOM_IF_REPEAT && (() => {
    // https://www.youtube.com/s/desktop/26a583e4/jsbin/live_chat_polymer.vflset/live_chat_polymer.js
    // DOM-IF is still a core class of Polymer, so no polymerController is available.
    // Be careful of the mixture of polymer functions and native Element functions
    // Be careful of the coding design is different with the modern Yt elements


    /*


    function Ks(a, b, c) {
        if (kj && !BOa(a))
            throw Error("strictTemplatePolicy: template owner not trusted");
        c = c || {};
        if (a.__templatizeOwner)
            throw Error("A <template> can only be templatized once");
        a.__templatizeOwner = b;
        var d = (b ? b.constructor : Js)._parseTemplate(a)
          , e = d.templatizeInstanceClass;
        e || (e = COa(a, d, c),
        d.templatizeInstanceClass = e);
        var g = BOa(a);
        EOa(a, d, c, g);
        c = function() {
            return e.apply(this, arguments) || this
        }
        ;
        h(c, e);
        c.prototype._methodHost = g;
        c.prototype.__dataHost = a;
        c.prototype.__templatizeOwner = b;
        c.prototype.__hostProps = d.hostProps;
        return c
    }

    */

    // Polymer.enqueueDebouncer

    const s81 = Symbol();
    const s84 = Symbol();

    let renderDebounceTs = null;

    let renderDebouncePromise = null;

    const shadyFlushMO = new MutationObserver(() => {

      if (!renderDebounceTs) return;

      if (renderDebounceTs.size > 0) {
        console.warn('renderDebounceTs.size is incorect', renderDebounceTs.size);
        try {
          Polymer.flush();
          return;
        } catch (e) { }
      }

      renderDebouncePromise && Promise.resolve().then(() => {

        if (renderDebouncePromise) {
          renderDebouncePromise && renderDebouncePromise.resolve();
          renderDebouncePromise = null;
          DEBUG_DBR847 && console.log('__DBR847__ renderDebouncePromise.resolve by MutationObserver')
        }

      });

      // Polymer.flush

      window.ShadyDOM && ShadyDOM.flush();
      window.ShadyCSS && window.ShadyCSS.ScopingShim && window.ShadyCSS.ScopingShim.flush();


    });

    const setupPolymerAdv = () => {
      // here we can obtain the Polymer faster.
      // reserved for future use.
    }


    if (USE_fastDomIf) {
      // 0 = no effect. 1 = enable. 2 = disable
      // fastDomIf because it delayed the rendering process?
      Object.defineProperty(Object.prototype, 'fastDomIf', {
        get() {
          if (this === window.Polymer) {
            const v = USE_fastDomIf === 1 ? true : false;
            this.fastDomIf = v;
            delete Object.prototype.fastDomIf;
            setupPolymerAdv(this);
            return v;
          }
        },
        set(nv) {
          return false;
        }
      });
    }

    let setupDomIfDone = false;
    const setupDomIf = (DomIf)=>{
      let setupDomIfDone_ = setupDomIfDone;
      setupDomIfDone = true;
      if(setupDomIfDone_) return;

      const fProto = DomIf.prototype;


      // Polymer.DomIf
      // Polymer.DomIf = Polymer.fastDomIf ? ZbL : ESz
      // Assume ESz by default

      // We don't need to store "root" in DOM-IF
      if (ENHANCE_DOMIF_createAndInsertInstance && fProto.__createAndInsertInstance && !fProto.__createAndInsertInstance239 && fProto.__createAndInsertInstance.length === 1) {
        fProto.__createAndInsertInstance239 = fProto.__createAndInsertInstance;
        fProto.__createAndInsertInstance = function (M) {
          const r = this.__createAndInsertInstance239(M);
          const __instance = this.__instance;
          const __ctor = this.__ctor;
          if (__instance && __ctor && __instance instanceof __ctor) {
            for (const sym of Object.getOwnPropertySymbols(__instance)) {
              const o = __instance[sym];
              if (o && o.nodeType === 11) {
                __instance[sym] = null;
              }
            }
          }
          return r;
        }

        /*


            sX = function(M, d, N) {
                if (o_ && !vDv(M))
                    throw Error("Jd");
                N = N || {};
                if (M.__templatizeOwner)
                    throw Error("Kd");
                M.__templatizeOwner = d;
                var R = (d ? d.constructor : jF)._parseTemplate(M)
                  , X = R.templatizeInstanceClass;
                X || (X = sfi(M, R, N),
                R.templatizeInstanceClass = X);
                var A = vDv(M);
                y9Z(M, R, N, A);
                N = function() {
                    return X.apply(this, arguments) || this
                }
                ;
                _.v(N, X);
                N.prototype._methodHost = A;
                N.prototype.__dataHost = M;
                N.prototype.__templatizeOwner = d;
                N.prototype.__hostProps = R.hostProps;
                return N
            }

        */
      }

      // Polymer.DomIf
      
      // We can fully teardown the entire instance (including stampFrag and stampNodes), just keep ctor stamper
      if (ENHANCE_DOMIF_TEARDOWN && fProto.__teardownInstance && !fProto.__teardownInstance239 && fProto.__teardownInstance.length === 0) {
        fProto.__teardownInstance239 = fProto.__teardownInstance;
        fProto.__teardownInstance = function () {
          const { __instance, __invalidProps } = this;
          let r, e_;
          try {
            r = this.__teardownInstance239();
          } catch (e) { e_ = e }
          if (!__instance) return r;

          try {

            //console.log(599901,this.countEvent767());
            //console.log('__teardownInstance F', __instance, __invalidProps, this._removeEventListenerFromNode, __instance._removeEventListenerFromNode);
            __instance.__data = null;
            __instance.__dataClientsReady = __instance.__dataEnabled = __instance.__dataReady = false;
            __instance.__dataInvalid = true;
            __instance.__dataHost = __instance.__dataTemp = null;
            __instance.__isPropertyEffectsClient = false;
            __instance.__keepInstance038__ = false;


            const __templateInfo = __instance.__templateInfo;

            let stampFragId = null;
            if (__templateInfo && __templateInfo.nodeList) {
              stampFragId = __templateInfo.nodeList.__belongFragId57__;
              for (const weakNodeC of __templateInfo.nodeList) {
                const node = toActualNode(weakNodeC);
                if (node && node.nodeType >= 1) {
                  renderPathMake(node)
                  node.__keepInstance038__ = false;
                  node.remove();
                  _removedElements.addNode(node); // rn54011
                }
              }
              __templateInfo.nodeList.length = 0;
              __templateInfo.nodeList = null;
            }

            const stampFrag = stampFragId ? kRef(stampedFragment.get(stampFragId)) : null;

            if (stampFrag && stampFrag.nodeType === 11) {
              stampFrag.__keepInstance038__ = false;
              _removedElements.addNode(stampFrag); // rn54012
              removeAllChildNodes(stampFrag);
              try {
                stampFrag.remove();
              } catch (e) { }
              stampFrag.__shady = null;
              stampFrag.$ = null;
              stampFrag.__fragTeardowned57__ = true;
              stampFrag.nodeList = null;
              stampFrag.templateInfo = null;

            }

            for (const sym of Object.getOwnPropertySymbols(__instance)) {
              const o = __instance[sym];
              if (o && o.nodeType === 11) {
                __instance[sym] = null;
              }
            }

            const children = (__instance || 0).children;
            if (children && children.splice) {
              __instance.children = null;
              for (const n of children) {
                if (n && n.nodeType >= 1) {
                  n.__keepInstance038__ = false;
                  _removedElements.addNode(n); // rn54013
                }
              }
              children.length = 0;
            }

            if (__instance.__templateInfo) __instance.__templateInfo = null;

            if (__instance.root) __instance.root = null;

          } catch (e) {
            console.error(e);
          }

          // console.log(3882)
          if (e_) throw e_;
          return r;
        }
      }

    }

    if (ENHANCE_DOMIF_createAndInsertInstance || ENHANCE_DOMIF_TEARDOWN) {

      Object.defineProperty(Object.prototype, 'DomIf', {
        get() {
          return undefined;
        },
        set(nv) {
          if (typeof (nv || 0) !== 'function') return false;
          delete Object.prototype.DomIf;
          this.DomIf = nv;
          setupDomIf(nv);
          return true;
        },
        enumerable: false,
        configurable: true
      });

    }

    Object.defineProperty(Object.prototype, '_lastIf', {
      get() {
        return this[s81];
      },
      set(nv) {
        if (nv === false && this.nodeName === "DOM-IF" && this.__renderDebouncer === null && this[s81] === undefined) {
          // DOM-IF initialization
          nv = null; // avoid (this.if == this._lastIf) primitive type conversion (object vs false)

          this.__xiWB8__ = 2;
          // this.restamp = true;

          const cProto = this.__proto__;
          if (cProto && !cProto.__xiWB7__) {
            cProto.__xiWB7__ = 1;

            // dom-if __template
            // dom-repeat template
            if (FIX_DOM_IF_TEMPLATE && !cProto.__template && !cProto.__template847) {
              cProto.__template847 = true;
              try {
                // note: this is not "_template" in Polymer ( see POLYMER_COMPONENT_DEFINITION )
                Object.defineProperty(cProto, '__template', {
                  get() {
                    const v = this[s84];
                    return (typeof (v || 0) === 'object' && v.deref) ? kRef(v) : v;
                  },
                  set(nv) {
                    if (typeof (nv || 0) === 'object' && !nv.deref) nv = mWeakRef(nv);
                    this[s84] = nv;
                    return true;
                  }
                });
              } catch (e) {
                console.warn(e);
              }

              console.log('FIX_DOM_IF - __template')
            }

            // dom-if __ensureTemplate
            // dom-repeat __ensureTemplatized
            if (FIX_DOM_IF_TEMPLATE && !cProto.__ensureTemplate847 && typeof cProto.__ensureTemplate === 'function' && cProto.__ensureTemplate.length === 0 && this instanceof HTMLElement_ && `${cProto.__ensureTemplate}`.length > 20) {
              // note that "_templateInfo" diffs the different version of DOM-IF

              cProto.__ensureTemplate847 = cProto.__ensureTemplate;
              cProto.__ensureTemplate = function () {
                if (!(this instanceof HTMLElement_) || arguments.length > 0) return this.__ensureTemplate847(...arguments);
                if (!this.__template) {
                  let b;
                  if (this._templateInfo) {
                    b = this;
                  } else {
                    if (!this.__templateCollection011__) this.__templateCollection011__ = this.getElementsByTagName('template');
                    b = this.__templateCollection011__[0];
                    if (!b) {
                      if (!this[wk]) this[wk] = mWeakRef(this);
                      let a = this[wk];
                      let c = new MutationObserver(function () {
                        const domIf = kRef(a);
                        if (domIf) {
                          if (!(domIf.__templateCollection011__ || domIf.getElementsByTagName('template'))[0]) throw Error("dom-if requires a <template> child"); // to be reviewed
                          c.disconnect();
                          domIf.__render();
                          domIf.__templateCollection011__ = null;
                        }
                        c = null;
                        a = null;
                      });
                      c && c.observe(this, {
                        childList: !0
                      });
                      return !1
                    } else {
                      this.__templateCollection011__ = null;
                    }
                  }
                  this.__template = b
                }
                return !0
              }

              console.log('FIX_DOM_IF - __ensureTemplate')

            }


            console.log('FIX_DOM_IF OK', Object.keys(cProto))
          }


          // need to fix __observeEffects
          // this.__observeEffects.if[0].info.method === this.__debounceRender
          const f = () => {

            const __observeEffects = this.__observeEffects;

            if (__observeEffects && __observeEffects.if && isIterable(__observeEffects.if)) {
              for (const effect of __observeEffects.if) {
                const info = effect.info;
                if (info && typeof info.method === 'function') {

                  if (info.method === this.__debounceRender847 || info.method === this.__debounceRender) {
                    info.method = FIX_DOM_IFREPEAT_RenderDebouncerChange_SET_TO_PROPNAME ? '__debounceRender' : this.__debounceRender;
                  }

                }
              }
            }


            if (__observeEffects && __observeEffects.restamp && isIterable(__observeEffects.restamp)) {
              for (const effect of __observeEffects.restamp) {
                const info = effect.info;
                if (info && typeof info.method === 'function') {

                  if (info.method === this.__debounceRender847 || info.method === this.__debounceRender) {
                    info.method = FIX_DOM_IFREPEAT_RenderDebouncerChange_SET_TO_PROPNAME ? '__debounceRender' : this.__debounceRender;
                  }

                }
              }
            }

            // console.log(5881, this.__observeEffects)
          }

        }
        this[s81] = nv;
        return true;
      }
    });


  })();

  const pLoad = new Promise(resolve => {
    if (document.readyState !== 'loading') {
      resolve();
    } else {
      window.addEventListener("DOMContentLoaded", resolve, false);
    }
  });

  const setupXdeadC = (cnt)=>{

    let xdeadc = xdeadc00;
    if(!xdeadc){
      setupSDomWrapper(); // just in case
      const hostElement = cnt.hostElement;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      hostElement.insertAdjacentHTML('beforeend', ttpHTML('<!---->'));
      hostElement.lastChild.replaceWith(el);
      el.insertAdjacentHTML('afterbegin', ttpHTML(`<div></div>`));
      const rid = `xdead_${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}`;
      el.firstElementChild.id = rid;
      cnt.$[rid] = el.firstElementChild;
      cnt.stampDomArray9682_(null, rid, null, false, false, false);

      xdeadc =  cnt.getStampContainer_(rid);
      el.remove();
      xdeadc00 = xdeadc;
      // console.log(xdeadc.__domApi)
      // debugger;
      // const xdeadv = xdeadc.__domApi;
    }

    let xlivec = xlivec00;
    if(!xlivec){
      setupSDomWrapper(); // just in case
      const hostElement = cnt.hostElement;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      hostElement.insertAdjacentHTML('beforeend', ttpHTML('<!---->'));
      hostElement.lastChild.replaceWith(el);
      el.insertAdjacentHTML('afterbegin', ttpHTML(`<div></div>`));
      const rid = `xlive_${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}`;
      el.firstElementChild.id = rid;
      cnt.$[rid] = el.firstElementChild;
      cnt.stampDomArray9682_(null, rid, null, false, false, false);

      xlivec =  cnt.getStampContainer_(rid);
      xlivec00 = xlivec;
      // console.log(xdeadc.__domApi)
      // debugger;
      // const xdeadv = xdeadc.__domApi;
    }

    return xdeadc00;
  }

  let standardWrap_ = null;

  const setupSDomWrapper = () => {

    const sdwProto = ShadyDOM.Wrapper.prototype;

    if (sdwProto.__pseudo__isConnected__ !== null) {
      sdwProto.__pseudo__isConnected__ = null;
      const isConnectedPd = Object.getOwnPropertyDescriptor(sdwProto, 'isConnected');
      if (isConnectedPd && isConnectedPd.get && isConnectedPd.configurable === true) {
        const get = isConnectedPd.get;
        isConnectedPd.get = function () {
          const pseudoVal = this.__pseudo__isConnected__;
          return typeof pseudoVal === 'boolean' ? pseudoVal : reflectApply(get, this, []);
        }
        Object.defineProperty(sdwProto, 'isConnected', { ...isConnectedPd });
      }

      // debugger;
      // new xdeadc.__domApi.constructor(document.createElement('div'));
    }

  }

  // WEAKREF_ShadyDOM

  let mightTeardownShadyDomWrap = () => { };

  MODIFY_ShadyDOM_OBJ && ((WeakRef) => {

    const setupPlainShadyDOM = (b) => {
      (OMIT_ShadyDOM_settings & 1) && (b.inUse === true) && (b.inUse = false);
      (OMIT_ShadyDOM_settings & 2) && (b.handlesDynamicScoping === true) && (b.handlesDynamicScoping = false);
      (OMIT_ShadyDOM_settings & 4) && (b.force === true) && (b.force = false);
      b.patchOnDemand = true;
      b.preferPerformance = true;
      b.noPatch = true;
    }

    const isPlainObject = (b, m) => {
      if (!b || typeof b !== 'object') return false;
      const e = Object.getOwnPropertyDescriptors(b);
      if (e.length <= m) return false;
      let pr = 0;
      for (const k in e) {
        const d = e[k];
        if (!d || d.get || d.set || !d.enumerable || !d.configurable) return false;
        if (!('value' in d) || typeof d.value === 'function') return false;
        pr++;
      }
      return pr > m;
    }

    let b;

    let lz = 0;

    const sdp = Object.getOwnPropertyDescriptor(window, 'ShadyDOM');
    if (sdp && sdp.configurable && sdp.value && sdp.enumerable && sdp.writable) {

      // Brave - ShadyDOM exists before userscripting
      b = sdp.value;

      if (b && typeof b === 'object' && isPlainObject(b, 0)) {
        OMIT_ShadyDOM_EXPERIMENTAL && setupPlainShadyDOM(b);
        lz = 1;
      }

    }


    if (sdp && sdp.configurable && sdp.value && sdp.enumerable && sdp.writable && !sdp.get && !sdp.set) {
    } else if (!sdp) {
    } else {
      console.error('[yt-js-engine-tamer] FIX::ShadyDOM is not applied [ PropertyDescriptor issue ]', sdp);
      return;
    }

    const shadyDOMNodeWRM = new WeakMap();

    console.log('[yt-js-engine-tamer] FIX::ShadyDOM << 01 >>', b);

    const weakWrapperNodeHandlerFn = () => ({
      get() {
        const wv = this[wk];
        if (typeof wv === 'undefined') return undefined;
        let node = kRef(wv);
        if (!node) this[wk] = undefined;
        return node || undefined;
      },
      set(nv) {
        const wv = nv ? (nv[wk] || (nv[wk] = mWeakRef(nv))) : nv;
        this[wk] = wv;
        return true;
      },
      enumerable: true,
      configurable: true
    });


    function weakWrapper(_ShadyDOM) {
      const ShadyDOM = _ShadyDOM;
      if (WEAKREF_ShadyDOM && lz < 3 && typeof WeakRef === 'function' && typeof ShadyDOM.Wrapper === 'function' && ShadyDOM.Wrapper.length === 1 && typeof (ShadyDOM.Wrapper.prototype || 0) === 'object') {
        let nullElement = { node: null };
        Object.setPrototypeOf(nullElement, Element.prototype);
        let p = new ShadyDOM.Wrapper(nullElement);
        let d = Object.getOwnPropertyDescriptor(p, 'node');
        if (d.configurable && d.enumerable && !d.get && !d.set && d.writable && d.value === nullElement && !Object.getOwnPropertyDescriptor(ShadyDOM.Wrapper.prototype, 'node')) {
          Object.defineProperty(ShadyDOM.Wrapper.prototype, 'node', weakWrapperNodeHandlerFn());
          console.log('[yt-js-engine-tamer] FIX::ShadyDOM << WEAKREF_ShadyDOM >>')
        }

      }
      if (typeof (((ShadyDOM || 0).Wrapper || 0).prototype || 0) === 'object') {
        try {
          setupSDomWrapper();
        } catch (e) { }
      }

    }

    let previousWrapStore = null;

    mightTeardownShadyDomWrap = (node) => {
      if (previousWrapStore) previousWrapStore.delete(node);
      if (shadyDOMNodeWRM) shadyDOMNodeWRM.delete(node);
    };

    const standardWrap = function (a) {
      if (a instanceof WeakNodeC) a = a.getNode592177();
      // if(a && a.deref) a= a.deref();
      if(!a) return a;
      if (a instanceof ShadowRoot || a instanceof ShadyDOM.Wrapper) return a;
      if (previousWrapStore) {
        const s = kRef(previousWrapStore.get(a)); // kRef for play safe only
        if (s) {
          previousWrapStore.delete(a);
          shadyDOMNodeWRM.set(a, mWeakRef(s));
        }
      }
      let u = kRef(shadyDOMNodeWRM.get(a));
      if (!u) {
        u = new ShadyDOM.Wrapper(a);
        shadyDOMNodeWRM.set(a, mWeakRef(u));
      }
      return u;
    }

    standardWrap_ = standardWrap;


    function setupWrapFunc(_ShadyDOM) {
      const ShadyDOM = _ShadyDOM;


      const wmPD = Object.getOwnPropertyDescriptor(WeakMap.prototype, 'get');
      if (!(wmPD && wmPD.writable && !wmPD.enumerable && wmPD.configurable && wmPD.value && !wmPD.get && !wmPD.set)) {
        return;
      }
      let mm = new Set();
      const pget = wmPD.value;
      WeakMap.prototype.get = function (a) {
        mm.add(this);
        return a;
      }
      try {
        let nullElement = { node: null };
        Object.setPrototypeOf(nullElement, Element.prototype);
        ShadyDOM.wrapIfNeeded(nullElement)
        ShadyDOM.wrap(nullElement)
      } catch (e) { }
      WeakMap.prototype.get = pget;
      if (mm.size !== 1) {
        mm.clear();
        return;
      }
      const p = mm.values().next().value;
      if (!(p instanceof WeakMap)) return;
      // p.clear();
      // p.get = function (a) { return a }
      // p.set = function (a, b) { return this }
      // console.log(188, window.n2n = mm, window.n2p = p)

      // console.log(34929,p.size)
      previousWrapStore = p;

      if (typeof ShadyDOM.wrap === 'function' && ShadyDOM.wrap.length === 1) {
        ShadyDOM.wrap = function (a) { 0 && console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM) function call - wrap'); return standardWrap(a) }
      }
      if (typeof ShadyDOM.wrapIfNeeded === 'function' && ShadyDOM.wrapIfNeeded.length === 1) {
        ShadyDOM.wrapIfNeeded = function (a) { console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM) function call - wrapIfNeeded'); return standardWrap(a) }
      }

    }

    function setupLZ3(nv) {

      const ShadyDOM = nv;

      const ShadyDOMSettings = ShadyDOM.settings;
      if (!(ShadyDOMSettings.inUse === true && ShadyDOM.inUse === true && (ShadyDOMSettings.handlesDynamicScoping || ShadyDOM.handlesDynamicScoping) === true)) {
        console.log(3719, '[yt-js-engine-tamer] OMIT_ShadyDOM is not applied [02]', window.ShadyDOM);
        return false;
      }

      weakWrapper(ShadyDOM);

      if (OMIT_ShadyDOM_EXPERIMENTAL && lz < 3) {

        setupPlainShadyDOM(ShadyDOMSettings);
        setupPlainShadyDOM(ShadyDOM);

        ShadyDOM.isShadyRoot = function () { console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM) function call - isShadyRoot'); return false; }

        setupWrapFunc(ShadyDOM);
        ShadyDOM.patchElementProto = function () { console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM) function call - patchElementProto') }
        ShadyDOM.patch = function () { console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM) function call - patch') }

        // To be confirmed
        if (OMIT_ShadyDOM_EXPERIMENTAL & 2) {
          ShadyDOM.composedPath = function (e) {
            const t = (e || 0).target || null;
            if (!(t instanceof HTMLElement_)) {
              console.warn(3719, '[yt-js-engine-tamer] (OMIT_ShadyDOM&2) composedPath', t)
            }
            return t instanceof HTMLElement_ ? [t] : [];
          };
        }

      }

    }


    function setupLZ6(nv) {

      const ShadyDOM = nv;

      const ShadyDOMSettings = ShadyDOM.settings;

      if (!(ShadyDOMSettings.inUse === true && ShadyDOM.inUse === true && (ShadyDOMSettings.handlesDynamicScoping || ShadyDOM.handlesDynamicScoping) === true)) {
        console.error(3719, '[yt-js-engine-tamer] OMIT_ShadyDOM is not applied [02]', window.ShadyDOM);
        return false;
      }

      weakWrapper(ShadyDOM);

      if (OMIT_ShadyDOM_EXPERIMENTAL && lz < 3) {

        setupPlainShadyDOM(ShadyDOMSettings);
        setupPlainShadyDOM(ShadyDOM);

        setupWrapFunc(ShadyDOM);

      }

    }

    if (b && typeof b.Wrapper === 'function' && typeof b.settings === 'object' && typeof b.wrap === 'function') {

      const nv = b;

      if (setupLZ6(nv) === false) return;

      lz = 6;

      console.log(3719, '[yt-js-engine-tamer] FIX::ShadyDOM << 02b >>', nv)

      return;
    }

    delete window.ShadyDOM;

    Object.defineProperty(window, 'ShadyDOM', {
      get() {
        return b;
      },
      set(nv) {
        let ret = 0;
        try {
          do {
            if (!nv || !nv.settings) {
              if (lz < 1 && nv && typeof nv === 'object' && isPlainObject(nv, 0)) {
                OMIT_ShadyDOM_EXPERIMENTAL && setupPlainShadyDOM(nv);
                lz = 1;
                break;
              } else {
                console.error(3719, '[yt-js-engine-tamer] FIX::ShadyDOM is not applied [nv:null]', nv);
                break;
              }
            }

            const sdp = Object.getOwnPropertyDescriptor(this || {}, 'ShadyDOM');
            if (!(sdp && sdp.configurable && sdp.get && sdp.set)) {
              console.error(3719, '[yt-js-engine-tamer] OMIT_ShadyDOM is not applied [ incorrect PropertyDescriptor ]', nv);
              break;
            }

            if (setupLZ3(nv) === false) break;

            lz = 3;

            console.log('[yt-js-engine-tamer] FIX::ShadyDOM << 02a >>', nv)

            ret = 1;

          } while (0);
        } catch (e) {
          console.error('[yt-js-engine-tamer] FIX::ShadyDOM << ERROR >>', e)
        }

        if (!ret) b = nv;
        else {
          delete this.ShadyDOM;
          this.ShadyDOM = nv;
        }
        return true;
      },
      enumerable: false,
      configurable: true
    });

  })(typeof WeakRef !== 'undefined' ? WeakRef : function () { });

  if (ENABLE_ASYNC_DISPATCHEVENT) {
    const filter = new Set([
      'yt-action',
      // 'iframe-src-replaced',
      'shown-items-changed',
      'can-show-more-changed', 'collapsed-changed',

      'yt-navigate', 'yt-navigate-start', 'yt-navigate-cache',
      'yt-player-updated', 'yt-page-data-fetched', 'yt-page-type-changed', 'yt-page-data-updated',
      'yt-navigate-finish',

      // 'data-changed','yt-watch-comments-ready'
    ])
    EventTarget.prototype.dispatchEvent938 = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (event) {
      const type = (event || 0).type;
      if (typeof type === 'string' && event.isTrusted === false && (event instanceof CustomEvent) && event.cancelable === false) {
        if (!filter.has(type) && !type.endsWith('-changed')) {
          if (this instanceof Node || this instanceof Window) {
            nextBrowserTick_(() => this.dispatchEvent938(event));
            return true;
          }
        }
      }
      return this.dispatchEvent938(event);
    }
  }

  const fixTimedText = (text) => {
    // FIX_MODERN_TRANSCRIPT_SEGMENTS
    // TBC
    return text;
  };

  // avoid REGEXP testPattern execution in Brave's scriptlet for performance boost
  SCRIPTLET_REMOVE_PRUNE_propNeedles && (async () => {
    // const xhr = new XMLHttpRequest;
    let loadSeq = 0;
    while (loadSeq < 4) {
      const pdOri = Object.getOwnPropertyDescriptor(Map.prototype, 'size');
      if (!pdOri || pdOri.configurable !== true) return;
      let propNeedles = null;
      const pdNew = {
        configurable: true,
        enumerable: true,
        get: function () {
          propNeedles = this;
          if (DEBUG_removePrune) debugger; // to locate Brave scriptlets
          throw new Error();
        }
      }
      Object.defineProperty(Map.prototype, 'size', pdNew);
      try {
        XMLHttpRequest.prototype.open.call(0); // open.call
        // xhr.open.call(null)
      } catch (e) { }
      Object.defineProperty(Map.prototype, 'size', pdOri);
      if (propNeedles) {
        const entries = [...propNeedles.entries()];
        propNeedles.clear();
        console.log('[yt-js-engine-tamer] propNeedles is cleared from scriptlet', entries, propNeedles);
        return;
      }
      if (loadSeq++) return;
      await new Promise(r => nextBrowserTick_(r));
    }
  })();

  if (FIX_XHR_REQUESTING) {

    const responseTextStore = new WeakMap();

    const hURL = typeof URL === "function" ? URL : document.documentElement.getRootNode().defaultView.URL;
    const createObjectURL = hURL.createObjectURL.bind(hURL);

    XMLHttpRequest = (() => {
      const XMLHttpRequest_ = XMLHttpRequest;
      if ('__xmMc8__' in XMLHttpRequest_.prototype) return XMLHttpRequest_;
      const url0 = 'data:text/plain;base64,';
      const c = class XMLHttpRequest extends XMLHttpRequest_ {
        constructor(...args) {
          super(...args);
        }
        open(method, url, ...args) {
          let skip = false;
          // [Intended design] The ads and logging requests are skipped by the substring matching of the whole URL, query string included.
          // They are replaced by an empty data: URL such that YouTube still gets a normal completion. Watch history (/api/stats/ other than qoe and ads) is not skipped.
          if (url instanceof hURL) url = url.href;
          if (!url || typeof url !== 'string') skip = true;
          else if (typeof url === 'string') {
            let turl = url[0] === '/' ? `.youtube.com${url}` : `${url}`;
            if (turl.includes('googleads') || turl.includes('doubleclick.net')) {
              skip = true;
            } else if (turl.includes('.youtube.com/pagead/')) {
              skip = true;
            } else if (turl.includes('.youtube.com/ptracking')) {
              skip = true;
            } else if (turl.includes('.youtube.com/youtubei/v1/log_event?')) {
              skip = true;
            } else if (turl.includes('.youtube.com/api/stats/')) { // /api/stats/
              if (turl.includes('.youtube.com/api/stats/qoe?')) {
                skip = true;
              } else if (turl.includes('.youtube.com/api/stats/ads?')) {
                skip = true;
              } else {
                // skip = true; // for user activity logging e.g. watched videos
              }
            } else if (turl.includes('play.google.com/log')) {
              skip = true;
            } else if (turl.includes('.youtube.com//?')) { // //?cpn=
              skip = true;
            }
          }
          if (!skip) {
            this.__xmMc8__ = 1;
            if (FIX_MODERN_TRANSCRIPT_SEGMENTS && url.includes("youtube.com/api/timedtext?")) {
              const S = this;
              S.__xmMc9__ = 1;
              const pd1 = Object.getOwnPropertyDescriptor(S, "responseText");
              const pd2 = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(S), "responseText");
              if (!pd1 && pd2 && pd2.get && !pd2.set && pd2.configurable && pd2.enumerable) {
                S.__xmMc9__ = 2;

                Object.defineProperty(S, "responseText", {
                  get: () => {
                    if (this.__xmMc9__ === 3) return responseTextStore.get(this);
                    const text = reflectApply(pd2.get, this, []);
                    if (this.__xmMc9__ === 2) {
                      this.__xmMc9__ = 3;
                      responseTextStore.set(this, fixTimedText(text));
                    }
                    return text;
                  },
                  enumerable: true,
                  configurable: true
                });
              }
            }
            return super.open(method, url, ...args);
          } else {
            this.__xmMc8__ = 2;
            return super.open('GET', url0);
          }
        }
        send(...args) {
          if (this.__xmMc8__ === 1) {
            return super.send(...args);
          } else if (this.__xmMc8__ === 2) {
            return super.send();
          } else {
            console.log('[yt-js-engine-tamer]', 'xhr warning');
            return super.send(...args);
          }
        }
      }
      c.prototype.__xmMc8__ = 0;
      prototypeInherit(c.prototype, XMLHttpRequest_.prototype);
      return c;
    })();
  }

  if (REMOVE_BLANK_DUMMY_IFRAME) {
    const evtHandler = (evt) => {
      const target = ((evt || 0).target || 0);
      if (target.nodeName === "IFRAME" && target.getAttribute("sandbox") === "allow-same-origin") {
        const src = target.getAttribute("src") || "";
        if (src.includes("about:blank") && !src.includes("://")) target.remove();
      }
    }
    document.addEventListener("load", evtHandler, { capture: true, passive: true });
    document.addEventListener("error", evtHandler, { capture: true, passive: true });
  }

  // Alternative HACK -> Tabview Youtube
  if ((DISABLE_COOLDOWN_SCROLLING & 1) && typeof EventTarget.prototype.addEventListener52178 !== 'function' && typeof EventTarget.prototype.addEventListener === 'function') {

    // ---- << this.overscrollConfig HACK >>  -----

    // 2024.04.19 - Playlist in Single Column Mode cannot be scrolled correctly.

    /*

      ;function gZb(a, b) {
          b = void 0 === b ? !0 : b;
          a.addEventListener("wheel", hZb);
          a.overscrollConfig = {
              cooldown: b
          }
      }
      function iZb(a) {
          a.overscrollConfig = void 0;
          a.removeEventListener("wheel", hZb)
      }
      function hZb(a) {
          var b = a.deltaY
            , c = a.target
            , d = null;
          if (window.Polymer && window.Polymer.Element) {
              if (c = a.path || a.composedPath && a.composedPath()) {
                  c = g(c);
                  for (var e = c.next(); !e.done && (e = e.value,
                  !jZb(e, b)); e = c.next())
                      if (e.overscrollConfig) {
                          d = e;
                          break
                      }
              }
          } else
              for (; c && !jZb(c, b); ) {
                  if (c.overscrollConfig) {
                      d = c;
                      break
                  }
                  c = c.parentElement
              }
          d && (b = d.overscrollConfig,
          b.cooldown ? (d = a.deltaY,
          c = b.lastDeltaY || 0,
          b.lastDeltaY = d,
          e = b.lastStopped || 0,
          c && e && 0 < c == 0 < d ? Math.abs(c) >= Math.abs(d) ? (d = e + 1200,
          c = !1) : (d = e + 600,
          c = !0) : (d = Date.now() + 600,
          c = !0),
          d > Date.now() && (a.preventDefault(),
          c && (b.lastStopped = Date.now()))) : a.preventDefault())
      }
    */

    let wheelHandler = function (a) {
      if (window.Polymer && window.Polymer.Element) {
        let c;
        if (c = a.path || a.composedPath && a.composedPath()) {
          for (const e of c) {
            const cnt = insp(e);
            if (e.overscrollConfig) e.overscrollConfig = void 0;
            if (cnt.overscrollConfig) cnt.overscrollConfig = void 0;
          }
        }
      } else {
        let e = a.target;
        for (; e instanceof Element; e = e.parentElement) {
          const cnt = insp(e);
          if (e.overscrollConfig) e.overscrollConfig = void 0;
          if (cnt.overscrollConfig) cnt.overscrollConfig = void 0;
        }
      }
    };

    let checkWheelListenerObjs = null;

    let getObjsFn = () => {
      let euyVal = 0;
      const eukElm = {};
      Object.setPrototypeOf(eukElm, HTMLElement_.prototype);
      const euzObj = new Proxy(eukElm, {
        get(target, prop) {
          throw `ErrorF31.get(${prop})`
        },
        set(target, prop, value) {
          throw `ErrorF33.set(${prop}, ${value})`
        }
      });
      const euxElm = new Proxy(eukElm, {
        get(target, prop) {
          if (prop === 'scrollTop') {
            euyVal = euyVal | 8;
            return 0;
          }
          if (prop === 'overscrollConfig') {
            euyVal = euyVal | 16;
            return void 0;
          }
          if (prop === 'scrollHeight' || prop === 'clientHeight' || prop === 'offsetHeight') {
            return 640;
          }
          if (prop === 'scrollLeft') {
            euyVal = euyVal | 8;
            return 0;
          }
          if (prop === 'scrollWidth' || prop === 'clientWidth' || prop === 'offsetWidth') {
            return 800;
          }
          throw `ErrorF45.get(${prop})`
        },
        set(target, prop, value) {
          throw `ErrorF47.set(${prop}, ${value})`
        }
      });
      const eukEvt = {};
      Object.setPrototypeOf(eukEvt, WheelEvent.prototype);
      const euyEvt = new Proxy(eukEvt, {
        get(target, prop) {
          if (prop === 'deltaY' || prop === 'deltaX') {
            euyVal = euyVal | 1;
            return -999;
          }
          if (prop === 'target' || prop === 'currentTarget') {
            euyVal = euyVal | 2;
            return euxElm
          }
          if (prop === 'path' || prop === 'composedPath') {
            euyVal = euyVal | 2;
            return [euxElm]
          }
          throw `ErrorF51.get(${prop})`
        },
        set(target, prop, value) {
          throw `ErrorF53.set(${prop}, ${value})`
        }
      });
      const setVal = (v) => {
        euyVal = v;
      }
      const getVal = () => {
        return euyVal;
      }
      return { euzObj, euyEvt, setVal, getVal };
    }

    // [Intended design] The listener is executed once with a fake event to see which properties it reads, as the minified names always change.
    // Only the listeners containing "overscrollConfig" are executed. The fake objects throw for any unexpected access.
    let checkWheelListener = (callback) => {

      if (!`${callback}`.includes('overscrollConfig')) return 'IGNORE'; // the listener is executed below, so skip the listeners not related

      let callbackIdentifier = '';

      let res = null;
      try {
        const { euzObj, euyEvt, getVal, setVal } = checkWheelListenerObjs || (checkWheelListenerObjs = getObjsFn());
        setVal(0);
        const r = reflectApply(callback, euzObj, [euyEvt]);
        if (r !== void 0) throw 'ErrorF99';
        throw `RESULT${getVal()}`;
      } catch (e) {
        res = e;
      }

      res = `${res}` || `${null}`;
      if (res.length > 20) res = `${res.substring(0, 20)}...`;

      callbackIdentifier = res;
      if (callbackIdentifier === 'RESULT27') 0;
      else if (callbackIdentifier === 'RESULT0') {
        // a.isSearch && !a.disableWheelScroll && B("desktop_enable_dmpanel_wheel_scroll")
      } else if (callbackIdentifier.startsWith('RESULT')) {
        console.log('wheel eventListener - RESULT', callbackIdentifier, callback)
      }
      return callbackIdentifier;

    };

    let callbackFound = false;
    EventTarget.prototype.addEventListener52178 = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, callback, option = void 0) {
      // M-youtube-js-engine-tamer.52178
      if (type === 'wheel' && !option && typeof callback === 'function' && callback.length === 1) {
        // (( match with signature `a.addEventListener("wheel", hZb);` )) [subject to further review]
        const callbackIdentifier = callback.yaujmoms || (callbackFound ? 'IGNORE' : (callback.yaujmoms = checkWheelListener(callback)));
        // RESULTXX / ErrorFXX / Other...
        if (callbackIdentifier === 'RESULT27') {
          this.overscrollConfigDisable = true;
          if (!callbackFound) {
            callbackFound = true; // suppose only one function is assigned to overscrollConfig cooldown [no function binding]
            getObjsFn = checkWheelListener = null;
            checkWheelListenerObjs = null;
            wheelHandler = null;
          }
          return void 0;
        } else if (!callbackFound && !this.overscrollConfigDisable) {
          this.overscrollConfigDisable = true;
          this.addEventListener52178('wheel', wheelHandler, { passive: false });
        }
      }
      return this.addEventListener52178(type, callback, option);
    };

    // ---- << this.overscrollConfig HACK >>  -----

    if ((DISABLE_COOLDOWN_SCROLLING & 2) && !isChatRoomURL) {
      pLoad.then(() => {
        addNewCSS("ytd-live-chat-frame#chat{overscroll-behavior:contain;}");
      });
    }

  }

  const check_for_set_key_order = (() => {

    let mySet = new Set();

    mySet.add("value1");
    mySet.add("value2");
    mySet.add("value3");

    // Function to convert Set values to an array
    function getSetValues(set) {
      return Array.from(set.values());
    }

    // Function to test if the Set maintains insertion order
    function testSetOrder(set, expectedOrder) {
      let values = getSetValues(set);
      return expectedOrder.join(',') === values.join(',');
    }

    // Test 1: Initial order
    if (mySet.values().next().value !== "value1") return false;
    if (!testSetOrder(mySet, ["value1", "value2", "value3"])) return false;

    // Test 2: After deleting an element
    mySet.delete("value2");
    if (mySet.values().next().value !== "value1") return false;
    if (!testSetOrder(mySet, ["value1", "value3"])) return false;

    // Test 3: After re-adding a deleted element
    mySet.add("value2");
    if (mySet.values().next().value !== "value1") return false;
    if (!testSetOrder(mySet, ["value1", "value3", "value2"])) return false;

    // Test 4: After adding a new element
    mySet.add("value4");
    if (mySet.values().next().value !== "value1") return false;
    if (!testSetOrder(mySet, ["value1", "value3", "value2", "value4"])) return false;

    // Test 5: Delete+Add
    mySet.delete("value1");
    mySet.delete("value3");
    mySet.add("value3");
    mySet.add("value1");
    if (mySet.values().next().value !== "value2") return false;
    if (!testSetOrder(mySet, ["value2", "value4", "value3", "value1"])) return false;

    return true;
  })();


  // const qm47 = Symbol();
  // const qm57 = Symbol();
  const qm53 = Symbol();
  const qn53 = Symbol();


  const ump3 = new WeakMap();

  const stp = document.createElement('noscript');
  stp.id = 'weakref-placeholder';

  PROP_OverReInclusion_AVOID && (() => {


    if (typeof HTMLElement_.prototype.hasOwnProperty72 === 'function' || typeof HTMLElement_.prototype.hasOwnProperty !== 'function') return;
    const f = HTMLElement_.prototype.hasOwnProperty72 = HTMLElement_.prototype.hasOwnProperty;
    let byPassVal = null;
    let byPassCount = 0;
    let mmw = new Set();

    const sharedAccessors = Symbol();
    const noSharedAccessors = new Set();

    /**
     * YouTube: a.hasOwnProperty(b) || Object.defineProperty(a, b, { get() { ... this.polymerController[b] ... }, set(d) { ... } })
     * The getters & setters only work with `this`, but they keep `a`. Therefore they are taken from a blank element instead of an element on the page.
     */
    const shareAccessors = (element) => {
      const eProto = Reflect.getPrototypeOf(element);
      eProto[sharedAccessors] = noSharedAccessors;
      const cnt = element.polymerController;
      if (!cnt || cnt === element || !element.loggingStatus) return;
      const blank = document.createElement(element.localName);
      if (Reflect.getPrototypeOf(blank) !== eProto) return;
      const shared = new Set();
      const descriptors = Object.getOwnPropertyDescriptors(blank);
      for (const prop in descriptors) {
        const { get, set } = descriptors[prop];
        if (get && set) {
          if (!reflectApply(f, eProto, [prop])) {
            Object.defineProperty(eProto, prop, { get, set, enumerable: false, configurable: true });
            shared.add(prop);
          }
        } else if (descriptors[prop].configurable && prop !== 'is') {
          delete blank[prop];
        }
      }
      eProto[sharedAccessors] = shared;
    };

    const countElement = (element, eProto) => {
      let o = eProto[sharedAccessors];
      if (!o || !reflectApply(f, eProto, [sharedAccessors])) o = eProto[sharedAccessors] = { count: 0, last: null };
      if (o.last && kRef(o.last) === element) return;
      o.last = mWeakRef(element);
      if (++o.count === 3) {
        Promise.resolve(element).then(shareAccessors).catch(console.warn);
      }
    };

    HTMLElement_.prototype.hasOwnProperty = function (prop) {
      if (arguments.length !== 1) return reflectApply(f, this, arguments);
      if (byPassVal !== null && typeof prop === 'string') {

        if (PROP_OverReInclusion_LIST.has(prop)) {
          byPassCount++;
          return byPassVal;
        }
        PROP_OverReInclusion_DEBUGLOG && mmw.add(prop);

      }
      if (SHARE_COMPONENT_ACCESSORS && typeof prop === 'string') {
        const shared = this[sharedAccessors];
        if (shared instanceof Set) {
          if (shared.has(prop)) return true;
        } else {
          const eProto = Reflect.getPrototypeOf(this);
          if (eProto !== HTMLElement_.prototype) countElement(this, eProto);
        }
      }
      return this.hasOwnProperty72(prop);
    };


    /*


            z.prototype.forwardDynamicProps = function() {
                var B = m(this.inst);
                B = h(B);
                for (var F = B.next(); !F.done; F = B.next()) {
                    var H = h(F.value);
                    F = H.next().value;
                    H = H.next().value;
                    my(this, F, H);
                    r(b) && !ly(F) && Wua(this.inst, F)
                }
            }

            */



    let byPassZeroShowed = false;
    const forwardDynamicPropsGeneral = function () {
      byPassVal = true;
      byPassCount = 0;
      PROP_OverReInclusion_DEBUGLOG && mmw.clear();
      const ret = this.forwardDynamicProps72();
      byPassVal = null;
      if (byPassCount === 0 && !byPassZeroShowed) {
        byPassZeroShowed = true;
        console.log('[yt-js-engine-tamer] byPassCount = 0 in forwardDynamicProps')
      }
      byPassCount = 0;
      if (PROP_OverReInclusion_DEBUGLOG && mmw.size > 0) {
        console.log(399, '[yt-js-engine-tamer]', [...mmw]);
        mmw.clear();
      }
      return ret;
    };

    const propCheck = (proto) => {
      if (typeof (proto || 0) == 'object' && typeof proto.forwardDynamicProps === 'function' && typeof proto.forwardDynamicProps72 !== 'function') {
        proto.forwardDynamicProps72 = proto.forwardDynamicProps;
        if (proto.forwardDynamicProps.length === 0) {
          proto.forwardDynamicProps = forwardDynamicPropsGeneral;
        }
      }
    };

    const valMap = new WeakMap();
    Object.defineProperty(HTMLElement_.prototype, 'didForwardDynamicProps', {
      get() {
        propCheck(this.constructor.prototype);
        return valMap.get(this);
      },
      set(nv) {
        propCheck(this.constructor.prototype);
        valMap.set(this, nv);
        return true;
      },
      enumerable: false,
      configurable: true

    });

    promiseForCustomYtElementsReady.then(() => {
      if (typeof customElements !== 'object' || typeof customElements.define72 === 'function' || typeof customElements.define !== 'function') return;
      if (customElements.define.length !== 2) return;
      customElements.define72 = customElements.define;
      customElements.define = function (b, w) {
        propCheck(w.prototype);
        const ret = this.define72(b, w);
        return ret;
      }
    });

  })();

  if (FIX_FlexibleItemSizing) { // for youtube flow chat

    const flexibleItemListMo = new MutationObserver((mutations) => {
      // cnt.onStamperFinished
      // cnt.maybeUpdateFlexibleMenu
      const set = new Set();
      for (const mutation of mutations) {
        if (mutation && ((mutation.addedNodes || 0).length > 0 || (mutation.removedNodes || 0).length > 0)) {
          set.add(mutation.target);
        }
      }
      for (const s of set) {
        const cnt = insp(s);
        if (typeof cnt.maybeUpdateFlexibleMenuImpl === 'function') {
          cnt.maybeUpdateFlexibleMenuImpl();
        } else if (typeof cnt.maybeUpdateFlexibleMenu === 'function') {
          cnt.maybeUpdateFlexibleMenu();
        } else if (typeof cnt.onStamperFinished === 'function') {
          cnt.onStamperFinished();
        }
      }
      set.clear();
    });

    let checkConfig = true;
    const selector = 'ytd-menu-renderer[has-flexible-items]:not([b289ad])';
    const flexibleItemDocMo = new MutationObserver((mutations) => {
      let check = document.querySelector(selector);
      if (check) {
        for (const s of document.querySelectorAll(selector)) {
          s.setAttribute('b289ad', '');
          flexibleItemListMo.observe(s, { subtree: false, childList: true });
          s.appendChild(document.createComment('.')).remove();
        }
      }

      if (checkConfig) {
        const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
        if (config && config.EXPERIMENT_FLAGS) {
          checkConfig = false;
          config.EXPERIMENT_FLAGS.web_fix_missing_action_buttons = true;
          console.log('[yt-js-engine-tamer] web_fix_missing_action_buttons fix applied');
        }
      }
    });
    flexibleItemDocMo.observe(document, { subtree: true, childList: true });

  }




  const observablePromise = (proc, timeoutPromise) => {
    let promise = null;
    return {
      obtain() {
        if (!promise) {
          promise = new Promise(resolve => {
            let mo = null;
            const f = () => {
              let t = proc();
              if (t) {
                if (mo) {
                  mo.disconnect();
                  mo.takeRecords();
                  mo = null;
                }
                resolve(t);
              }
            }
            mo = new MutationObserver(f);
            mo.observe(document, { subtree: true, childList: true })
            f();
            timeoutPromise && timeoutPromise.then(() => {
              if (mo) {
                mo.disconnect();
                mo.takeRecords();
                mo = null;
              }
              resolve(null)
            });
          });
        }
        return promise
      }
    }
  }


  if (HOOK_ACTIVE_MODULES_fetchUpdatedMetadata) {
    observablePromise(() => {
      const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
      if (config && config.EXPERIMENT_FLAGS) {
        config.EXPERIMENT_FLAGS.web_watch_get_updated_metadata_manager = true;
        console.log('[yt-js-engine-tamer] web_watch_get_updated_metadata_manager fix applied');
        return true;
      }
    }).obtain();
  }

  if (FIX_perfNow) {
    observablePromise(() => {
      const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
      if (config && config.EXPERIMENT_FLAGS) {
        config.EXPERIMENT_FLAGS.web_ensure_monotonic_history_timestamps = true;
        console.log('[yt-js-engine-tamer] web_ensure_monotonic_history_timestamps fix applied');
        return true;
      }
    }).obtain();
  }

  if (FIX_FLATTENED_NODES_LEAKAGE && !isChatRoomURL) {
    // YouTube: w = Object.assign([], { __wiz_RqMYM: { flattened: [] } }); KS(() => { ... w.__wiz_RqMYM.flattened = p; w[0] = n; ... })
    // The outer component (If) copies the nodes of the inner component (For) to its `flattened`. When only the inner one is updated, the removed nodes are still in the copy.
    // `flattened` is only read immediately after it is written. w[0] is always up to date.

    const flatten = (node, result) => {
      if (node instanceof Array) {
        for (const e of node) flatten(e, result);
      } else if (node instanceof Node) {
        result.push(node);
      }
      return result;
    };

    let pending = [];
    const release = () => {
      const arr = pending;
      pending = [];
      for (const o of arr) o.nodes = null;
    };

    class FlattenedNodes {
      constructor(owner, nodes) {
        this.owner = owner;
        this.nodes = null;
        this.flattened = nodes;
      }
      get flattened() {
        return this.nodes || flatten(this.owner[0], []);
      }
      set flattened(nodes) {
        if (!this.nodes && pending.push(this) === 1) Promise.resolve().then(release);
        this.nodes = nodes;
      }
    }

    // Array.prototype cannot be used here because YouTube checks `"__wiz_RqMYM" in N`
    const assign = Object.assign;
    let logged = false;
    Object.assign = function (target, source) {
      const r = reflectApply(assign, this, arguments);
      if (arguments.length === 2 && source && target instanceof Array && target.length === 0) {
        for (const key in source) {
          const nodes = key.startsWith('__wiz_') && (source[key] || 0).flattened;
          if (nodes instanceof Array) {
            target[key] = new FlattenedNodes(target, nodes);
            if (!logged) {
              logged = true;
              console.log('[yt-js-engine-tamer] FIX_FLATTENED_NODES_LEAKAGE fix applied');
            }
          }
        }
      }
      return r;
    };
  }

  // document.hidden can be modified by other scripts at any time (e.g. background playback), so the native getter is used.
  const pdHiddenGet = (Object.getOwnPropertyDescriptor(Document.prototype, 'hidden') || 0).get;
  const isPageHidden = () => reflectApply(pdHiddenGet, document, []);
  const visibilityHandlers = new Set();
  let checkLockRelease = null; // the function of the player to decide whether the lock can be given back

  if ((FIX_HIDDEN_TAB_WEB_LOCK || FIX_IDLE_DATABASE_CONNECTIONS) && pdHiddenGet) {
    const runVisibilityHandlers = () => {
      for (const handler of visibilityHandlers) {
        try {
          handler();
        } catch (e) {
          console.warn(e);
        }
      }
    };
    reflectApply(pureAddEventListener, document, ['visibilitychange', (evt) => {
      runVisibilityHandlers();
    }]);
    // The event can be blocked by other scripts, but the performance entries are still available.
    if (typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('visibility-state')) {
      new PerformanceObserver(runVisibilityHandlers).observe({ type: 'visibility-state' });
    }
  }

  if (FIX_HIDDEN_TAB_WEB_LOCK && pdHiddenGet && typeof LockManager === 'function' && typeof AbortController === 'function') {

    // YouTube (player/offline.js): the tab with the lock "woffle_orchestration_leader:<user>" manages the offline downloads.
    // It gives the lock back after 60s in the background if no download is running, but the other tabs are still in the queue, or get the lock one by one.
    // So only the visible tab can be in the queue.
    // For the lock already obtained, YouTube decides when it is given back. See checkLockRelease.
    const lockRequest = LockManager.prototype.request;
    let logged = false;

    const visible = () => new Promise(resolve => {
      const handler = () => {
        if (isPageHidden()) return;
        visibilityHandlers.delete(handler);
        resolve();
      };
      visibilityHandlers.add(handler);
    });

    // YouTube only checks when document.visibilityState is changed, or a download is finished.
    // Check again regularly because the previous check might be done before the download is finished.
    const holdLock = async (lock, callback, check) => {
      let timer = 0;
      const handler = () => {
        clearTimeout(timer);
        try {
          check();
        } catch (e) {
          console.warn(e); // the lock is still in use
        }
        timer = isPageHidden() ? setTimeout(handler, 90000) : 0; // longer than the 60s of YouTube
      };
      try {
        const promise = callback(lock);
        if (check) {
          visibilityHandlers.add(handler);
          handler();
        }
        return await promise;
      } finally {
        visibilityHandlers.delete(handler);
        clearTimeout(timer);
      }
    };

    const requestWhenVisible = async (lockManager, name, options, callback) => {
      const check = checkLockRelease; // the lock is requested by the constructor right after the subscription
      for (; ;) {
        if (isPageHidden()) {
          if (!logged) {
            logged = true;
            console.log('[yt-js-engine-tamer] FIX_HIDDEN_TAB_WEB_LOCK fix applied');
          }
          await visible();
        }
        const controller = new AbortController();
        let granted = false;
        const handler = () => {
          if (isPageHidden()) controller.abort();
        };
        visibilityHandlers.add(handler);
        try {
          return await reflectApply(lockRequest, lockManager, [name, { ...options, signal: controller.signal }, (lock) => {
            granted = true;
            visibilityHandlers.delete(handler);
            return holdLock(lock, callback, check || checkLockRelease);
          }]);
        } catch (e) {
          if (granted || !controller.signal.aborted) throw e;
        } finally {
          visibilityHandlers.delete(handler);
        }
      }
    };

    LockManager.prototype.request = function (name, options, callback) {
      if (typeof name === 'string' && name.startsWith('woffle_orchestration_leader:') && typeof callback === 'function' && !(options || 0).signal && !(options || 0).ifAvailable && !(options || 0).steal) {
        return requestWhenVisible(this, name, options, callback);
      }
      return reflectApply(lockRequest, this, arguments);
    };

    /*

      // e03ac44d @ 2026.12.31 - offline.js
      // X6: no download (L), no action (J), initialized (D) and in the background -> give the lock back after 60s

      X6 = function(a) {
          a.L && a.J && a.D && a.visibility.isBackground() ? a.C.j(6E4) : a.C.stop()
      }
      this.visibility.subscribe("visibilitystatechange", () => { this.onVisibilityChange() }) // -> X6

    */

    // isBackground() reads document.visibilityState, which might be always "visible" due to other scripts. Then the lock is never given back.
    // document.visibilityState is not touched. The actual state is only given to this check.
    const fixSubscribe = (proto) => {
      const subscribe = proto.subscribe;
      proto.subscribe = function (type, fn) {
        if (type === 'visibilitystatechange' && typeof fn === 'function' && typeof this.isBackground === 'function' && `${fn}`.includes('this.onVisibilityChange()')) {
          const visibility = this;
          checkLockRelease = () => {
            const pd = Object.getOwnPropertyDescriptor(visibility, 'isBackground');
            visibility.isBackground = isPageHidden;
            try {
              fn();
            } finally {
              delete visibility.isBackground;
              if (pd) Object.defineProperty(visibility, 'isBackground', pd);
            }
          };
        }
        return reflectApply(subscribe, this, arguments);
      };
    };

    const fixPlayerSubscribe = (_yt_player) => {
      let found = false;
      for (const k of Reflect.ownKeys(_yt_player)) {
        const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;
        const proto = typeof v === 'function' ? v.prototype : null;
        if (proto && objectHasOwn(proto, 'subscribe') && objectHasOwn(proto, 'publish') && objectHasOwn(proto, 'unsubscribeByKey') && proto.subscribe.length === 3) {
          found = true;
          fixSubscribe(proto);
        }
      }
      if (!found) console.warn('[yt-js-engine-tamer] FIX_HIDDEN_TAB_WEB_LOCK: subscribe is not found');
    };

    // The player and its lock are created in the same task as the player script, so MutationObserver is too late.
    // The visibility object of the player calls document.addEventListener('visibilitychange', ...) first.
    if (!isChatRoomURL) {
      const addEventListener = EventTarget_F.prototype.addEventListener;
      let done = false;
      const addEventListenerForPlayer = function (type, handler, option) {
        if (!done && type === 'visibilitychange' && this === document && typeof (window._yt_player || 0) === 'object') {
          done = true;
          if (EventTarget_F.prototype.addEventListener === addEventListenerForPlayer) EventTarget_F.prototype.addEventListener = addEventListener;
          fixPlayerSubscribe(window._yt_player);
        }
        return reflectApply(addEventListener, this, arguments);
      };
      EventTarget_F.prototype.addEventListener = addEventListenerForPlayer;
    }

  }

  if (FIX_IDLE_DATABASE_CONNECTIONS && pdHiddenGet && typeof IDBFactory === 'function' && typeof IDBVersionChangeEvent === 'function') {

    // YouTube caches every connection and only closes it by its "versionchange" handler, which also clears the cache such that the next use opens the database again.
    // Direct db.close() is not used because the cache would keep the closed connection, and all later transactions fail.
    // "swpushnotificationsdb" is excluded because YouTube has no such handler for it.
    const databaseNames = new Set(['YtIdbMeta', 'LogsDatabaseV2', 'PersistentEntityStoreDb', 'ServiceWorkerLogsDatabase', 'yt-idb-pref-storage', 'yt-it-response-store', 'yt-player-local-media', 'ytGcfConfig']);
    const IDLE_TIME = 20000;
    const connections = new Map(); // IDBDatabase -> last used time
    let timer = 0;
    let logged = false;

    // [Intended design] No tracking of active transactions or explicit close() is required.
    // db.close() waits for the running transactions to complete, and closing a closed connection has no effect.
    const closeIdleConnections = () => {
      timer = 0;
      if (!isPageHidden()) return;
      const now = performance.now();
      for (const [db, lastUsed] of connections) {
        if (now - lastUsed < IDLE_TIME - 1000) continue;
        connections.delete(db);
        db.dispatchEvent(new IDBVersionChangeEvent('versionchange', { oldVersion: db.version, newVersion: db.version }));
        if (!logged) {
          logged = true;
          console.log('[yt-js-engine-tamer] FIX_IDLE_DATABASE_CONNECTIONS fix applied');
        }
      }
      schedule();
    };

    const schedule = () => {
      if (!timer && connections.size > 0 && isPageHidden()) timer = setTimeout(closeIdleConnections, IDLE_TIME);
    };

    const onOpened = (evt) => {
      const db = evt.target.result;
      connections.set(db, performance.now());
      db.addEventListener('close', () => connections.delete(db)); // closed by the browser
      schedule();
    };

    const dbOpen = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name) {
      const request = reflectApply(dbOpen, this, arguments);
      if (typeof name === 'string' && databaseNames.has(name.split(':', 1)[0])) request.addEventListener('success', onOpened);
      return request;
    };

    const dbTransaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function () {
      if (connections.has(this)) connections.set(this, performance.now());
      return reflectApply(dbTransaction, this, arguments);
    };

    visibilityHandlers.add(schedule);

  }

  if ((HISTORY_CACHE_MAX_PAGES > 0 || FIX_HISTORY_WRONG_PAGE) && !isChatRoomURL) {

    // YouTube: when a page has to be requested again for Back/Forward, the data of the page being left is saved to the entry of the requested page.
    // It is replaced after the page is loaded. If the user leaves before that, the entry keeps the wrong page.
    const fixHistoryCache = (cache) => {
      const cacheSet = cache.set;
      if (typeof cacheSet !== 'function' || cacheSet.length !== 2) return;
      const entryTimes = new WeakMap(); // page data -> the history entry which it is saved to
      let wrongData = null;
      let wrongEntryTime = 0;
      const isCurrentURL = (url) => {
        const u = new URL(url, location.origin);
        return u.pathname === location.pathname && u.search === location.search;
      };
      cache.set = function (entryTime, snapshot) {
        const data = (snapshot || 0).rootData;
        if (data && typeof data === 'object') {
          if (data === wrongData && entryTime === wrongEntryTime) return;
          const savedEntryTime = entryTimes.get(data);
          if (savedEntryTime && savedEntryTime !== entryTime && entryTime === (history.state || 0).entryTime && typeof data.url === 'string' && !isCurrentURL(data.url)) {
            wrongData = data;
            wrongEntryTime = entryTime;
            return;
          }
          entryTimes.set(data, entryTime);
        }
        return reflectApply(cacheSet, this, arguments);
      };
      console.log('[yt-js-engine-tamer] FIX_HISTORY_WRONG_PAGE fix applied');
    };

    // YouTube: constructor(...g) { super(...g); this.historyEntryTime = 0; this.historySnapshotCache = this.createHistoryCache() }
    Object.defineProperty(Object.prototype, 'historySnapshotCache', {
      get() {
        return undefined;
      },
      set(nv) {
        Object.defineProperty(this, 'historySnapshotCache', { value: nv, writable: true, enumerable: true, configurable: true });
        if (nv && nv.maxSize > 0 && nv.timeToDataCache instanceof Map) {
          delete Object.prototype.historySnapshotCache;
          if (HISTORY_CACHE_MAX_PAGES > 0 && nv.maxSize > HISTORY_CACHE_MAX_PAGES) {
            nv.maxSize = HISTORY_CACHE_MAX_PAGES + 1; // the current page is also saved when the user goes back
            console.log(`[yt-js-engine-tamer] historySnapshotCache.maxSize = ${HISTORY_CACHE_MAX_PAGES}`);
          }
          FIX_HISTORY_WRONG_PAGE && fixHistoryCache(nv);
        }
      },
      enumerable: false,
      configurable: true
    });
  }

  FIX_SEARCH_PAGE_TITLE && !isChatRoomURL && whenCEDefined('ytd-search').then(() => {
    // YouTube: ytd-search updates the title only in dataChanged(). The data is not changed when the user goes back to the same results.
    const cProto = insp(document.createElement('ytd-search')).constructor.prototype; // the methods are not available before the first element is created
    const loadPage_ = cProto.loadPage_;
    if (typeof loadPage_ !== 'function' || loadPage_.length !== 1 || typeof cProto.updateTitle !== 'function' || cProto.updateTitle.length !== 0) {
      console.warn('[yt-js-engine-tamer] FIX_SEARCH_PAGE_TITLE is not applied. YouTube engine changed.');
      return;
    }
    cProto.loadPage_ = function (data) {
      const isSameData = data && this.data === data;
      const r = reflectApply(loadPage_, this, arguments);
      if (isSameData) this.updateTitle();
      return r;
    };
    console.log('[yt-js-engine-tamer] FIX_SEARCH_PAGE_TITLE fix applied');
  });

  FIX_DOM_REPEAT_TEMPLATE_LEAKAGE && whenCEDefined('dom-repeat').then(() => {
    // YouTube: templateInfo.templatizeInstanceClass is created once for each template.
    // Its forwardHostProp & notifyInstanceProp keep the dom-repeat which creates the class. Let a blank dom-repeat create it.
    const proto = customElements.get('dom-repeat').prototype;
    const ensureTemplatized = proto.__ensureTemplatized;
    if (typeof ensureTemplatized !== 'function' || ensureTemplatized.length !== 0) return;

    const createTemplateClass = (owner) => {
      const template = owner._templateInfo ? null : owner.querySelector('template');
      const templateInfo = (template || owner)._templateInfo;
      if (!templateInfo || templateInfo.templatizeInstanceClass) return;
      const blank = document.createElement('dom-repeat');
      const source = template ? blank.appendChild(document.createElement('template')) : blank;
      source._templateInfo = templateInfo;
      source.__dataHost = (template || owner).__dataHost;
      blank.as = owner.as;
      blank.indexAs = owner.indexAs;
      blank.itemsIndexAs = owner.itemsIndexAs;
      blank.mutableData = owner.mutableData;
      reflectApply(ensureTemplatized, blank, []);
      blank.__ctor = blank.template = source.__templatizeOwner = source.__dataHost = null;
    };

    proto.__ensureTemplatized = function () {
      if (!this.__ctor) {
        try {
          createTemplateClass(this);
        } catch (e) {
          console.warn('[yt-js-engine-tamer] FIX_DOM_REPEAT_TEMPLATE_LEAKAGE', e);
        }
      }
      return reflectApply(ensureTemplatized, this, arguments);
    };
  }).catch(console.warn);

  if (FIX_STAMPER_CACHE_LEAKAGE) {
    observablePromise(() => {
      const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
      if (config && config.EXPERIMENT_FLAGS) {
        config.EXPERIMENT_FLAGS.web_stamper_release_mutation_cache_on_unmount = true;
        console.log('[yt-js-engine-tamer] web_stamper_release_mutation_cache_on_unmount fix applied');
        return true;
      }
    }).obtain();
  }


  if (FIX_ROLLING_NUMBER_UPDATE) {


    observablePromise(() => {
      if (typeof customElements === 'undefined') return;
      const ce = customElements.get('yt-animated-rolling-number');
      if (!ce) return;
      return ce.prototype;
    }).obtain().then(async (cProto) => {

      const p = document.createElement('yt-animated-rolling-number');

      const frag = document.createDocumentFragment();
      frag.appendChild(p);
      const pDoc = document.implementation.createHTMLDocument();
      pDoc.body.appendChild(frag);

      let p88 = p;

      const __instance = await observablePromise(() => {
        const __instance = (p88 || 0).__instance;
        if (__instance && __instance.render) return __instance;
      }).obtain();
      p88 = null;

      const itProto = Reflect.getPrototypeOf(__instance);

      try {
        p.remove();
      } catch (e) { }

      if (itProto.render && !itProto.render37 && itProto.render.length === 1) {

        const rnWeakMap = new WeakMap();

        itProto.render37 = itProto.render;
        itProto.render = function (t) {

          const el = this.el;
          const isHookCounterValid = !("hookCounter" in this) || this.hookCounter >= 1;
          if (!el || !t || !(isHookCounterValid && !this.__unmounted) || (t.numberText === "" && t.numberValue === undefined)) {
            rnWeakMap.delete(this);
            if (el) {
              el.__lastCharacter353__ = undefined;
              el.__lastNumberValue353__ = undefined;
              el.__lastNumberText353__ = undefined;
              el.__lastFireTime491__ = undefined;
            }
            const r = this.render37(t);
            return r;
          }

          let rnt = rnWeakMap.get(this);
          if (!rnt) rnWeakMap.set(this, (rnt = {}));

          // (this.xCounter = (this.xCounter & 1073741823)+1)
          let c33 = '';
          let r33 = null;
          let kc = 0;

          let dataType = 0;

          if (t && (('data' in t) || ('buttonShapeOverrideables' in t))) {
            dataType = 1;
          } else if (t && ('heightPx' in t)) {
            dataType = 2;
          } else if (t) {
            dataType = 3;
          }

          if (dataType === 3) {
            rnt.__previousRender63__ = undefined;
            const ct = Date.now();
            const lastFireTime = (el.__lastFireTime491__ || 0);

            const fireTimeDiff = lastFireTime > 0 ? ct - lastFireTime : 1e9;

            if (fireTimeDiff < 80 && rnt.__previousRender61__) {
              return rnt.__previousRender61__;
            }

            // console.log(3772, t);

            const caseInt =
              (t && typeof t.numberText === 'string' && Number.isFinite(t.numberValue)) ? 1 :
                (t && typeof t.character === 'string') ? (
                  (typeof t.previousCharacter === 'string') ? 6 : 2
                ) : 0;

            if (caseInt === 6 && t.previousCharacter && t.character && rnt.__previousRender61__ && fireTimeDiff < 9400) {
              if (rnt.__previousKey__ === `lcr62::${t.previousCharacter}>${t.character}`) {
                return rnt.__previousRender61__;
              }
            }
            if (caseInt === 1 && t.numberText.length > 0 && rnt.__previousRender61__ && fireTimeDiff < 9400) {
              if (rnt.__previousKey__ === `lcr65::${t.numberValue}>${t.numberText}`) {
                return rnt.__previousRender61__;
              }
            }

            if (caseInt & 2) {

              if (caseInt & 4) {

                if (el.__lastCharacter353__ && el.__lastCharacter353__.length === 1 && t.character.length === 1 && t.previousCharacter.length === 1) {
                  if (t.character !== t.previousCharacter && t.character === el.__lastCharacter353__) {
                    t.previousCharacter = t.character;
                    kc = 1;
                  }
                }

                if (t && t.character && t.previousCharacter && t.shouldAnimate === true && t.character === t.previousCharacter) {
                  t.shouldAnimate = false;
                }
              }


              c33 = `lcr62::${t.previousCharacter}>${t.character}`;

              el.__lastCharacter353__ = t.character;

            } else if (caseInt === 1) {

              if (el.__lastNumberValue353__ === t.numberValue && t.shouldAnimate === true) {
                t.shouldAnimate = false;
              }
              el.__lastNumberValue353__ = t.numberValue;

              if (el.__lastNumberText353__ === t.numberText && t.shouldAnimate === true) {
                t.shouldAnimate = false;
              }
              el.__lastNumberText353__ = t.numberText;

              c33 = `lcr65::${t.numberValue}>${t.numberText}`;

            }

            // console.log(138002, this, t, caseInt, kc, fireTimeDiff);

            el.__lastFireTime491__ = ct;
          } else if (dataType === 2) {
            rnt.__previousRender61__ = undefined;
            const ct = Date.now();
            const lastFireTime = (el.__lastFireTime493__ || 0);

            const fireTimeDiff = lastFireTime > 0 ? ct - lastFireTime : 1e9;

            if (fireTimeDiff < 80 && rnt.__previousRender63__) {
              return rnt.__previousRender63__;
            }

            // console.log(3772, t);

            const caseInt =
              (t && typeof t.numberText === 'string' && Number.isFinite(t.numberValue)) ? 1 :
                (t && typeof t.character === 'string') ? (
                  (typeof t.previousCharacter === 'string') ? 6 : 2
                ) : 0;

            if (caseInt === 6 && t.previousCharacter && t.character && rnt.__previousRender63__ && fireTimeDiff < 9400) {
              if (rnt.__previousKey__ === `lcr62::${t.previousCharacter}>${t.character}`) {
                return rnt.__previousRender63__;
              }
            }
            if (caseInt === 1 && t.numberText.length > 0 && rnt.__previousRender63__ && fireTimeDiff < 9400) {
              if (rnt.__previousKey__ === `lcr65::${t.numberValue}>${t.numberText}`) {
                return rnt.__previousRender63__;
              }
            }

            if (caseInt & 2) {

              if (caseInt & 4) {

                if (el.__lastCharacter353__ && el.__lastCharacter353__.length === 1 && t.character.length === 1 && t.previousCharacter.length === 1) {
                  if (t.character !== t.previousCharacter && t.character === el.__lastCharacter353__) {
                    t.previousCharacter = t.character;
                    kc = 1;
                  }
                }

                if (t && t.character && t.previousCharacter && t.shouldAnimate === true && t.character === t.previousCharacter) {
                  t.shouldAnimate = false;
                }
              }


              c33 = `lcr62::${t.previousCharacter}>${t.character}`;

              el.__lastCharacter353__ = t.character;

            } else if (caseInt === 1) {

              if (el.__lastNumberValue353__ === t.numberValue && t.shouldAnimate === true) {
                t.shouldAnimate = false;
              }
              el.__lastNumberValue353__ = t.numberValue;

              if (el.__lastNumberText353__ === t.numberText && t.shouldAnimate === true) {
                t.shouldAnimate = false;
              }
              el.__lastNumberText353__ = t.numberText;

              c33 = `lcr65::${t.numberValue}>${t.numberText}`;

            }

            // console.log(138002, this, t, caseInt, kc, fireTimeDiff);

            el.__lastFireTime493__ = ct;
          }

          // // console.log(21399, t.character, t.previousCharacter, (t.xCounter = (t.xCounter & 1073741823)+1), t, (this.xCounter = (this.xCounter & 1073741823)+1) )
          // // console.log(12883, this, t);
          const r = r33 || this.render37(t);

          if (t && (t.previousCharacter || t.character) && !((t.previousCharacter && t.character))) {
            // ignored
          } else {
            if (dataType === 3) {
              rnt.__previousRender61__ = r;
              rnt.__previousRender63__ = undefined;
            } else if (dataType === 2) {
              rnt.__previousRender61__ = undefined;
              rnt.__previousRender63__ = r;
            } else {
              rnt.__previousRender61__ = undefined;
              rnt.__previousRender63__ = undefined;
            }
            rnt.__previousKey__ = c33;
          }
          return r;
        }

      }

    });

    // document.addEventListener('yt-navigate-finish', async () => {
    //   if (!document.querySelector("#below ytd-watch-metadata[class]")) return;
    //   const ytdWatchInfoTextElm = await observablePromise(() => {
    //     const elm = document.querySelector("ytd-watch-info-text#ytd-watch-info-text.style-scope.ytd-watch-metadata");
    //     if (!elm) return null;
    //     const cnt = insp(elm);
    //     if ((cnt.viewCountProps || 0).numberText === "" || (cnt.dateTextProps || 0).numberText === "") return null;
    //     return elm;
    //   }).obtain();
    //   if (!ytdWatchInfoTextElm) return;
    //   let q = 1;
    //   // requestAnimationFrame(() => {
    //   // if (!ytdWatchInfoTextElm.isConnected) return;
    //   const viewCountRollingNumber = HTMLElement_.prototype.querySelector.call(ytdWatchInfoTextElm, "#view-count yt-animated-rolling-number[style]");
    //   if (viewCountRollingNumber) {
    //     q |= 2;
    //     const ytdWatchInfoTextCnt = insp(ytdWatchInfoTextElm);
    //     const numberText = (ytdWatchInfoTextCnt.viewCountProps || 0).numberText;
    //     if (numberText) {
    //       q |= 4;
    //       const viewCountRollingNumberCnt = insp(viewCountRollingNumber);
    //       const setters = viewCountRollingNumberCnt.setters || viewCountRollingNumber.setters || 0;
    //       if (typeof setters.numberText === "function" && setters.numberText.length === 1) {
    //         q |= 32;
    //         const t = `${numberText}`.trim()
    //         if (t) {
    //           setters.numberText("");
    //           Promise.resolve().then(() => {
    //             setters.numberText(t);
    //           });
    //           console.log('[yt-js-engine-tamer] fixed rollingNumber 002 numberText [view-count]');
    //         }
    //       }
    //     }
    //   }
    //   const dateRollingNumber = HTMLElement_.prototype.querySelector.call(ytdWatchInfoTextElm, "#date-text yt-animated-rolling-number[style]");
    //   if (dateRollingNumber) {
    //     q |= 8;
    //     const ytdWatchInfoTextCnt = insp(ytdWatchInfoTextElm);
    //     const numberText = (ytdWatchInfoTextCnt.dateTextProps || 0).numberText;
    //     if (numberText) {
    //       q |= 16;
    //       const dateRollingNumberCnt = insp(dateRollingNumber);
    //       const setters = dateRollingNumberCnt.setters || dateRollingNumber.setters || 0;
    //       if (typeof setters.numberText === "function" && setters.numberText.length === 1) {

    //         q |= 64;
    //         const t = `${numberText}`.trim();
    //         if (t) {
    //           setters.numberText("");
    //           Promise.resolve().then(() => {
    //             setters.numberText(t);
    //           });
    //           console.log('[yt-js-engine-tamer] fixed rollingNumber 002 numberText [date-text]');
    //         }
    //       }
    //     }
    //   }
    //   // });
    //   console.log('[yt-js-engine-tamer] fixed rollingNumber 001', q);

    // });

  }

  if (HOOK_ACTIVE_MODULES) {

    let watchController;
    const watchControllerObservable = observablePromise(() => {
      const watchFlexy = document.querySelector('ytd-watch-flexy');
      if (!watchFlexy) return;
      return insp(watchFlexy).watchController;
    }).obtain();
    (async () => {
      watchController = await watchControllerObservable;

      const activeModules = watchController.activeModules;
      if (!activeModules) return;

      const checkFn = (activeModule) => {
        if (activeModule && typeof activeModule.fetchUpdatedMetadata === 'function' && activeModule.fetchUpdatedMetadata.length === 2) {
          HOOK_ACTIVE_MODULES_fetchUpdatedMetadata && hookActiveModuleFetchUpdatedMetadata(activeModule);
        }
      }
      if (!activeModules.push8792 && activeModules.push) {
        activeModules.push8792 = activeModules.push;
        activeModules.push = function (a, ...args) {
          for (const module of arguments) checkFn(module);
          let r = args.length >= 1 ? this.push8792(a, ...args) : this.push8792(a);
          return r;
        }
      }
      activeModules.forEach(checkFn);

    })();

    let yieldResultWrappingByPass = false;
    let asyncProto = null;
    const yieldResultWrapping = (f) => {
      if (yieldResultWrappingByPass) return [f(), null];
      yieldResultWrappingByPass = true;
      let D = null;
      let promise, e_;
      if (asyncProto) {
        Object.defineProperty(asyncProto, 'yieldResult', {
          get() {
            return undefined;
          },
          set(nv) {
            delete asyncProto.yieldResult;
            this.yieldResult = nv;
            D = this;
            // console.log(122, this);
            return true;
          },
          enumerable: false,
          configurable: true
        });
        try {
          promise = f();
        } catch (e) { e_ = e }
        delete asyncProto.yieldResult;
        yieldResultWrappingByPass = false;
      } else {
        Object.defineProperty(Object.prototype, 'yieldResult', {
          get() {
            return undefined;
          },
          set(nv) {
            delete Object.prototype.yieldResult;
            this.yieldResult = nv;
            D = this;
            // console.log(122, this);
            return true;
          },
          enumerable: false,
          configurable: true
        });
        try {
          promise = f();
        } catch (e) { e_ = e }
        delete Object.prototype.yieldResult;
        yieldResultWrappingByPass = false;
        if (D) {
          asyncProto = Reflect.getPrototypeOf(D);
        }
      }
      if (e_) throw e_;
      return [promise, D];
    }

    const hookActiveModuleFetchUpdatedMetadata = (activeModule) => {

      const aProto = Reflect.getPrototypeOf(activeModule);

      if (!aProto || !aProto.fetchUpdatedMetadata || aProto.fetchUpdatedMetadata517) return;

      console.log('[yt-js-engine-tamer] hookActiveModuleFetchUpdatedMetadata');

      // console.log(12885)
      aProto.fetchUpdatedMetadata517 = aProto.fetchUpdatedMetadata;
      // let qxt=false;
      const renderLikeButtonViewModel = (likeButtonViewModel) => {
        if (!likeButtonViewModel || likeButtonViewModel.isConnected !== true) return;
        if (likeButtonViewModel.querySelector('yt-animated-rolling-number')) return; // no need to render
        const likeModelInstance = inup(likeButtonViewModel);
        const props = (likeModelInstance || 0).props;
        if (likeModelInstance && likeModelInstance.render && props) {
          const data = (props || 0).data;
          if (data && data.toggleButtonViewModel && props.likeCountEntity) {
            likeModelInstance.render(props)
            // likeModelInstance.functionComponent(props);
          }
        }
      }

      // YouTube: the metadata of the previous live stream is still requested before the response of the next video is ready.
      // The result is applied to the page without checking the video.
      const fetchingEndpoints = new Set();
      const isObsoleteEndpoint = (endpoint) => {
        const videoId = ((endpoint || 0).updatedMetadataEndpoint || 0).videoId;
        if (!videoId || location.pathname !== '/watch' || new URLSearchParams(location.search).get('v') === videoId) return false;
        // the URL is changed earlier than the page. The current video is still the previous one if the navigation is not finished.
        const playerData = insp(document.querySelector('ytd-watch-flexy')).playerData;
        const playerVideoId = ((playerData || 0).videoDetails || 0).videoId;
        return !!playerVideoId && playerVideoId !== videoId;
      };
      const metadataActions = new Set(['yt-update-title-action', 'yt-update-description-action', 'yt-update-viewership-action', 'yt-update-date-text-action']);
      let actionRouter = null;
      const hookActionRouter = () => {
        // YouTube: onYtAction_(N) { this.actionRouter_.handleAction(N.detail) }
        actionRouter = insp(document.querySelector('ytd-app')).actionRouter_;
        const handleAction = (actionRouter || 0).handleAction;
        if (typeof handleAction !== 'function' || handleAction.length !== 1) return;
        actionRouter.handleAction = function (action) {
          if (fetchingEndpoints.size > 0 && metadataActions.has((action || 0).actionName)) {
            for (const endpoint of fetchingEndpoints) if (isObsoleteEndpoint(endpoint)) return;
          }
          return reflectApply(handleAction, this, arguments);
        };
      };

      aProto.fetchUpdatedMetadata = function (t, P) {

        if (FIX_OBSOLETE_LIVE_METADATA) {
          if (isObsoleteEndpoint(t)) return Promise.resolve();
          if (!actionRouter) hookActionRouter();
        }

        // if (!qxt) {
        //   qxt = true;
        //   var y = watchController.subscribe("WATCH_NEXT_RESPONSE_UPDATED", function (...args) {
        //     console.log(199001,...args)
        //   });
        //   this.addOnDisposeCallback(function (...args) {

        //     console.log(199002,...args)
        //     watchController.unsubscribeByKey(y)
        //     qxt = false;
        //   });
        // }
        const [promise, D] = yieldResultWrapping(() => this.fetchUpdatedMetadata517(t, P));
        if (FIX_OBSOLETE_LIVE_METADATA && t && typeof (promise || 0).then === 'function') {
          fetchingEndpoints.add(t);
          const fetched = () => { fetchingEndpoints.delete(t); };
          promise.then(fetched, fetched);
        }
        if (D) promise.then(() => {
          if (FIX_OBSOLETE_LIVE_METADATA && isObsoleteEndpoint(t)) return;
          const yieldResult = D.yieldResult;
          if (yieldResult) {
            const mutations = (((yieldResult || 0).frameworkUpdates || 0).entityBatchUpdate || 0).mutations;
            const mutations_ = mutations ? mutations.slice() : null; // array clone
            if (mutations_ && mutations_.length >= 1) {
              let likeCountEntity = null;
              for (const mutation of mutations_) {
                if (typeof (mutation.entityKey || 0) === 'string' && (likeCountEntity = (mutation.payload || 0).likeCountEntity)) {
                  break;
                }
              }
              if (typeof (likeCountEntity || 0) === 'object') {
                const modelElement = document.querySelector('segmented-like-dislike-button-view-model');
                const model = insp(modelElement);
                const modelInstance = inup(modelElement);
                if (model && modelInstance) {
                  const data = ((modelInstance || 0).props || 0).data;
                  if (typeof (data || 0) === 'object') {
                    if (typeof data.likeCountEntity !== 'object') data.likeCountEntity = {};
                    // console.log(12838, {...data.likeCountEntity}, {...likeCountEntity})
                    const shouldModelUpdateInit = (data.likeCountEntity.key !== likeCountEntity.key);
                    const shouldModelUpdateModel = true;
                    Object.assign(data.likeCountEntity, likeCountEntity);
                    // data.likeCountEntity = likeCountEntity;
                    // if (shouldModelupdate) model.update();
                    // else {
                    //   if (typeof model.notifyPath === 'function' && model.notifyPath.length === 0) model.notifyPath();
                    // }
                    if (shouldModelUpdateModel) {
                      if (typeof model.enqueueUpdate === 'function' && model.enqueueUpdate.length === 0) {
                        model.enqueueUpdate();
                      } else if (typeof model.update === 'function' && model.update.length === 0) {
                        model.update();
                      } else {
                        console.warn('[yt-js-engine-tamer] cannot do model update.')
                      }
                    }
                    if (shouldModelUpdateInit) {
                      const likeButtonViewModel = modelElement.querySelector('like-button-view-model[class]');
                      if (likeButtonViewModel) {
                        if (!likeButtonViewModel.querySelector('yt-animated-rolling-number')) {
                          renderLikeButtonViewModel(likeButtonViewModel);
                        }
                      }
                    }

                  }
                }
              }
            }
          }
        }).catch(console.warn);
        return promise;
      };

    }

  }

  // ----------------------------

  // if (ENABLE_FAST_SCROLLHANDLER) {
  //   const updatedSet = {
  //     "scroll": new Set(),
  //     "wheel": new Set(),
  //   }
  //   updatedSet.scroll.add = updatedSet.scroll.addOriginal || updatedSet.scroll.add;
  //   updatedSet.wheel.add = updatedSet.wheel.addOriginal || updatedSet.wheel.add;
  //   const handlerFn = (e) => {
  //     const target = e.target;
  //     const type = e.type;
  //     // document.querySelector("tp-yt-app-header")?._scrollHandler();
  //     if (updatedSet[type].has(target)) return;
  //     updatedSet[type].add(target);
  //     nextBrowserTick_(() => updatedSet[type].clear());
  //     for (const element of target.querySelectorAll("tp-yt-app-header")) {
  //       const t = element;
  //       const k = insp(t);
  //       const mc = t._scrollHandler || t._scrollStateChanged ? t : k._scrollHandler || k._scrollStateChanged ? k : null;
  //       if (mc) {
  //         if (updatedSet[type].has(mc)) continue;
  //         const method = typeof mc._scrollHandler === "function" && mc._scrollHandler.length === 0 ? "_scrollHandler" : typeof mc._scrollStateChanged === "function" && mc._scrollStateChanged.length === 0 ? "_scrollStateChanged" : "";
  //         if (method) {
  //           updatedSet[type].add(mc);
  //           mc[method]();
  //         }
  //       }
  //     }
  //   };
  //   document.addEventListener("scroll", handlerFn, { passive: true, capture: true });
  //   document.addEventListener("wheel", handlerFn, { passive: true, capture: true });
  // }

  ;(FIX_RESIZED_HEADER_HEIGHT || ENHANCE_RESIZABLE_HEADER_LAYOUTING_WITH_NEXTTICK) && whenCEDefined('tp-yt-app-header-layout').then(async () => {

    const dummy = document.createElement('tp-yt-app-header-layout');

    let cProto;
    if (!(dummy instanceof Element)) return;
    cProto = insp(dummy).constructor.prototype;

    // cProto.__functionInCall7018__ = false; // avoid recursive function call

    if (FIX_RESIZED_HEADER_HEIGHT && !cProto.performUpdate75 && typeof cProto.performUpdate === "function" && cProto.performUpdate.length === 0 && typeof ResizeObserver === "function") {

      const associationKey = "jtryk";
      let triggerFlag = false;
      let bypass = false;
      const collectedRelayoutFn = () => {
        const updatedSet = new Set(); // avoid duplicating calls on layout refresh
        updatedSet.add = updatedSet.addOriginal || updatedSet.add;
        triggerFlag = false;
        const targetComponentElements = document.querySelectorAll(`[${associationKey}]`);
        // reserved order so the perform layout update on the child components first
        for (let j = targetComponentElements.length; --j >= 0;) {
          const k = targetComponentElements[j];
          const t = insp(k);
          const methodController = t.performUpdate && t.performUpdate75 ? t : k.performUpdate && k.performUpdate75 ? k : null;
          if (methodController) {
            // we are using the conservative approach - just do performUpdate without finding the new resizeobservables
            bypass = true;
            if (!methodController.__functionInCall7018__) {
              methodController.__functionInCall7018__ = true;
              try {
                if (ENABLE_SUB_COMPONENT_RELAYOUT) {
                  // required for updating the style.transform3d for scrolling
                  const elements = k.querySelectorAll("[class]");
                  const mArray = [];
                  for (const element of elements) {
                    const eK = element;
                    const eT = insp(eK);
                    const methodController = eT._updateLayoutStates ? eT : eK._updateLayoutStates ? eK : null;
                    const _updateLayoutStates = (methodController || 0)._updateLayoutStates;
                    if (typeof _updateLayoutStates === "function") {
                      if (_updateLayoutStates.length !== 0) {
                        console.warn("Unsupported _updateLayoutStates on " + (element.is || element.nodeName));
                        continue;
                      }
                      mArray.push(methodController);
                    }
                  }
                  for (let mJ = mArray.length; --mJ >= 0;) {
                    const mT = mArray[mJ];
                    if (!updatedSet.has(mT)) {
                      updatedSet.add(mT);
                      if (mT.performUpdate && typeof mT.performUpdate === "function" && mT.performUpdate.length === 0 && mT.useRaf === true) mT.performUpdate();
                      else mT._updateLayoutStates();
                    }
                  }
                }
                // with js tamer settings, this will be called few times (e.g. 3 times)
                if (!updatedSet.has(methodController)) {
                  updatedSet.add(methodController);
                  methodController.performUpdate();
                }
              } catch (e) {
                console.warn(e);
              }
              methodController.__functionInCall7018__ = false;
            }
            bypass = false;
          }
        }
        updatedSet.clear();
      };
      const observer = new ResizeObserver((entries) => {
        if (!triggerFlag) {
          triggerFlag = true;
          nextBrowserTick_(collectedRelayoutFn);
        }
      });
      cProto.performUpdate75 = cProto.performUpdate;
      cProto.performUpdate = function () {
        if (!this.header || !this.$ || !this.$.wrapper || !this.$.contentContainer) {
          console.warn("[yt-js-engine-tamer] Patch Invalid on tp-yt-app-header-layout::performUpdate")
          return this.performUpdate75();
        }
        const r = this.performUpdate75();
        if (bypass) return r;
        try {
          const hostElement = (this.hostElement || this);
          if (typeof hostElement === "object" && hostElement.nodeType === 1) {
            if (hostElement.getAttribute(associationKey) === null) {
              hostElement.setAttribute(associationKey, "");
              // we are using the conservative approach - just hook on the initial _interestedResizables and assume no change afterwards
              const resizables = this._interestedResizables
              if (resizables && resizables.length >= 1) {
                for (const node of resizables) {
                  observer.observe(node);
                }
              }
            }
          }
        } catch (e) {
          console.warn("[yt-js-engine-tamer] Error in tp-yt-app-header-layout::performUpdate", e);
        }
        return r;
      }
    } else {
      console.warn("[yt-js-engine-tamer] Patch Failed on tp-yt-app-header-layout::performUpdate");
    }

    if (ENHANCE_RESIZABLE_HEADER_LAYOUTING_WITH_NEXTTICK && !cProto._updateLayoutStates79 && typeof cProto.performUpdate === "function" && typeof cProto._updateLayoutStates === "function" && cProto.performUpdate.length === 0 && cProto._updateLayoutStates.length === 0) {
      cProto._updateLayoutStates79 = cProto._updateLayoutStates;
      cProto._updateLayoutStates = function () {
        if (typeof this.useRaf !== "boolean" || typeof this.rafId !== "number") {
          console.warn("[yt-js-engine-tamer] Patch Invalid on tp-yt-app-header-layout::_updateLayoutStates")
          return this._updateLayoutStates79();
        }
        if (this.__functionInCall7018__) return;
        if (this.useRaf && (!this.rafId || this.rafId < 0)) {
          // normal path
          nextBrowserTick_(() => {
            if (!this.__functionInCall7018__) {
              this.__functionInCall7018__ = true;
              try {
                this.performUpdate();
              } catch (e) {
                console.warn(e);
              }
              this.__functionInCall7018__ = false;
            }
          });
        } else {
          // not used
          if (!this.__functionInCall7018__) {
            this.__functionInCall7018__ = true;
            try {
              this.performUpdate();
            } catch (e) {
              console.warn(e);
            }
            this.__functionInCall7018__ = false;
          }
        }
      }
    } else {
      console.warn("[yt-js-engine-tamer] Patch Failed on tp-yt-app-header-layout::_updateLayoutStates");
    }

  });

  // ----------------------------

  const nativeNow = Reflect.getPrototypeOf(performance).now.bind(performance);

  const queueMicrotask_ = typeof queueMicrotask === 'function' ? queueMicrotask : (f) => (Promise.resolve().then(f), void 0);

  // report as uncaught without stopping the caller
  const reportError_ = (e) => queueMicrotask_(() => { throw e });

  FIX_ICON_RENDER && whenCEDefined('yt-icon').then(async () => {


    // const globalPromiseStack = {};

    // let dummy;
    // while(!dummy){

    //   dummy = document.querySelector('yt-icon');
    //   await new Promise(r=>setTimeout(r,0));
    // }

    const dummy = document.createElement('yt-icon');

    let cProto;
    if (!(dummy instanceof Element)) return;
    cProto = insp(dummy).constructor.prototype;

    cProto.handlePropertyChange671 = cProto.handlePropertyChange;
    cProto.determineIconSet671 = cProto.determineIconSet;
    cProto.switchToYtSysIconset671 = cProto.switchToYtSysIconset;
    cProto.useYtSysIconsetForMissingIcons671 = cProto.useYtSysIconsetForMissingIcons;
    cProto.getIconManager671 = cProto.getIconManager;
    cProto.getIconShapeData671 = cProto.getIconShapeData;
    cProto.renderIcon671 = cProto.renderIcon;

    // cProto.attached488 = cProto.attached;
    // cProto.attached = function(){
    //   console.log('attached')
    //   return this.attached488(...arguments);
    // }
    // cProto.detached488 = cProto.detached;
    // cProto.detached = function(){
    //   console.log('detached')
    //   return this.detached488(...arguments);
    // }

    if (cProto.__renderIconFix__) return;
    cProto.__renderIconFix__ = true;

    let taskStack = [];
    const cmObs = new MutationObserver(() => {
      const tasks = taskStack.slice();
      taskStack.length = 0;
      for (const task of tasks) {
        try {
          task();
        } catch (e) {
          reportError_(e);
        }
      }
    })
    const cm = document.createComment('1');
    const stackTask = (f) => {
      taskStack.push(f);
      cm.data = `${(cm.data & 7) + 1}`;
    }
    cmObs.observe(cm, { characterData: true });

    // let iconManagers = {}; // assume shared

    // window.iconManagers = () => iconManagers;


    const setupYtIcon = (inst) => {

      if (inst.__ytIconSetup588__) return;
      const cProto = Reflect.getPrototypeOf(inst);
      cProto.__ytIconSetup588__ = true;


      const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;

      if (config.EXPERIMENT_FLAGS) {
        config.EXPERIMENT_FLAGS.wil_icon_render_when_idle = false;        // single rendering
        config.EXPERIMENT_FLAGS.wil_icon_load_immediately = true;         // single rendering
        // config.EXPERIMENT_FLAGS.wil_icon_use_mask_rendering = false;   // DON'T!
        config.EXPERIMENT_FLAGS.wil_icon_network_first = true;            // single rendering

        console.log('[yt-js-engine-tamer] wil_icon_* fix applied');
      }

      // this.renderingMode = _.x("wil_icon_use_mask_rendering") ? 1 : 0;
      // this.isNetworkFirstStrategy = _.x("wil_icon_network_first");
      // this.renderWhenIdle = _.x("wil_icon_render_when_idle");
      // this.waitForAnimationFrame = !_.x("wil_icon_load_immediately");



    }

    cProto.handlePropertyChange = function (...a) { // 10+

      const __data = this.__data;
      if (FIX_GUIDE_ICON && this.id === 'guide-icon' && __data && !__data.icon && typeof this.set === 'function') {
        this.set('icon', "yt-icons:menu")
      }

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      this.__resolved__ = {

      };
      const a01 = this.isAttached;
      let a02, a03;


      const t = this.__stackedKey3818__ = (this.__stackedKey3818__ & 1073741823) + 1;

      const stackFn = () => {
        if (t !== this.__stackedKey3818__) {
          return;
        }
        a03 = this.isAttached;

        if (a01 === false && a02 === false && a03 === false) return;

        if (a01 === true && a02 === true && a03 === true) {

        } else {
          if (a01 === undefined && a02 === undefined && a03 === undefined && (this.hostElement || this).isConnected === false) {
            // unknown yt-icon#label-icon
            return;
          } else {
            console.log('[yt-icon] debug', a01, a02, a03, this)
          }
        }

        this.handlePropertyChange671(...arguments);

      };



      Promise.resolve().then(() => {
        a02 = this.isAttached;
        stackTask(stackFn);
      });


    }

    cProto.determineIconSet = function (a, b, c, d) { // 10-

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      // string bool? bool=false int=24
      // NOTIFICATIONS_NONE OR LIKE
      // console.log('yt-icon.determineIconSet', ...arguments);

      const r = this.determineIconSet671(...arguments);
      return r;
    }

    cProto.switchToYtSysIconset = function (a, b, c, d) { // 10-

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      // same as determineIconSet
      // console.log('yt-icon.switchToYtSysIconset', ...arguments);
      return this.switchToYtSysIconset671(...arguments);
    }

    cProto.useYtSysIconsetForMissingIcons = function (a, b, c, d) { // X

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      // console.log('yt-icon.useYtSysIconsetForMissingIcons', ...arguments);
      return this.useYtSysIconsetForMissingIcons671(...arguments);
    }

    // 2026.12.30: getIconManager and getIconShapeData are removed
    if (cProto.getIconManager671) cProto.getIconManager = function () { // 10+

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      if (!this.__resolved__) this.__resolved__ = {};
      if (!this.__resolved__.getIconManager) this.__resolved__.getIconManager = this.getIconManager671(...arguments);
      const r = this.__resolved__.getIconManager;
      return r;
    }

    if (cProto.getIconShapeData671) cProto.getIconShapeData = function () { // 10+

      if (!this.__ytIconSetup588__) setupYtIcon(this);

      // no argument
      // console.log('yt-icon.getIconShapeData', ...arguments);
      if (!this.__resolved__) this.__resolved__ = {};
      if (!this.__resolved__.getIconShapeData) this.__resolved__.getIconShapeData = this.getIconShapeData671(...arguments);
      const r = this.__resolved__.getIconShapeData;
      return r
    }

    cProto.renderIcon = function (a, b) { // X

      if (!this.__ytIconSetup588__) setupYtIcon(this);
      // "" yt-icons:xxx
      // console.log('yt-icon.renderIcon', ...arguments);
      return this.renderIcon671(...arguments);
    }

  });

  /**
   * Given original[] and modified[], produce an array of splice-ops:
   *   [ [start0, deleteCount0, addedItems0],
   *     [start1, deleteCount1, addedItems1],
   *     … ]
   * When you do:
   *   let arr = original.slice();
   *   for (let [s, d, adds] of ops) arr.splice(s, d, ...adds);
   * arr will equal modified.
   */

  const diffSplices = (() => {

    /*
     * Maximum pending Hirschberg depth is bounded by log2(Array.length).
     * JS arrays are limited to < 2^32 elements, so 136 uint32 slots is enough:
     *
     *   (32 levels + root + margin) * 4 values/frame
     */
    const HIRSCHBERG_STACK_SIZE = 136;

    let workspaceRef = null;

    /*
     * Intentionally produces a dense array.
     *
     * Array.prototype.slice() would preserve holes, changing the behavior
     * of the original implementation.
     */
    function denseCopy(array, start, end) {
      const n = end - start;
      const out = new Array(n);

      for (let i = 0; i < n; ++i)
        out[i] = array[start + i];

      return out;
    }

    function diffSplices(original, modified) {
      if (!Array.isArray(original) || !Array.isArray(modified))
        throw new Error('Inputs must be arrays');

      const origLen = original.length;
      const modLen = modified.length;

      if (!origLen)
        return modLen ? [[0, 0, modified.slice()]] : [];

      if (!modLen)
        return [[0, origLen, []]];


      /*
       * Strip equal prefix.
       */
      const minLen = origLen < modLen ? origLen : modLen;

      let prefix = 0;

      while (
        prefix < minLen &&
        original[prefix] === modified[prefix]
      ) ++prefix;


      /*
       * Strip equal suffix.
       */
      let origEnd = origLen;
      let modEnd = modLen;

      while (
        origEnd > prefix &&
        modEnd > prefix &&
        original[origEnd - 1] === modified[modEnd - 1]
      ) {
        --origEnd;
        --modEnd;
      }


      const origMidLen = origEnd - prefix;
      const modMidLen = modEnd - prefix;

      if (!origMidLen && !modMidLen)
        return [];

      if (!origMidLen)
        return [[prefix, 0, modified.slice(prefix, modEnd)]];

      if (!modMidLen)
        return [[prefix, origMidLen, []]];


      const ops = [];

      let oi = prefix;
      let mj = prefix;
      let curIndex = prefix;


      /*
       * Keep B as the shorter sequence, minimizing O(min(n,m)) storage.
       */
      let A = original;
      let B = modified;

      let aBase = prefix;
      let bBase = prefix;

      let aLen = origMidLen;
      let bLen = modMidLen;

      if (bLen > aLen) {
        [A, B] = [B, A];
        [aBase, bBase] = [bBase, aBase];
        [aLen, bLen] = [bLen, aLen];
      }


      /*
       * Weakly cached reusable workspace.
       *
       * Important optimization:
       * don't allocate another WeakRef when the previous workspace survived.
       */
      let ws = kRef(workspaceRef);

      if (!ws) {
        ws = {
          forward: new Uint32Array(0),
          reverse: new Uint32Array(0),
          stack: new Uint32Array(HIRSCHBERG_STACK_SIZE),
        };
        workspaceRef = mWeakRef(ws);
      }

      let required = bLen + 1;
      // ensureWorkspace(ws, bLen + 1);
      if (ws.forward.length < required) {
        let capacity = ws.forward.length || 16;
        // Avoid bitwise << overflow: JS bitwise operators are signed int32.
        while (capacity < required) {
          capacity *= 2;
          if (capacity > required && capacity > 0x7fffffff) {
            capacity = required;
            break;
          }
        }
        ws.forward = new Uint32Array(capacity);
        ws.reverse = new Uint32Array(capacity);
      }

      const forward = ws.forward;
      const reverse = ws.reverse;
      const stack = ws.stack;


      /*
       * Iterative Hirschberg.
       *
       * Stack frame:
       *
       *   aStart, aEnd, bStart, bEnd
       */
      let sp = 0;

      stack[sp++] = 0;
      stack[sp++] = aLen;
      stack[sp++] = 0;
      stack[sp++] = bLen;


      while (sp) {
        const bEnd = stack[--sp];
        const bStart = stack[--sp];
        const aEnd = stack[--sp];
        const aStart = stack[--sp];

        const aLength = aEnd - aStart;
        const bLength = bEnd - bStart;

        if (!aLength || !bLength)
          continue;


        /*
         * Handle one-element base cases without calling emitMatch().
         * This removes the per-invocation closure and hot-path function call.
         */
        let matched = false;
        let match;

        if (aLength === 1) {
          const value = A[aBase + aStart];

          for (let j = bStart; j < bEnd; ++j) {
            if (B[bBase + j] === value) {
              match = value;
              matched = true;
              break;
            }
          }
        }
        else if (bLength === 1) {
          const value = B[bBase + bStart];

          for (let i = aStart; i < aEnd; ++i) {
            if (A[aBase + i] === value) {
              match = value;
              matched = true;
              break;
            }
          }
        }
        else {
          const aMid = (aStart + aEnd) >>> 1;


          /*
           * Forward LCS row.
           */
          forward.fill(0, 0, bLength + 1);

          for (let i = aStart; i < aMid; ++i) {
            const av = A[aBase + i];
            let diag = 0;

            let k = 1;
            let bi = bBase + bStart;

            for (; k <= bLength; ++k, ++bi) {
              const up = forward[k];

              if (av === B[bi]) {
                forward[k] = diag + 1;
              }
              else {
                const left = forward[k - 1];

                if (left > up)
                  forward[k] = left;
              }

              diag = up;
            }
          }


          /*
           * Reverse LCS row.
           */
          reverse.fill(0, 0, bLength + 1);

          for (let i = aEnd - 1; i >= aMid; --i) {
            const av = A[aBase + i];
            let diag = 0;

            let k = bLength - 1;
            let bi = bBase + bStart + k;

            for (; k >= 0; --k, --bi) {
              const down = reverse[k];

              if (av === B[bi]) {
                reverse[k] = diag + 1;
              }
              else {
                const right = reverse[k + 1];

                if (right > down)
                  reverse[k] = right;
              }

              diag = down;
            }
          }


          /*
           * Select optimal B split.
           */
          let bestK = 0;
          let bestScore = reverse[0];

          for (let k = 1; k <= bLength; ++k) {
            const score = forward[k] + reverse[k];

            if (score > bestScore) {
              bestScore = score;
              bestK = k;
            }
          }

          const bMid = bStart + bestK;


          /*
           * Push right first so left is processed first.
           */
          stack[sp++] = aMid;
          stack[sp++] = aEnd;
          stack[sp++] = bMid;
          stack[sp++] = bEnd;

          stack[sp++] = aStart;
          stack[sp++] = aMid;
          stack[sp++] = bStart;
          stack[sp++] = bMid;

          continue;
        }


        if (!matched)
          continue;


        /*
         * Inline emitMatch().
         */
        const oStart = oi;

        while (oi < origEnd && original[oi] !== match)
          ++oi;

        const mStart = mj;

        while (mj < modEnd && modified[mj] !== match)
          ++mj;

        const deleteCount = oi - oStart;
        const addCount = mj - mStart;


        if (deleteCount && deleteCount === addCount) {
          let equal = true;

          for (let i = 0; i < deleteCount; ++i) {
            if (original[oStart + i] !== modified[mStart + i]) {
              equal = false;
              break;
            }
          }

          if (equal) {
            ops.push(
              [curIndex, deleteCount, []],
              [curIndex, 0, denseCopy(modified, mStart, mj)]
            );

            curIndex += addCount;

            ++oi;
            ++mj;
            ++curIndex;

            continue;
          }
        }


        if (deleteCount || addCount) {
          ops.push([
            curIndex,
            deleteCount,
            denseCopy(modified, mStart, mj),
          ]);

          curIndex += addCount;
        }

        ++oi;
        ++mj;
        ++curIndex;
      }


      /*
       * Trailing unmatched region.
       */
      const trailingDelete = origEnd - oi;
      const trailingAddCount = modEnd - mj;

      if (!trailingDelete && !trailingAddCount)
        return ops;


      /*
       * Preserve slice() here because the original implementation intentionally
       * preserves sparse-array holes for this particular trailing operation.
       */
      const trailingAdd = modified.slice(mj, modEnd);


      /*
       * Preserve the original Array.prototype.every()-compatible sparse behavior.
       */
      if (
        trailingDelete &&
        trailingDelete === trailingAddCount
      ) {
        let isMove = true;

        for (let i = 0; i < trailingDelete; ++i) {
          if (
            (oi + i) in original &&
            original[oi + i] !== trailingAdd[i]
          ) {
            isMove = false;
            break;
          }
        }

        if (isMove) {
          ops.push(
            [curIndex, trailingDelete, []],
            [curIndex, 0, trailingAdd]
          );

          return ops;
        }
      }


      ops.push([
        curIndex,
        trailingDelete,
        trailingAdd,
      ]);

      return ops;
    }


    return diffSplices;
  })();

  


//   rendererStamperApplyChangeRecord_: function(path, key, changeRecord) {
//     var renderJob = this.renderJobsMap_[key],
//         renderCallback = null;

//     if (path === changeRecord.path) {
//         let value = changeRecord.value;

//         if (!_.v_(value)) {
//             value = (value === void 0 || value === null) ? [] : [value];
//         }

//         let stampDomEntry = this.stampDom[path];

//         if (stampDomEntry.mapping) {
//             renderCallback = this.stampDomArray_.bind(
//                 this,
//                 value,
//                 key,
//                 stampDomEntry.mapping,
//                 stampDomEntry.reuseComponents,
//                 stampDomEntry.events,
//                 stampDomEntry.stamperStableList
//             );
//         }

//         if (renderJob) renderJob.cancel();

//         let taskManager = stampDomEntry.usePageScheduler ? this.getTaskManager()() : void 0;

//         if (!renderJob && stampDomEntry.initialRenderPriority == void 0) {
//             if (stampDomEntry.renderPriority != void 0 && !renderJob) {
//                 renderJob = new _.X6(stampDomEntry.renderPriority, stampDomEntry.waitForSignal, taskManager);
//                 this.renderJobsMap_[key] = renderJob;
//             }
//         } else {
//             renderJob = new _.X6(stampDomEntry.initialRenderPriority, stampDomEntry.waitForSignal, taskManager);
//             this.renderJobsMap_[key] = renderJob;
//             renderCallback = function(callback, job) {
//                 callback();
//                 q4C(job, 10);
//             }.bind(this, renderCallback, renderJob);
//         }
//     } else {
//         renderCallback = (path + ".splices" === changeRecord.path)
//             ? this.stampDomArraySplices_.bind(this, path, key, changeRecord.value)
//             : this.forwardRendererStamperChanges_.bind(this, path, key, changeRecord);
//     }

//     if (renderJob) {
//         _.vY(renderJob, renderCallback);
//     } else {
//         renderCallback();
//     }
// }

 



  const createStampDomFnsC_ = () => {

    const config = ((win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0);

    if (config.DEFERRED_DETACH === true) config.DEFERRED_DETACH = false;
    if (config.REUSE_COMPONENTS === true) config.REUSE_COMPONENTS = false;


    // const rq0 = document.createElement('rp');
    // rq0.setAttribute('yt-element-placholder', '');

    const it0 = Date.now() - 80000000000;
    const genId = () => `${Math.floor(Math.random() * 314159265359 + 314159265359).toString(36)}_${(Date.now() - it0).toString(36)}`;

    

    const getStampContainer_ = function (containerId) {

      return this.getStampContainer7409_(containerId);

    }



    // onCreateComponentError - see https://github.com/cyfung1031/userscript-supports/issues/99
    const createComponent_ = function (componentConfig, data, canReuse, onCreateComponentError) {

      return this.createComponent7409_(componentConfig, data, canReuse, onCreateComponentError);

    }


    const s52 = Symbol();

    const deferRenderStamperBinding_ = function (component, typeOrConfig, data, containerId) {

      // if(component.querySelectorAll('dom-if').length > 0){

      //   // console.log(1233, component.isConnected, component.parentNode, component.querySelectorAll('dom-if'))
      //   if (component.isConnected === false) {
      //     for (const s of component.querySelectorAll('dom-if')) {
      //       try {
      //         console.log(1299);
      //         insp(s).__teardownInstance();
      //       } catch (e) { }
      //     }
      //   }

      // }

      if (typeof (data || 0) === 'object') {
        if (!data[s52]) data[s52] = genId();
        component[s52] = data[s52];
        // console.log(component[s52], data);
      } else {
        component[s52] = null;
      }

      return this.deferRenderStamperBinding7409_(component, typeOrConfig, data, containerId);

    }

    // let pr77 = Promise.resolve();
    

    // YouTube only removes the obsolete components from these Maps when a bound property is changed.
    const releaseObsoleteComponents = (componentsMaps) => {
      for (const containerId in componentsMaps) {
        const components = componentsMaps[containerId];
        for (const component of components.keys()) {
          if (!component.parentNode) components.delete(component);
        }
      }
    };

    const flushRenderStamperComponentBindings_ = function () {
      if (FIX_OBSERVED_COMPONENTS_LEAKAGE) releaseObsoleteComponents(this.componentsWithPropertyObservers_); // before the new components are added
      if (!this.__qsd477__ || !this.deferredBindingTasks_) return this.flushRenderStamperComponentBindings7409_();

      if (this.deferredBindingTasks_.length >= 0) {

        // const deferredBindingTasks_ = this.deferredBindingTasks_;

        const gid = this[`__$$stampFlushKey$$__`] = genId();
        const g = (() => {
          if (gid !== this[`__$$stampFlushKey$$__`]) { return; }
          // if (deferredBindingTasks_.length === 0) return;
          // let q = this.deferredBindingTasks_;
          // this.deferredBindingTasks_ = deferredBindingTasks_;
          this.flushRenderStamperComponentBindings7409_();
          // deferredBindingTasks_.length = 0;
          // this.deferredBindingTasks_ = q;

          const s = [...this.__lat457__];
          this.__lat457__.clear();

          for (const containerWr of s) {

            const container = kRef(containerWr);
            if (!container) continue;

            // const s = new Set();
            if (!container.querySelector('[ytx-flushing]')) {
              if (container.hasAttribute('ytx-flushing')) {
                const attrVal = container.getAttribute('ytx-flushing');
                container.removeAttribute('ytx-flushing');
                // s.add([container, attrVal]);
                addTask(container, attrVal);
                // addTaskIm(container, attrVal);
                let ancestor = container.closest('[ytx-flushing]');
                while (ancestor) {
                  if (ancestor.querySelector('[ytx-flushing]')) break;
                  const attrVal = ancestor.getAttribute('ytx-flushing');
                  ancestor.removeAttribute('ytx-flushing');
                  // s.add([ancestor, attrVal]);
                  addTask(ancestor, attrVal);
                  // addTaskIm(ancestor, attrVal);
                  ancestor = ancestor.closest('[ytx-flushing]');
                }
              }
            }
          }
          executeTasks();


        });
        
        g();
        // const useMicroTaskQueue = this.__qsd477__ === 2;
        // useMicroTaskQueue ? addTask2(g) : g();
        // executeTasks();

        // addTask2(g);
        // executeTasks();

      }

      throw new Error('e5bd8d2f');

    }

    let tasks = [];
    let excuted = false;
    const executeTasks = ()=>{
      if(excuted || tasks.length === 0) return;
      excuted = true;
      let t0 = 0;
      const perform = ()=>{
        if(!t0) t0 = nativeNow();
        const task = tasks.shift();
        if(!task){
          excuted = false;
          return;
        }
        try {
          task.fn(task);
        } catch (e) {
          reportError_(e); // the queue must go on, otherwise nothing can be stamped later
        }
        const t1 = nativeNow();
        if(t1 - t0 > 10){
          t0 = 0;
          nextBrowserTick_(perform);
        }else{
          queueMicrotask_(perform);
        }
      }
      queueMicrotask_(perform);
    }

    const taskFn = (task) => {

      if(!task) return;
      const { containerWr, attrVal } = task;
      const container = kRef(containerWr);
      if (!container) return;
      if (attrVal === '0') return;
      const bEventCb = attrVal === '2';
      const producerWr = containerMapping.get(container);
      const producer = kRef(producerWr);
      if (!producer) return;
      const hostElement = producer.hostElement;
      if (!hostElement) return;
      if (hostElement.isConnected !== true) return; // tbc
      producer.markDirty && producer.markDirty();
      bEventCb && dispatchYtEvent(hostElement, "yt-rendererstamper-finished", {
        container
      });

    }

    const addTask = (container, attrVal) => {
      if (!container) return;
      const containerWr = container[wk] || (container[wk] = mWeakRef(container));
      tasks.push({
        fn: taskFn,
        containerWr: containerWr,
        attrVal
      });
      // pr77 = pr77.then(()=>{

      // })
      // taskFn({
      //   containerWr: containerWr,
      //   attrVal
      //   })

    }

    const addTaskIm =  (container, attrVal) => {
      if (!container) return;
      const containerWr = container[wk] || (container[wk] = mWeakRef(container));
      taskFn({
        fn: taskFn,
        containerWr: containerWr,
        attrVal
      });

    }


    const addTask2 = (f) => {
      // pr77 = pr77.then(f).catch(console.warn);
      tasks.push({
        fn: f
      });

    }

    // const mo = new MutationObserver((mutations)=>{

    // });
    // mo.observe(document, {attributeFilter: ['ytx-flushing'], attributes: true, subtree: true, childList: false});

    const containerMapping = new WeakMap();

    // let pr77 = Promise.resolve();
    // let pr88 = Promise.resolve();
    const uA4 = function (t, P) {
      for (let y in t)
        if (objectHasOwn(t, y) && P[y])
          return y;
      return null
    }

    const evaluteUseMicroTaskQueue = (ax_, containerId, hostIs_, producer, hostElement)=>{

      const hostIs = hostIs_;
      const ax = ax_;
      // const useMicroTaskQueue = ax ? (ax[2] && ax[2]!==ax[0]) : false;
      let useMicroTaskQueue2 = ax && ax[1] && ax[2];
      // const useMicroTaskQueue = false;
      if (ax && ax[2] && ax[2] === ax[0]) { // short ... execute job
        ax[2].cancel();
        useMicroTaskQueue2 = false;
      }
      // console.log(1992,containerId, this.hostElement.is)

      // if (hostElement.nodeType !== 1 || !hostElement.is || hostElement.isConnected === false || !document.body.contains(hostElement)){
      //   console.log(12773, hostElement.nodeType !== 1, !hostElement.is, hostElement.isConnected === false, !document.body.contains(hostElement))
      //   return false;

      // }

      if (producer.hasFlexibleItems === true) {
        return false;
      }

      if (hostElement.isConnected === false || hostElement.closest('[hidden]')) {
        return false;
      }

      if (containerId === "edit-dialog" && hostIs === "ytd-comment-view-model" && producer.isReply === true) {
        return false;
      }

      if (hostIs === 'ytd-masthead' || hostIs === 'ytd-button-renderer' || hostIs === 'yt-button-shape' || hostIs === 'yt-icon-button' || hostIs === 'ytd-notification-topbar-button-renderer' || containerId === 'buttons' || containerId === 'button' || containerId === 'icon' || hostIs === 'yt-interaction' || containerId === 'interaction') return false;

      if (containerId === 'overlays') useMicroTaskQueue2 = true;
      else if (hostIs === 'ytd-rich-grid-media' || hostIs === 'ytd-rich-grid-renderer') useMicroTaskQueue2 = true;
      // else if (hostIs === 'ytd-rich-grid-media' || hostIs === 'ytd-rich-grid-renderer') useMicroTaskQueue2 = false;
      // else if (containerId === 'menu') useMicroTaskQueue2 = true;
      else if (containerId === 'replies') useMicroTaskQueue2 = true;
      else if (containerId === 'flexible-item-buttons' && hostIs === 'ytd-menu-renderer') useMicroTaskQueue2 = true;
      else if(hostIs === 'ytd-menu-popup-renderer') useMicroTaskQueue2 = false;
      else if ( containerId === 'ghost-comment-section' && hostIs === 'ytd-continuation-item-renderer') useMicroTaskQueue2 = true;
      else if (hostIs === 'ytd-continuation-item-renderer') useMicroTaskQueue2 = false;
      else if (hostIs === 'ytd-feed-filter-chip-bar-renderer' ||  hostIs === 'yt-chip-cloud-renderer' || containerId==='filter' || containerId ==='chips' || containerId==='left-arrow-button' ||containerId==='right-arrow-button') useMicroTaskQueue2 =false;
      // else if (containerId === 'contents' || containerId === 'content' || containerId === 'header') useMicroTaskQueue2 = true;
      // else if( containerId === 'items') useMicroTaskQueue2 = true;
      else if (containerId === 'menu' && hostIs === 'ytd-playlist-panel-video-renderer') useMicroTaskQueue2 = true;
      else if (containerId === 'top-level-buttons-computed' && hostIs === 'ytd-menu-renderer') useMicroTaskQueue2 = false;
      else if (hostIs === 'ytd-comment-view-model') useMicroTaskQueue2 = true;
      // else if (hostIs === 'ytd-rich-item-renderer') useMicroTaskQueue2 = true;
      // else if (hostIs === 'ytd-rich-grid-media') useMicroTaskQueue2 = true;
      else if (hostIs === 'ytd-video-preview') useMicroTaskQueue2 = true;
      // else if (hostIs === 'ytd-game-card-renderer')useMicroTaskQueue2 = true;


      // console.log(19920030+(useMicroTaskQueue2?1:0), containerId, hostIs)


      // console.log(5992,stackAt)

      // console.log(2883, this[`__quu477#${containerId}__`] )
      // if (useMicroTaskQueue) {
      //   console.log(stackAt)
      // }

      // if (useMicroTaskQueue) {
      //   console.log(1120301)
      // }

      // if(hostElement.closest('ytd-feed-filter-chip-bar-renderer')) useMicroTaskQueue2 = false;

      return useMicroTaskQueue2;

    }

    const frag385 = document.createDocumentFragment();
    frag385.appendChild4202 = frag385.appendChild;
    frag385.removeChild4202 = frag385.removeChild;
            
    const cm385 = document.createComment('.');

    const doc385 = document.implementation.createHTMLDocument();
    const html385 = doc385.firstElementChild;
    const node385 = html385.appendChild(document.createElement('div'));

    const fixContainerApi = (container) => {
      if (container instanceof Node) {
        const containerDomApi = container.__domApi;
        if (containerDomApi && !containerDomApi.removeChild588 && containerDomApi.removeChild) {
          // console.log(123882, container)
          containerDomApi.removeChild588 = containerDomApi.removeChild;
          containerDomApi.removeChild = function (elem) {
            let r;
            for (const s of elem.querySelectorAll('[ytx-flushing]')) {
              s.setAttribute('ytx-flushing', '0');
            }
            try {
              r = this.removeChild588(elem);
            } catch (e) { }
            if (!r) {
              frag385.appendChild4202(elem);
              frag385.removeChild4202(elem);
              r = elem;
            }
            for (const s of elem.querySelectorAll('[ytx-flushing]')) {
              s.removeAttribute('ytx-flushing');
            }
            return r;
          }
        }
      }
    }

    const stampDomArray_ = function (dataList, containerId, typeOrConfig, bReuse, bEventCb, bStableList) {

      const sqq = this[`__$$stampSqq$$#${containerId}__`];
      if (typeof sqq === 'function') sqq();

      // trigger in rendererStamperApplyChangeRecord_

      // const stackAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];
      // const useMicroTaskQueue = (stackAt.includes('.rendererStamperApplyChangeRecord_'));
      // const useMicroTaskQueue = stackAt.includes('.<anonymous>') ? true : false;
      
      // const stackAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];

      // const isRenderJob = this[`__quu477#${containerId}__`] || !!this.renderJobsMap_[containerId];
      // const useMicroTaskQueue = isRenderJob && !stackAt.includes('scheduler.js') && 0 ? true : false; // avoid immediate job


      const ax = this[`__quu477#${containerId}__`];
      const hostIs = (this.hostElement || 0).is;
      const useMicroTaskQueue2 = evaluteUseMicroTaskQueue(ax, containerId, hostIs, this, this.hostElement);

      const container = this.getStampContainer7409_(containerId);
      const pChildren = (MEMORY_RELEASE_NF00 && container instanceof Node && container.isConnected) ? [...container.children] : null;
      renderPathMake(pChildren)

      containerMapping.set(container, 
        (this[wk] || (this[wk] = mWeakRef(this)))
      );

      if (bEventCb) container.setAttribute('ytx-flushing', '2');
      else if (!container.hasAttribute('ytx-flushing')) container.setAttribute('ytx-flushing', '1');

      // let dataList_ = dataList;
      let dataList_ = typeof (dataList || 0) === 'object' ? (dataList.length >= 1 ? dataList.slice() : []) : dataList;

      dataList = null;
      const gid = this[`__$$stampSID$$#${containerId}__`] = genId();
      let fq = 0;
      const f = (() => {
        if(fq) return;
        fq = 1;
        if (gid !== this[`__$$stampSID$$#${containerId}__`]) { return; }
        this[`__$$stampSFn$$#${containerId}__`] = null;
        const container = this.getStampContainer7409_(containerId);

        this.__lat457__ = this.__lat457__ || new Set();
        if(!container[wk]) container[wk] = mWeakRef(container);
        this.__lat457__.add(container[wk]);
        fixContainerApi(container);

        // let q = this.deferredBindingTasks_;
        // this.deferredBindingTasks_ = [];
        this.__qsd477__ = useMicroTaskQueue2 ? 2 : 1;
        let e_;
        try {
          this.stampDomArray7409_(dataList_, containerId, typeOrConfig, false, bEventCb, bStableList);
        } catch (e) { e_ = e }
        this.__qsd477__ = false;
        dataList_ = typeOrConfig = null;
        fixContainerApi(container);
        // this.deferredBindingTasks_ = q;
        if(e_ && e_.message !== 'e5bd8d2f') throw e_;
        if (!e_) {
          // container.setAttribute('ytx-flushing', '0');
        }
        // if( container.childElementCount === 0 ){
        //   container.setAttribute('ytx-flushing', '0');
        //   this.markDirty && this.markDirty();
        //   bEventCb && dispatchYtEvent(this.hostElement, "yt-rendererstamper-finished", {
        //     container
        //   });
        // }




      });
      this[`__$$stampSFn$$#${containerId}__`] = f;
      this[`__$$stampSqq$$#${containerId}__`] = f;
      useMicroTaskQueue2 ? addTask2(f) : f();
      executeTasks();

      pChildren && Promise.resolve(pChildren).then(pChildren => {
        for (const node of pChildren) {
          if (node.isConnected === false) {
            _removedElements.addNode(node); // rn54006
          }
        }
        pChildren.length = 0;
        pChildren = null;
      });

      // console.log(58801, this.hostElement.parentNode instanceof HTMLElement_);

      return undefined;

    }

    const stampDomArraySplices_ = function (stampKey, containerId, indexSplicesObj) {


      const sqq = this[`__$$stampSqq$$#${containerId}__`];
      if (typeof sqq === 'function') sqq();

      // trigger in rendererStamperApplyChangeRecord_

      if (((indexSplicesObj || 0).indexSplices || 0).length > 0 && indexSplicesObj.indexSplices instanceof Array) {
      } else {
        return this.stampDomArraySplices7409_(stampKey, containerId, indexSplicesObj);
      }


      // trigger in rendererStamperApplyChangeRecord_

      // const stackAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];
      // const useMicroTaskQueue = (stackAt.includes('.rendererStamperApplyChangeRecord_'));
      // const useMicroTaskQueue = stackAt.includes('.<anonymous>') ? true : false;
      

      // const stackAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];

      // const isRenderJob = this[`__quu477#${containerId}__`] || !!this.renderJobsMap_[containerId];
      // const useMicroTaskQueue = isRenderJob && !stackAt.includes('scheduler.js') && 0 ? true : false; // avoid immediate job
      // const useMicroTaskQueue = this[`__quu477#${containerId}__`] ? true : false;

      const ax = this[`__quu477#${containerId}__`];
      const hostIs = (this.hostElement || 0).is;
      const useMicroTaskQueue2 = evaluteUseMicroTaskQueue(ax, containerId, hostIs, this, this.hostElement);


      // const stackAt = `\n\n${new Error().stack}\n\n`.replace(/[\r\n]([^\r\n]*?\.user\.js[^\r\n]*?[\r\n]+)+/g, '\n').replace(/[\r\n]([^\r\n.]+[\r\n]+)+/g, '\n').trim().split(/[\r\n]+/)[0];
      // const useMicroTaskQueue = true;
      
      const container = this.getStampContainer7409_(containerId);

      containerMapping.set(container, 
        (this[wk] || (this[wk] = mWeakRef(this)))
      );
      
      const bEventCb = this.stampDom[stampKey].events;
      if (bEventCb) container.setAttribute('ytx-flushing', '2');
      else if (!container.hasAttribute('ytx-flushing')) container.setAttribute('ytx-flushing', '1');

      // let indexSplicesObj_ = indexSplicesObj;
      // if (typeof indexSplicesObj === 'object' && indexSplicesObj.indexSplices instanceof Array) {
      //   indexSplicesObj_ = {
      //     indexSplices: indexSplicesObj.indexSplices.map(slice => {
      //       const { index, addedCount, removed, object, type } = slice;
      //       this[`__$$stampSpliceObj$$#${containerId}__`] = (object[wk] || (object[wk] = mWeakRef(object)));
      //       return { index, addedCount, removed, object, type };
      //     })
      //   };
      // }


      indexSplicesObj.indexSplices.forEach(slice => {
        const object = slice.object;
        if (!object || typeof object !== 'object') return;
        // const { index, addedCount, removed, object, type } = slice;
        this[`__$$stampSpliceObj$$#${containerId}__`] = (object[wk] || (object[wk] = mWeakRef(object)));
        // return { index, addedCount, removed, object, type };
      });

      // let indexSplicesObj_ = indexSplicesObj;

      // console.log(128783, indexSplicesObj)

      // let indexSplicesObj_ = indexSplicesObj.map(slice => {
      //   const { index, addedCount, removed, object, type } = slice;
      //   return { index, addedCount, removed, object, type };
      // });

      indexSplicesObj = null;

      if (!this[`__$$stampSID$$#${containerId}__`]) this[`__$$stampSID$$#${containerId}__`] = genId();
      const gid = this[`__$$stampSID$$#${containerId}__`];
      let fq = 0;
      const f = (() => {
        if (fq) return;
        fq = 1;
        if (gid !== this[`__$$stampSID$$#${containerId}__`]) { return; }
        if (this[`__$$stampSFn$$#${containerId}__`]) this[`__$$stampSFn$$#${containerId}__`]();
        const container = this.getStampContainer7409_(containerId);
        if (!container) return;

        // console.log(388 , kRef(this[`__$$stampSpliceObj$$#${containerId}__`]))

        const object = kRef(this[`__$$stampSpliceObj$$#${containerId}__`]);
        // const elementKeys = new Set(Array.prototype.map.call((container.__domApi || container).children, e=>e[s52]));
        const mapping = this.stampDom[stampKey].mapping;

        const map = new Map();

        const currentObjKeys = object.map(objEntry => {
          const mappingKey = uA4(mapping, objEntry);
          if(!mappingKey) return null;
          const data = objEntry[mappingKey];
          if (!data[s52]) data[s52] = genId();
          map.set(data[s52], objEntry);
          // return ({
          //   objEntry,
          //   data: data,
          //   mappingKey: mappingKey,
          //   key: data[s52],
          //   exist: elementKeys.has(data[s52])
          // });
          return data[s52]

        });

        const oldDomKeys = reflectApply(Array.prototype.map, (container.__domApi || container).children, [node => node[s52]]);

        // console.log(currentObjKeys, oldDomKeys, diffSplices(oldDomKeys, currentObjKeys));

        const splices = diffSplices(oldDomKeys, currentObjKeys);

        // let myObject = object;
        let indexSplicesObj_ = {
          indexSplices: splices.map(splice => {
            const index = splice[0];
            const removedLen = splice[1];
            const added = splice[2];
            const addedCount = added.length;
            const object = {};
            object.length = index + addedCount;
            for (let i = 0; i < addedCount; i++) {
              object[index + i] = map.get(added[i]);
            }
            const removed = {};
            removed.length = removedLen;

            return { index, removed, object, addedCount }
          })
        };
        map.clear();


        this.__lat457__ = this.__lat457__ || new Set();
        if (!container[wk]) container[wk] = mWeakRef(container);
        this.__lat457__.add(container[wk]);
        fixContainerApi(container);

        // console.log(3882, indexSplicesObj_)
        // let q = this.deferredBindingTasks_;
        // this.deferredBindingTasks_ = [];
        this.__qsd477__ = useMicroTaskQueue2 ? 2 : 1;
        let e_;
        try {
          this.stampDomArraySplices7409_(stampKey, containerId, indexSplicesObj_);
        } catch (e) { e_ = e; }
        this.__qsd477__ = false;
        indexSplicesObj_ = null;
        stampKey = indexSplicesObj_ = null;
        fixContainerApi(container);
        // this.deferredBindingTasks_ = q;
        if (e_ && e_.message !== 'e5bd8d2f') throw e_;
        if (!e_) {
          // container.setAttribute('ytx-flushing', '0');
        }


      });
      this[`__$$stampSqq$$#${containerId}__`] = f;
      useMicroTaskQueue2 ? addTask2(f) : f();
      executeTasks();

      // console.log(58802, this.hostElement.parentNode instanceof HTMLElement_);

      return undefined;

    }



    const stampDomArrayWB_ = function (objWr, containerId, xxx_, renderJob0, dt0a) {
      const dt0 = dt0a[0];
      const dt1 = Date.now();
      const obj = kRef(objWr);
      if (!obj) return;
      const xxx = obj[`__stampDomArrayArgs_xxx__#${containerId}__`];
      if (xxx !== xxx_) return;
      const dataList = obj[`__stampDomArrayArgs_dataList__#${containerId}__`];
      const typeOrConfig = kRef(obj[`__stampDomArrayArgs_typeOrConfig__#${containerId}__`]);
      const bReuse = obj[`__stampDomArrayArgs_bReuse__#${containerId}__`];
      const bEventCb = obj[`__stampDomArrayArgs_bEventCb__#${containerId}__`];
      const bStableList = obj[`__stampDomArrayArgs_bStableList__#${containerId}__`];
      const renderJob1 = obj.renderJobsMap_[containerId]
      // console.log(3188, dt0, dt1, renderJob0, renderJob1)
      obj[`__quu477#${containerId}__`] = [renderJob0, (dt1 - dt0 >= 1), renderJob1];
      let e_, r;
      try {
        r = obj.stampDomArray_(dataList, containerId, typeOrConfig, bReuse, bEventCb, bStableList);
      } catch (e) {
        e_ = e;
      }
      obj[`__quu477#${containerId}__`] = false;
      if (e_) throw e_;
      return r;
    };



    stampDomArray_.bind = function (obj, ...args) {
      let [dataList, containerId, typeOrConfig, bReuse, bEventCb, bStableList] = args;
      if (!obj[wk]) obj[wk] = mWeakRef(obj);
      obj[`__stampDomArrayArgs_dataList__#${containerId}__`] = dataList;
      const typeOrConfig_ = typeof (typeOrConfig || 0) === 'object' ? (typeOrConfig[wk] || (typeOrConfig[wk] = mWeakRef(typeOrConfig))) : typeOrConfig;
      obj[`__stampDomArrayArgs_typeOrConfig__#${containerId}__`] = typeOrConfig_;
      obj[`__stampDomArrayArgs_bReuse__#${containerId}__`] = bReuse;
      obj[`__stampDomArrayArgs_bEventCb__#${containerId}__`] = bEventCb;
      obj[`__stampDomArrayArgs_bStableList__#${containerId}__`] = bStableList;
      const xxx = obj[`__stampDomArrayArgs_xxx__#${containerId}__`] = `${Math.random()}_${Date.now()}`;


      const renderJob = obj.renderJobsMap_[containerId];

      const dt0a = [Date.now()];
      queueMicrotask_(() => { dt0a[0] = 0 });
      return stampDomArrayWB_.bind(null, obj[wk], containerId, xxx, renderJob, dt0a);
    };


    const stampDomArraySplicesWB_ = function (objWr, stampKey, containerId, indexSplicesObj, renderJob0, dt0a) {
      const dt0 = dt0a[0];
      const dt1 = Date.now();
      const obj = kRef(objWr);
      if (!obj) return;
      const renderJob1 = obj.renderJobsMap_[containerId];
      obj[`__quu477#${containerId}__`] = [renderJob0, (dt1 - dt0 >= 1), renderJob1];
      let e_, r;
      try {
        r = obj.stampDomArraySplices_(stampKey, containerId, indexSplicesObj);
      } catch (e) {
        e_ = e;
      }
      obj[`__quu477#${containerId}__`] = false;
      if (e_) throw e_;
      return r;
    };



    stampDomArraySplices_.bind = function (obj, ...args) {
      let [stampKey, containerId, indexSplicesObj] = args;
      if (!obj[wk]) obj[wk] = mWeakRef(obj);

      const renderJob = obj.renderJobsMap_[containerId];

      const dt0a = [Date.now()];
      queueMicrotask_(() => { dt0a[0] = 0 });
      return stampDomArraySplicesWB_.bind(null, obj[wk], stampKey, containerId, indexSplicesObj, renderJob, dt0a);
    };

    const flushRenderStamperComponentBindings7419_ = function () {
      const tasks = this.deferredBindingTasks_;
      if (!(tasks || 0).length) return;
      const hostElement = this.hostElement;
      if ((hostElement instanceof Node) && hostElement.nodeType === 1) {
        if (hostElement.isConnected === true) {
          this.flushRenderStamperComponentBindings7409_();
        }
      } else if (hostElement) {
        console.log('flushRenderStamperComponentBindings7419_ 002')
        this.flushRenderStamperComponentBindings7409_();
      } else {
        console.log('flushRenderStamperComponentBindings7419_ 003')
        tasks.length = 0;
      }
    }

    return { getStampContainer_, createComponent_, deferRenderStamperBinding_, flushRenderStamperComponentBindings_, stampDomArray_, stampDomArraySplices_, flushRenderStamperComponentBindings7419_ };

  }

  const keyStConnectedCallback = Symbol(); // avoid copying the value

  const dmf = new WeakMap();

  let nativeHTMLElement = Reflect.getPrototypeOf(HTMLFontElement);

  if (!nativeHTMLElement.prototype.connectedCallback) {
    nativeHTMLElement.prototype.connectedCallback79 = nativeHTMLElement.prototype.connectedCallback;
    nativeHTMLElement.prototype.connectedCallback = function () {
      let r;
      if (this.connectedCallback79) r = reflectApply(this.connectedCallback79, this, arguments);
      return r;
    }
  }
  const pvr = Symbol()

  let stampDomArrayFnStore = null;
  const setupMap = new WeakSet();

  const setupYtComponent = (cnt) => {
    const cProto = Reflect.getPrototypeOf(cnt || 0) || 0;
    if (!cProto || setupMap.has(cProto)) return;
    setupMap.add(cProto);
    if (FIX_stampDomArray && !(cProto[pvr] & 1) && 'stampDomArray_' in cProto) {
      cProto[pvr] |= 1;

      if (FIX_stampDomArray && !location.pathname.startsWith('/live_chat') && cProto.stampDomArray_) {

        propChecker(cProto, {
          "getStampContainer_": 1,
          "getComponentName_": 2,
          "deferRenderStamperBinding_": [3, 4],
          "flushRenderStamperComponentBindings_": 0,
        });

        const b = cProto.stampDomArray_.length === 6
          && cProto.getStampContainer_ && cProto.getStampContainer_.length === 1
          && cProto.createComponent_ && (cProto.createComponent_.length === 4 || cProto.createComponent_.length === 3)
          && cProto.deferRenderStamperBinding_ && (cProto.deferRenderStamperBinding_.length === 4 || cProto.deferRenderStamperBinding_.length === 3)
          && cProto.flushRenderStamperComponentBindings_ && cProto.flushRenderStamperComponentBindings_.length === 0
          && cProto.deferRenderStamperBinding_ === cnt.deferRenderStamperBinding_
        if (!b) {
          console.warn("YouTube Coding Changed. createStampDomFns_() is not applied")
        } else if (!cProto.createComponent7409_ && !cProto.deferRenderStamperBinding7409_ && !cProto.flushRenderStamperComponentBindings7409_) {

          if (!stampDomArrayFnStore) stampDomArrayFnStore = createStampDomFnsC_();
          const { getStampContainer_, createComponent_, deferRenderStamperBinding_, flushRenderStamperComponentBindings_, stampDomArray_, stampDomArraySplices_, flushRenderStamperComponentBindings7419_ } = stampDomArrayFnStore;

          cProto.getStampContainer7409_ = cProto.getStampContainer_;
          cProto.createComponent7409_ = cProto.createComponent_;
          cProto.deferRenderStamperBinding7409_ = cProto.deferRenderStamperBinding_;
          cProto.flushRenderStamperComponentBindings7409_ = cProto.flushRenderStamperComponentBindings_;
          cProto.stampDomArray7409_ = cProto.stampDomArray_;
          cProto.stampDomArraySplices7409_ = cProto.stampDomArraySplices_;

          cProto.getStampContainer_ = getStampContainer_;
          cProto.createComponent_ = createComponent_;
          cProto.deferRenderStamperBinding_ = deferRenderStamperBinding_;
          cProto.flushRenderStamperComponentBindings_ = flushRenderStamperComponentBindings_;
          cProto.stampDomArray_ = stampDomArray_;
          cProto.stampDomArraySplices_ = stampDomArraySplices_;
          cProto.flushRenderStamperComponentBindings7419_ = flushRenderStamperComponentBindings7419_;



        }
      }





      // if(false && cProto._runEffectsForTemplate && !cProto._runEffectsForTemplate6344) {
      //   cProto._runEffectsForTemplate6344 = cProto._runEffectsForTemplate;

      //   if(cProto._runEffectsForTemplate6344.length === 4){

      //     cProto._runEffectsForTemplate = function (c, d, e, g) {
      //       const cnt = this;
      //       const { propertyEffects, nodeList, firstChild } = c;
      //       cnt._runEffectsForTemplate6344({ propertyEffects, nodeList, firstChild }, d, e, g);

      //     }

      //   }

      // }

    }
  };

  (FIX_stampDomArray) && Object.defineProperty(Object.prototype, 'connectedCallback', {
    get() {

      const f = this[keyStConnectedCallback];
      if (this.is) {
        setupYtComponent(this);
      }
      return f;
    },
    set(nv) {
      let gv = nv;
      this[keyStConnectedCallback] = gv; // proto or object
      return true;
    },
    enumerable: false,
    configurable: true

  });

  if (FIX_ACTIONS_TOOLTIPS) {
    pLoad.then(() => {
      addNewCSS("#actions .tp-yt-paper-tooltip{white-space:nowrap}");
    });
  }

  if (FIX_fix_requestIdleCallback_timing && !window.requestIdleCallback471 && typeof window.requestIdleCallback === 'function') {
    const waitingIds = new Set(); // fired by the browser but still waiting for pLoad
    window.requestIdleCallback471 = window.requestIdleCallback;
    window.requestIdleCallback = function (f, ...args) {
      const id = (this || window).requestIdleCallback471(async function () {
        waitingIds.add(id);
        await pLoad.then();
        if (!waitingIds.delete(id)) return; // cancelled
        // await new Promise(nextBrowserTick_);
        reflectApply(f, this, arguments);
      }, ...args);
      return id;
    }
    const cancelIdleCallback_ = window.cancelIdleCallback;
    window.cancelIdleCallback = function (id) {
      waitingIds.delete(id);
      return reflectApply(cancelIdleCallback_, this || window, arguments);
    }
  }

  pLoad.then(() => {

    let nonce = document.querySelector('style[nonce]');
    nonce = nonce ? nonce.getAttribute('nonce') : null;
    const st = document.createElement('style');
    if (typeof nonce === 'string') st.setAttribute('nonce', nonce);
    st.textContent = "none-element-k47{order:0}";
    st.addEventListener('load', () => {
      pf31.resolve();
      p59 = 1;
    }, false);
    (document.body || document.head || document.documentElement).appendChild(st);

  });

  const prepareLogs = [];

  const skipAdsDetection = new Set(['/robots.txt', '/live_chat', '/live_chat_replay']);

  let winError00 = window.onerror;

  let fix_error_many_stack_state = !FIX_error_many_stack ? 0 : skipAdsDetection.has(location.pathname) ? 2 : 1;

  if (!JSON || !('parse' in JSON)) fix_error_many_stack_state = 0;

  ; fix_error_many_stack_state === 1 && (() => {


    let p1 = winError00;

    let stackNeedleDetails = null;

    Object.defineProperty(Object.prototype, 'matchAll', {
      get() {
        stackNeedleDetails = this;
        return true;
      },
      enumerable: true,
      configurable: true
    });

    try {
      JSON.parse("{}");
    } catch (e) {
      console.warn(e)
      fix_error_many_stack_state = 0;
    }

    delete Object.prototype['matchAll'];

    let p2 = window.onerror;

    window.onerror = p1;

    if (fix_error_many_stack_state === 0) return;

    if (stackNeedleDetails) {
      JSON.parse.stackNeedleDetails = stackNeedleDetails;
      stackNeedleDetails.matchAll = true;
    }

    if (p1 === p2) return (fix_error_many_stack_state = 0);

    // p1!==p2
    fix_error_many_stack_state = !stackNeedleDetails ? 4 : 3;

  })();

  ; fix_error_many_stack_state === 2 && (() => {


    let p1 = winError00;

    let objectPrune = null;
    let stackNeedleDetails = null;

    Object.defineProperty(Function.prototype, 'findOwner', {
      get() {
        objectPrune = this;
        return this._findOwner;
      },
      set(nv) {
        this._findOwner = nv;
        return true;
      },
      enumerable: true,
      configurable: true
    });

    Object.defineProperty(Object.prototype, 'matchAll', {
      get() {
        stackNeedleDetails = this;
        return true;
      },
      enumerable: true,
      configurable: true
    });

    try {
      JSON.parse("{}");
    } catch (e) {
      console.warn(e)
      fix_error_many_stack_state = 0;
    }

    delete Function.prototype['findOwner'];
    delete Object.prototype['matchAll'];

    let p2 = window.onerror;

    if (p1 !== p2) return (fix_error_many_stack_state = 4); // p1 != p2

    if (fix_error_many_stack_state == 0) return;

    // the following will only execute when Brave's scriptlets.js is executed.

    prepareLogs.push("fix_error_many_stack_state NB")

    if (stackNeedleDetails) {
      stackNeedleDetails.pattern = null;
      stackNeedleDetails.re = null;
      stackNeedleDetails.expect = null;
      stackNeedleDetails.matchAll = true;
    }

    if (objectPrune) {
      objectPrune.findOwner = objectPrune.mustProcess = objectPrune.logJson = () => { }
      delete objectPrune._findOwner;
    }

    fix_error_many_stack_state = 3;
    JSON.parse.stackNeedleDetails = stackNeedleDetails;
    JSON.parse.objectPrune = objectPrune;

  })();

  ; fix_error_many_stack_state === 3 && (() => {


    let p1 = winError00;

    try {
      JSON.parse("{}");
    } catch (e) {
      console.warn(e)
      fix_error_many_stack_state = 0;
    }

    let p2 = window.onerror;

    if (p1 === p2) return;

    window.onerror = p1;

    if (fix_error_many_stack_state === 0) return;

    fix_error_many_stack_state = 4; // p1 != p2


  })();

  fix_error_many_stack_state === 4 && (() => {

    // the following will only execute when Brave's scriptlets.js is executed.

    prepareLogs.push("fix_error_many_stack_state AB")

    JSON.parseProxy = JSON.parse;

    JSON.parse = ((parse) => {

      parse = parse.bind(JSON); // get a new instance of the current JSON.parse
      return function (text, reviver) {
        const onerror = window.onerror;
        window.onerror = null;
        try {
          return parse(...arguments);
        } finally {
          window.onerror = onerror;
        }
      }

    })(JSON.parse);


  })();


  // << if FIX_yt_player >>

  // credit to @nopeless (https://greasyfork.org/scripts/471489-youtube-player-perf/)
  const PERF_471489_ = true;
  // PERF_471489_ is not exactly the same to Youtube Player perf v0.7
  // This script uses a much gentle way to tamer the JS engine instead.
  const PREF_COLLECT_CSS_TRANSFORMS = false;
  const PREF_COARSE_CSS_TRANSFORM = true;

  // << end >>

  // const steppingScaleN = 200; // transform: scaleX(k/N); 0<k<N



  const nilFn = () => { };

  let isMainWindow = false;
  try {
    isMainWindow = window.document === window.top.document
  } catch (e) { }

  if (FIX_CHAT_FRAME_LEAKAGE && !isMainWindow) {
    // BotGuard stores one object per page as window.top["havuokmhhs-<EVENT_ID>"] and never deletes it.
    // The object made by the chat frame retains the entire chat page after the frame is removed or navigated.
    window.addEventListener('pagehide', (evt) => {
      if (evt.persisted) return;
      try {
        const top = window.top;
        for (const key of Object.keys(top)) {
          if (key.startsWith('havuokmhhs-') && top[key] instanceof Object) delete top[key]; // `Object` of this frame; not the one made by the main page
        }
      } catch (e) { }
    });
  }

  let NO_PRELOAD_GENERATE_204_BYPASS = NO_PRELOAD_GENERATE_204 ? false : true;
  let headLinkCollection = null;


  const assertor = (f) => f() || console.assert(false, `${f}`);

  // The YouTube engine which the signatures in this script were last checked with. Update it together with the signatures.
  const YT_ENGINE_CHECKED = {
    date: '2026.12.30',
    scheduler: 'https://www.youtube.com/s/desktop/10f48ce7/jsbin/scheduler.vflset/scheduler.js',
    player: 'https://www.youtube.com/s/player/e03ac44d/player_es6_tcl.vflset/en_US/base.js',
    // `am` and `rs` differ between users
    main: 'https://www.youtube.com/s/_/ytmainappweb/_/js/k=ytmainappweb.base_module_set.en_US.7y4BxdKEazE.2021.O/am=AAAAAACAABAADABo/d=1/br=1/rs=AGKMywHzjZM0N-i6At1UDZ8U58fYJp50Vw/m=base',
    chat: 'https://www.youtube.com/s/_/ytmainappweb/_/js/k=ytmainappweb.live_chat_base.en_US.jJWrFIIlVUQ.2021.O/am=AAAAAAAAAAAgBgAg/d=0/br=1/rs=AGKMywFiLj8MSbMg674BCMjiXBrImudDVg'
  };

  const ytEngineVersions = () => {
    const current = [];
    for (const { src } of document.scripts) {
      if (src.includes('/scheduler.js') || src.includes('/s/player/') || src.includes('ytmainappweb.')) current.push(src);
    }
    const checked = [YT_ENGINE_CHECKED.scheduler, ...(isChatRoomURL ? [YT_ENGINE_CHECKED.chat] : [YT_ENGINE_CHECKED.player, YT_ENGINE_CHECKED.main])];
    return `\nlast checked (${YT_ENGINE_CHECKED.date}):\n  ${checked.join('\n  ')}\ncurrent:\n  ${current.join('\n  ') || 'unknown'}\n`;
  };

  /** Tell what is changed in YouTube's coding. `args` are the related objects for inspection. */
  const reportYtEngine = (message, ...args) => {
    console.warn(`[yt-js-engine-tamer] [signature] YouTube engine is changed. ${message}${ytEngineVersions()}`, ...args);
  };

  /**
   * Signature = `${params}.${symbols}.${words}`
   * Line wraps inserted by YouTube's compiler and the name in method shorthand (`foo_(a){}` vs `function(a){}`) are not counted.
   * See YT_ENGINE_CHECKED for the YouTube engine which the signatures were last checked with.
   * @param {Function} f
   * @param {string} [d] expected signature(s), separated by `|`
   */
  const fnIntegrity = (f, d) => {
    if (!f || typeof f !== 'function') {
      console.warn('f is not a function', f, d ? `expected signature = ${d}` : '');
      return;
    }
    const p = `${f}`, l = p.length;
    let s = 0, w = 0, i = 0, q = 0, c = 0;
    let inWord = true; // the leading word (`function` or method name) is not counted
    // skip the name in method shorthand
    while (i < l && ((c = p.charCodeAt(i)) === 95 /* _ */ || c === 36 /* $ */ || (c >= 48 && c <= 57) || ((c | 32) >= 97 && (c | 32) <= 122))) i++;
    if (c !== 40 /* ( */) i = 0;
    for (; i < l; i++) {
      c = p.charCodeAt(i);
      if (c === 10 || c === 13) continue; // line wrap
      if ((c | 32) >= 97 && (c | 32) <= 122) { // a-z A-Z
        if (!inWord) {
          w++;
          if (q === 36 /* $ */) s--;
          inWord = true;
        }
      } else {
        s++;
        inWord = false;
      }
      q = c;
    }
    const itz = `${f.length}.${s}.${w}`;
    return d ? d.split('|').includes(itz) : itz;
  };

  // tag -> { method: [name of the saved original, accepted signature(s) separated by `|`] }
  const YT_ENGINE_METHODS = {
    'ytd-app,yt-live-chat-app': {
      created: ['created56', '0.21.12|0.30.19'],
      onYtAction_: ['onYtAction57_', '1.10.6'],
    },
    'ytd-masthead': {
      getStampContainer_: ['getStampContainer7409_', '1.28.10'],
      createComponent_: ['createComponent7409_', '3.165.91'],
      deferRenderStamperBinding_: ['deferRenderStamperBinding7409_', '4.21.15'],
      flushRenderStamperComponentBindings_: ['flushRenderStamperComponentBindings7409_', '0.104.64'],
      stampDomArray_: ['stampDomArray7409_', '6.388.236'],
      stampDomArraySplices_: ['stampDomArraySplices7409_', '3.392.244'],
    },
    'yt-icon': {
      handlePropertyChange: ['handlePropertyChange671', '0.187.126|0.150.103'],
      determineIconSet: ['determineIconSet671', '4.77.47|4.58.35'],
      switchToYtSysIconset: ['switchToYtSysIconset671', '4.245.139|4.216.114'],
      useYtSysIconsetForMissingIcons: ['useYtSysIconsetForMissingIcons671', '4.88.49|4.65.35'],
      renderIcon: ['renderIcon671', '2.299.195|2.276.178'],
    },
    'dom-if': {
      __createAndInsertInstance: ['__createAndInsertInstance239', '1.96.46'],
      __teardownInstance: ['__teardownInstance239', '0.72.41'],
      __ensureTemplate: ['__ensureTemplate847', '0.87.40'],
    },
    'yt-formatted-string': {
      setNodeStyle_: ['setNodeStyle17_', '2.207.112'],
    },
    'ytd-video-primary-info-renderer': {
      fetchUpdatedMetadata: ['fetchUpdatedMetadata717', '1.45.21'],
      scheduleInitialUpdatedMetadataRequest: ['scheduleInitialUpdatedMetadataRequest717', '0.44.25'],
    },
    'ytd-popup-container': {
      handleOpenPopupAction: ['handleOpenPopupAction3868', '3.327.190'],
    },
  };

  /**
   * Tell in DevTools whether the hooks are applied and whether the hooked methods are changed by YouTube.
   * Only the elements on the page are checked. The others are checked after the later page navigations.
   */
  const checkYtEngine = () => {
    const pending = new Set(Object.keys(YT_ENGINE_METHODS));
    let reported = false;
    const check = () => {
      const problems = [];
      const functions = [];
      let count = 0;
      for (const tag of pending) {
        const element = document.querySelector(tag);
        const cProto = element && insp(element).constructor.prototype;
        if (!cProto) continue;
        pending.delete(tag);
        const methods = YT_ENGINE_METHODS[tag];
        for (const name in methods) {
          const [saved, expected] = methods[name];
          count++;
          if (typeof cProto[name] !== 'function') {
            problems.push(`${tag}.${name} is missing`);
            continue;
          }
          const hooked = typeof cProto[saved] === 'function'; // false if the feature is disabled or not for this page
          const f = hooked ? cProto[saved] : cProto[name];
          if (!fnIntegrity(f, expected) && !`${f}`.includes('\n ')) { // indented = replaced by another userscript; YouTube's coding is minified
            problems.push(`${tag}.${name} is changed${hooked ? '' : ' and not hooked'}; signature = ${fnIntegrity(f)}; expected = ${expected}`);
            functions.push(f);
          }
        }
      }
      if (problems.length > 0) {
        reportYtEngine(`${problems.length} of ${count} methods\n- ${problems.join('\n- ')}`, ...functions);
      } else if (count > 0 && !reported) {
        console.log(`[yt-js-engine-tamer] [signature] YouTube engine check - OK (${count} methods)${ytEngineVersions()}`);
      }
      if (count > 0) reported = true;
      if (pending.size === 0) document.removeEventListener('yt-navigate-finish', checkLater, true);
    };
    let tid = 0;
    const checkLater = () => {
      if (tid) clearTimeout(tid);
      tid = setTimeout(check, 8000);
    };
    if (!isChatRoomURL) document.addEventListener('yt-navigate-finish', checkLater, true);
    checkLater();
    setTimeout(() => {
      // e.g. an adblocker scriptlet defines ytcfg.data_.EXPERIMENT_FLAGS before YouTube does -> scheduler.js: Uncaught TypeError ... 'web_emulated_idle_callback_delay'
      if (!(win.ytglobal || 0).schedulerInstanceInstance_ && document.querySelector('script[src*="/scheduler.js"]')) {
        console.warn('[yt-js-engine-tamer] YouTube scheduler is not created. scheduler.start fix is not applied. See the error of scheduler.js in the console.');
      }
    }, 8000);
  };

  promiseForCustomYtElementsReady.then(checkYtEngine);

  const getZqOu = (_yt_player) => {

    const w = 'ZqOu';

    let arr = [];

    const candidateKeys = [];

    for (const k of Reflect.ownKeys(_yt_player)) {
      const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;

      const p = typeof v === 'function' ? v.prototype : 0;

      if (p) {

        let q = 0;

        if (typeof p.start === 'function') q += 50;
        if (typeof p.isActive === 'function') q += 50;
        if (typeof p.stop === 'function') q += 50;

        if (q < 150) continue;

        if (typeof p.start === 'function' && p.start.length === 0) q += 20;
        if (typeof p.isActive === 'function' && p.isActive.length === 1) q += 20;
        if (typeof p.stop === 'function' && p.stop.length === 1) q += 20;

        if (typeof p.isActive === 'function' && p.isActive.length < 1) q -= 20;
        if (typeof p.stop === 'function' && p.stop.length < 1) q -= 20;

        if (typeof p.isComplete === 'function') q -= 5;
        if (typeof p.getStatus === 'function') q -= 5;
        if (typeof p.getResponseHeader === 'function') q -= 5;
        if (typeof p.getLastError === 'function') q -= 5;
        if (typeof p.send === 'function') q -= 5;
        if (typeof p.abort === 'function') q -= 5;
        if (typeof p.sample === 'function') q -= 5;
        if (typeof p.initialize === 'function') q -= 5;
        if (typeof p.fail === 'function') q -= 5;
        if (typeof p.getName === 'function') q -= 5;

        candidateKeys.push({ key: k, score: q });

      }

    }

    candidateKeys.sort((a, b) => b.score - a.score);

    for(const candidate of candidateKeys){

      const k = candidate.key;
      const v = objectHasOwn(_yt_player, k) && _yt_player[k];

      const p = typeof v === 'function' ? v.prototype : 0;

      const pKeys = new Set(Reflect.ownKeys(p));
      
      if (p
        && typeof p.start === 'function' && pKeys.has("start") && p.start.length === 0 // Ou
        && typeof p.isActive === 'function' && pKeys.has("isActive") && p.isActive.length === 0
        && typeof p.stop === 'function' && pKeys.has("stop") && p.stop.length === 0
        && !p.isComplete && !p.getStatus && !p.getResponseHeader && !p.getLastError
        && !p.send && !p.abort
        && !p.sample && !p.initialize && !p.fail && !p.getName
        // && !p.dispose && !p.isDisposed

      ) {
        arr = addProtoToArr(_yt_player, k, arr) || arr;


      }
      
    }

    // ZqOu
    if (arr.length === 0) {

      console.error(`[yt-js-engine-tamer] (KeXt.001) Key does not exist. [${w}]`);
    } else {

      if (arr.length !== 1) {
        console.error(`[yt-js-engine-tamer] (KeXt.001) multiple keys for [${w}]`, arr);
      } else {
        console.log(`[yt-js-engine-tamer] (KeXt.001) [${w}]`, arr);
      }
      return arr[0];
    }

  }

  const getZqQu = (_yt_player) => {

    const w = 'ZqQu';

    let arr = [];

    const candidateKeys = [];

    for (const k of Reflect.ownKeys(_yt_player)) {
      const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;

      const p = typeof v === 'function' ? v.prototype : 0;

      if (p) {

        let q = 0;

        if (typeof p.start === 'function') q += 50;
        if (typeof p.isActive === 'function') q += 50;
        if (typeof p.stop === 'function') q += 50;

        if (q < 150) continue;

        if (typeof p.start === 'function' && p.start.length === 1) q += 20;
        if (typeof p.isActive === 'function' && p.isActive.length === 1) q += 20;
        if (typeof p.stop === 'function' && p.stop.length === 1) q += 20;

        if (typeof p.start === 'function' && p.start.length < 1) q -= 20;
        if (typeof p.isActive === 'function' && p.isActive.length < 1) q -= 20;
        if (typeof p.stop === 'function' && p.stop.length < 1) q -= 20;

        if (typeof p.isComplete === 'function') q -= 5;
        if (typeof p.getStatus === 'function') q -= 5;
        if (typeof p.getResponseHeader === 'function') q -= 5;
        if (typeof p.getLastError === 'function') q -= 5;
        if (typeof p.send === 'function') q -= 5;
        if (typeof p.abort === 'function') q -= 5;
        if (typeof p.sample === 'function') q -= 5;
        if (typeof p.initialize === 'function') q -= 5;
        if (typeof p.fail === 'function') q -= 5;
        if (typeof p.getName === 'function') q -= 5;

        candidateKeys.push({ key: k, score: q });

      }

    }

    candidateKeys.sort((a, b) => b.score - a.score);

    for(const candidate of candidateKeys){

      const k = candidate.key;
      const v = objectHasOwn(_yt_player, k) && _yt_player[k];

      const p = typeof v === 'function' ? v.prototype : 0;

      const pKeys = new Set(Reflect.ownKeys(p));
      
      if (p
        && typeof p.start === 'function' && pKeys.has("start") && p.start.length === 1 // Qu
        && typeof p.isActive === 'function' && pKeys.has("isActive") && p.isActive.length === 0
        && typeof p.stop === 'function' && pKeys.has("stop") && p.stop.length === 0
        && !p.isComplete && !p.getStatus && !p.getResponseHeader && !p.getLastError
        && !p.send && !p.abort
        && !p.sample && !p.initialize && !p.fail && !p.getName
        // && !p.dispose && !p.isDisposed

      ) {
        arr = addProtoToArr(_yt_player, k, arr) || arr;


      }
      
    }

    // ZqQu
    if (arr.length === 0) {

      console.error(`[yt-js-engine-tamer] (KeXt.002) Key does not exist. [${w}]`);
    } else {

      if (arr.length !== 1) {
        console.error(`[yt-js-engine-tamer] (KeXt.002) multiple keys for [${w}]`, arr);
      } else {
        console.log(`[yt-js-engine-tamer] (KeXt.002) [${w}]`, arr);
      }
      return arr[0];
    }

  }



  const addProtoToArr = (parent, key, arr) => {


    let isChildProto = false;
    for (const sr of arr) {
      if (parent[key].prototype instanceof parent[sr]) {
        isChildProto = true;
        break;
      }
    }

    if (isChildProto) return;

    arr = arr.filter(sr => {
      if (parent[sr].prototype instanceof parent[key]) {
        return false;
      }
      return true;
    });

    arr.push(key);

    return arr;


  }


  
  const getuG = (_yt_player) => {

    const w = 'uG';

    let arr = [];

    const candidateKeys = [];
    

    for (const k of Reflect.ownKeys(_yt_player)) {
      const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;

      const p = typeof v === 'function' ? v.prototype : 0;

      if (p) {

        let q = 0;

        if (typeof p.createElement === 'function') q += 50;
        if (typeof p.detach === 'function') q += 50;
        if (typeof p.update === 'function') q += 50;
        if (typeof p.updateValue === 'function') q += 50;

        if (q < 200) continue;

        if (typeof p.createElement === 'function' && p.createElement.length === 2) q += 20;
        if (typeof p.detach === 'function' && p.detach.length === 0) q += 20;
        if (typeof p.update === 'function' && p.update.length === 1) q += 20;
        if (typeof p.updateValue === 'function' && p.updateValue.length === 2) q += 20;


        if (typeof p.createElement === 'function' && p.createElement.length < 2) q -= 20;
        if (typeof p.update === 'function' && p.update.length < 1) q -= 20;
        if (typeof p.updateValue === 'function' && p.updateValue.length < 2) q -= 20;

        candidateKeys.push({ key: k, score: q });

      }

    }

    candidateKeys.sort((a, b) => b.score - a.score);

    for(const candidate of candidateKeys){

      const k = candidate.key;
      const v = objectHasOwn(_yt_player, k) && _yt_player[k];

      const p = typeof v === 'function' ? v.prototype : 0;

      const pKeys = new Set(Reflect.ownKeys(p));

      if (p
        && typeof p.createElement === 'function' && pKeys.has("createElement") && p.createElement.length === 2
        && typeof p.detach === 'function' && pKeys.has("detach") && p.detach.length === 0
        && typeof p.update === 'function' && pKeys.has("update") && p.update.length === 1
        && typeof p.updateValue === 'function' && pKeys.has("updateValue") && p.updateValue.length === 2
      ) {

        arr = addProtoToArr(_yt_player, k, arr) || arr;

      }
      
    }

    // uG
    if (arr.length === 0) {

      console.error(`[yt-js-engine-tamer] (KeXt.003) Key does not exist. [${w}]`);
    } else {

      if (arr.length !== 1) {
        console.error(`[yt-js-engine-tamer] (KeXt.003) multiple keys for [${w}]`, arr);
      } else {
        console.log(`[yt-js-engine-tamer] (KeXt.003) [${w}]`, arr);
      }
      return arr[0];
    }

  }


  const isPrepareCachedV = (FIX_avoid_incorrect_video_meta ? true : false) && (window === top);

  let pageSetupVideoId = null; // set at finish; '' for indeterminate state
  let pageSetupState = 0;

  isPrepareCachedV && (() => {

    pageSetupVideoId = '';
    const clearCachedV = () => {
      pageSetupVideoId = '';
      pageSetupState = 0;
    }
    document.addEventListener('yt-navigate-start', clearCachedV, false); // user action
    document.addEventListener('yt-navigate-cache', clearCachedV, false); // pop state
    document.addEventListener('yt-page-data-fetched', clearCachedV, false); // still consider invalid until url is ready in yt-navigate-finish
    document.addEventListener('yt-navigate-finish', () => {
      pageSetupState = 1;
      try {
        const url = new URL(location.href);
        if (!url || !isWatchPageURL(url)) {
          pageSetupVideoId = '';
        } else {
          pageSetupVideoId = url.searchParams.get('v') || '';
        }
      } catch (e) {
        pageSetupVideoId = '';
      }
    }, false);

  })();

  let videoPlayingY = null;

  isPrepareCachedV && (() => {

    let getNext = true;
    let videoPlayingX = {
      get videoId() {
        if (getNext) {
          getNext = false;

          let elements = document.querySelectorAll('ytd-watch-flexy[video-id]');
          const arr = [];
          for (const element of elements) {
            if (!element.closest('[hidden]')) arr.push(element);
          }
          if (arr.length !== 1) this.__videoId__ = '';
          else {
            this.__videoId__ = arr[0].getAttribute('video-id');
          }

        }
        return this.__videoId__ || '';
      }
    }

    videoPlayingY = videoPlayingX;
    const handler = (evt) => {
      const target = (evt || 0).target;
      if (target instanceof HTMLVideoElement) {
        getNext = true;
      }
    }
    document.addEventListener('loadedmetadata', handler, true);
    document.addEventListener('durationchange', handler, true);

  })();



  const cleanContext = async (win) => {
    const waitFn = requestAnimationFrame; // shall have been binded to window
    try {
      let mx = 16; // MAX TRIAL
      const frameId = 'vanillajs-iframe-v1';
      /** @type {HTMLIFrameElement | null} */
      let frame = document.getElementById(frameId);
      let removeIframeFn = null;
      if (!frame) {
        frame = document.createElement('iframe');
        frame.id = frameId;
        const blobURL = typeof webkitCancelAnimationFrame === 'function' && typeof kagi === 'undefined' ? (frame.src = URL.createObjectURL(new Blob([], { type: 'text/html' }))) : null; // avoid Brave Crash
        frame.sandbox = 'allow-same-origin'; // script cannot be run inside iframe but API can be obtained from iframe
        let n = document.createElement('noscript'); // wrap into NOSCRPIT to avoid reflow (layouting)
        n.appendChild(frame);
        while (!document.documentElement && mx-- > 0) await new Promise(waitFn); // requestAnimationFrame here could get modified by YouTube engine
        const root = document.documentElement;
        root.appendChild(n); // throw error if root is null due to exceeding MAX TRIAL
        if (blobURL) Promise.resolve().then(() => URL.revokeObjectURL(blobURL));

        removeIframeFn = (setTimeout) => {
          const removeIframeOnDocumentReady = (e) => {
            e && win.removeEventListener("DOMContentLoaded", removeIframeOnDocumentReady, false);
            e = n;
            n = win = removeIframeFn = 0;
            setTimeout ? setTimeout(() => e.remove(), 200) : e.remove();
          }
          if (!setTimeout || document.readyState !== 'loading') {
            removeIframeOnDocumentReady();
          } else {
            win.addEventListener("DOMContentLoaded", removeIframeOnDocumentReady, false);
          }
        }
      }
      while (!frame.contentWindow && mx-- > 0) await new Promise(waitFn);
      const fc = frame.contentWindow;
      if (!fc) throw "window is not found."; // throw error if root is null due to exceeding MAX TRIAL
      try {
        const { requestAnimationFrame, setTimeout, clearTimeout, cancelAnimationFrame, setInterval, clearInterval, requestIdleCallback, getComputedStyle } = fc;
        const res = { requestAnimationFrame, setTimeout, clearTimeout, cancelAnimationFrame, setInterval, clearInterval, requestIdleCallback, getComputedStyle };
        for (let k in res) res[k] = res[k].bind(win); // necessary
        if (removeIframeFn) Promise.resolve(res.setTimeout).then(removeIframeFn);
        res.animate = fc.HTMLElement.prototype.animate;
        res.perfNow = fc.performance.now;
        return res;
      } catch (e) {
        if (removeIframeFn) removeIframeFn();
        return null;
      }
    } catch (e) {
      console.warn(e);
      return null;
    }
  };

  const promiseForYtActionCalled = new Promise(resolve => {

    const appTag = isChatRoomURL ? 'yt-live-chat-app' : 'ytd-app';
    if (typeof AbortSignal !== 'undefined') {
      let hn = () => {
        if (!hn) return;
        hn = null;
        resolve(document.querySelector(appTag));
      };
      document.addEventListener('yt-action', hn, { capture: true, passive: true, once: true });
    } else {
      let hn = () => {
        if (!hn) return;
        document.removeEventListener('yt-action', hn, true);
        hn = null;
        resolve(document.querySelector(appTag));
      };
      document.addEventListener('yt-action', hn, true);
    }
  });

  cleanContext(window).then(__CONTEXT__ => {
    if (!__CONTEXT__) return null;

    const { requestAnimationFrame, setTimeout, clearTimeout, cancelAnimationFrame, setInterval, clearInterval, animate, requestIdleCallback, getComputedStyle, perfNow } = __CONTEXT__;


    performance.now17 = perfNow.bind(performance);



    __requestAnimationFrame__ = requestAnimationFrame;


    const isGPUAccelerationAvailable = (() => {
      // https://gist.github.com/cvan/042b2448fcecefafbb6a91469484cdf8
      try {
        const canvas = document.createElement('canvas');
        return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
      } catch (e) {
        return false;
      }
    })();

    const foregroundPromiseFn_noGPU = (() => {

      if (isGPUAccelerationAvailable) return null;

      const pd = Object.getOwnPropertyDescriptor(Document.prototype, 'visibilityState');
      if (!pd || typeof pd.get !== 'function') return null;
      const pdGet = pd.get;

      let pr = null;

      let hState = reflectApply(pdGet, document, []) === 'hidden';
      // let cid = 0;
      reflectApply(pureAddEventListener, document, ['visibilitychange', (evt) => {
        const newHState = reflectApply(pdGet, document, []) === 'hidden';
        if (hState !== newHState) {
          // if (cid > 0) cid = clearInterval(cid);
          hState = newHState;
          if (!hState && pr) pr = pr.resolve();
        }
      }]);

      // cid = setInterval(() => {
      //   const newHState = document.visibilityState === 'hidden';
      //   if (hState !== newHState) {
      //     hState = newHState;
      //     if (!hState && pr) pr = pr.resolve();
      //   }
      // }, 100);


      return (() => {
        if (pr) return pr;
        const w = ((!hState && setTimeout(() => {
          if (!hState && pr === w) pr = pr.resolve();
        })), (pr = new PromiseExternal()));
        return w;
      });

    })();


    let rafPromise = null;
    const getRafPromise = () => rafPromise || (rafPromise = new Promise(resolve => {
      requestAnimationFrame(hRes => {
        rafPromise = null;
        resolve(hRes);
      });
    }));

    const foregroundPromiseFn = foregroundPromiseFn_noGPU || getRafPromise;


    const wmComputedStyle = new WeakMap();

    if (!window.__native__getComputedStyle__ && !window.__jst__getComputedStyle__ && typeof window.getComputedStyle === 'function' && window.getComputedStyle.length === 1) {
      window.__native__getComputedStyle__ = getComputedStyle;
      if (ENABLE_COMPUTEDSTYLE_CACHE) {
        window.__original__getComputedStyle__ = window.getComputedStyle;
        window.getComputedStyle = function (elem) {
          if (!(elem instanceof Element) || (arguments.length === 2 && arguments[1]) || (arguments.length > 2)) {
            return window.__original__getComputedStyle__(...arguments);
          }
          let cs = wmComputedStyle.get(elem);
          if (!cs) {
            cs = window.__native__getComputedStyle__(elem);
            wmComputedStyle.set(elem, cs);
          }
          return cs;
        };
      } else {
        window.__original__getComputedStyle__ = null;
      }
      window.__jst__getComputedStyle__ = window.getComputedStyle;
    }

    NO_SCHEDULING_DUE_TO_COMPUTEDSTYLE && promiseForYtActionCalled.then(() => {
      if (typeof window.__jst__getComputedStyle__ === 'function' && window.__jst__getComputedStyle__.length === 1 && window.__jst__getComputedStyle__ !== window.getComputedStyle) {
        window.getComputedStyle = window.__jst__getComputedStyle__;
      }
    });

    const isUrlInEmbed = location.href.includes('.youtube.com/embed/');
    const isAbortSignalSupported = typeof AbortSignal !== "undefined";

    const promiseForTamerTimeout = new Promise(resolve => {
      !isUrlInEmbed && isAbortSignalSupported && document.addEventListener('yt-action', function () {
        setTimeout(resolve, 480);
      }, { capture: true, passive: true, once: true });
      !isUrlInEmbed && isAbortSignalSupported && typeof customElements === "object" && whenCEDefined('ytd-app').then(() => {
        setTimeout(resolve, 1200);
      });
      setTimeout(resolve, 3000);
    });

    const promiseForPageInitied = new Promise(resolve => {
      !isUrlInEmbed && isAbortSignalSupported && document.addEventListener('yt-action', function () {
        setTimeout(resolve, 450);
      }, { capture: true, passive: true, once: true });
      !isUrlInEmbed && isAbortSignalSupported && typeof customElements === "object" && whenCEDefined('ytd-app').then(() => {
        setTimeout(resolve, 900);
      });
      setTimeout(resolve, 1800);
    });

    NO_PRELOAD_GENERATE_204_BYPASS || promiseForPageInitied.then(() => {
      NO_PRELOAD_GENERATE_204_BYPASS = true;
      headLinkCollection = null;
    });


    NATIVE_CANVAS_ANIMATION && (() => {

      observablePromise(() => {
        HTMLCanvasElement.prototype.animate = animate;
      }, promiseForTamerTimeout).obtain();

    })();




    FIX_ytAction_ && (async () => {

      const appTag = isChatRoomURL ? 'yt-live-chat-app' : 'ytd-app';

      const ytdApp = await new Promise(resolve => {

        whenCEDefined(appTag).then(() => {
          const ytdApp = document.querySelector(appTag);
          if (ytdApp) {
            resolve(ytdApp);
            return;
          }
          let mo = new MutationObserver(() => {
            const ytdApp = document.querySelector(appTag);
            if (!ytdApp) return;
            if (mo) {
              mo.disconnect();
              mo.takeRecords();
              mo = null;
            }
            resolve(ytdApp);
          });
          mo.observe(document, { subtree: true, childList: true });
        });

      });

      if (!ytdApp) return;
      const cProto = insp(ytdApp).constructor.prototype;

      if (!cProto) return;
      let mbd = 0;

      const fixer = (_ytdApp) => {
        const ytdApp = insp(_ytdApp);
        if (ytdApp && typeof ytdApp.onYtActionBoundListener_ === 'function' && !ytdApp.onYtActionBoundListener57_) {
          ytdApp.onYtActionBoundListener57_ = ytdApp.onYtActionBoundListener_;
          ytdApp.onYtActionBoundListener_ = ytdApp.onYtAction_.bind(ytdApp);
          mbd++;
        }
      }

      observablePromise(() => {

        if (typeof cProto.created === 'function' && !cProto.created56) {
          cProto.created56 = cProto.created;
          cProto.created = function (...args) {
            const r = this.created56(...args);
            fixer(this);
            return r;
          };
          mbd++;
        }

        if (typeof cProto.onYtAction_ === 'function' && !cProto.onYtAction57_) {
          cProto.onYtAction57_ = cProto.onYtAction_;
          cProto.onYtAction_ = function (...args) {
            Promise.resolve().then(() => this.onYtAction57_(...args));
          };
          mbd++;
        }

        if (ytdApp) fixer(ytdApp);

        /*
        const actionRouter_ = ytdApp ? ytdApp.actionRouter_ : null;
        if (actionRouter_ && typeof actionRouter_.handleAction === 'function' && !actionRouter_.handleAction57) {
          actionRouter_.handleAction57 = actionRouter_.handleAction;
          actionRouter_.handleAction = function (...args) {
            Promise.resolve().then(() => this.handleAction57(...args));
          }
          mbd++;
        }
        */

        // if(mbd === 3) return 1;
        if (mbd >= 3) return 1;

      }, new Promise(r => setTimeout(r, 1000))).obtain();

    })();


    FORCE_NO_REUSEABLE_ELEMENT_POOL && promiseForYtActionCalled.then(async () => {

      const appTag = isChatRoomURL ? 'yt-live-chat-app' : 'ytd-watch-flexy';

      const app = await observablePromise(() => {

        return document.querySelector(appTag);

      }).obtain();

      if (!app) return;

      const appCnt = insp(app);
      FORCE_NO_REUSEABLE_ELEMENT_POOL_fn(appCnt);




    });


    // let _yt_player_promise = null;
    /*
    const getYtPlayerPromise = () => {
      if (!_yt_player_promise) {
        _yt_player_promise = new Promise(resolve => {
          let cid = setInterval(() => {
            let t = (((window || 0)._yt_player || 0) || 0);
            if (t) {
              clearInterval(cid);
              resolve(t);
            }
          }, 1);
          promiseForTamerTimeout.then(() => {
            resolve(null)
          });
        });
      }
      return _yt_player_promise;
    }
    */
    const _yt_player_observable = observablePromise(() => {
      const _yt_player = (((window || 0)._yt_player || 0) || 0);
      if (_yt_player) {
        _yt_player[`__is_yt_player__${Date.now()}`] = 1;
        return _yt_player;
      }
    }, promiseForTamerTimeout);

    const polymerObservable = observablePromise(() => {
      const Polymer = window.Polymer;
      if (typeof Polymer !== 'function') return;
      if (!(Polymer.Base || 0).connectedCallback || !(Polymer.Base || 0).disconnectedCallback) return;
      return Polymer;
    }, promiseForTamerTimeout);

    const schedulerInstanceObservable = observablePromise(() => {
      return (((window || 0).ytglobal || 0).schedulerInstanceInstance_ || 0);
    }, promiseForTamerTimeout);

    const timelineObservable = observablePromise(() => {
      let t = (((document || 0).timeline || 0) || 0);
      if (t && typeof t._play === 'function') {
        return t;
      }
    }, promiseForTamerTimeout);
    const animationObservable = observablePromise(() => {
      let t = (((window || 0).Animation || 0) || 0);
      if (t && typeof t === 'function' && t.length === 2 && typeof t.prototype._updatePromises === 'function') {
        return t;
      }
    }, promiseForTamerTimeout);


    const getScreenInfo = {
      screenWidth: 0,
      screenHeight: 0,
      valueReady: false,
      onResize: () => {
        getScreenInfo.valueReady = false;
      },
      sizeProvided: () => {
        if (getScreenInfo.valueReady) return true;
        getScreenInfo.screenWidth = screen.width;
        getScreenInfo.screenHeight = screen.height;
        if (getScreenInfo.screenWidth * getScreenInfo.screenHeight > 1) {
          getScreenInfo.valueReady = true;
          return true;
        }
        return false;
      }
    };

    window.addEventListener('resize', getScreenInfo.onResize, true);


    // const hookLeftPending = new WeakMap();

    const isNaNx = Number.isNaN;

    const hookLeftPD = {
      get() {
        const p = 'left';
        // const o = hookLeftPending.get(this);
        // if (o && o.key) {
        //   this.setProperty(p, o.value);
        //   o.key = null
        // }
        return this.getPropertyValue(p);
      },
      set(v) {

        const p = 'left';
        const cv = this.getPropertyValue(p);
        const sv = v;

        // const did = Math.floor(Math.random() * 314159265359 + 314159265359).toString(36);

        // console.log(8380,did, cv, sv)
        if (!cv && !sv && sv !== 0) return true;
        if (cv === sv) return true;

        // skip 0~9px => L>=4

        const qsv = `${sv}`.length >= 4 && `${sv}`.endsWith('px') ? +sv.slice(0, -2) : NaN;

        if (!isNaNx(qsv)) {
          const qcv = `${cv}`.length >= 4 && `${cv}`.endsWith('px') ? +cv.slice(0, -2) : NaN;

          if (!isNaNx(qcv) && getScreenInfo.sizeProvided()) {
            const { screenWidth, screenHeight } = getScreenInfo;
            let pWidth = screenWidth + 1024;
            let pHeight = screenHeight + 768;
            // [Intended design] A change smaller than about 1px (depending on the screen width) is skipped to avoid useless style updates.
            // It is compared with the current value, so the small changes cannot be accumulated to a large error.
            const minRatio = 0.003;
            const dw = pWidth * 0.0003; // min dw = 0.3072
            const dh = pHeight * 0.0003; // min dh = 0.2304
            // console.log(8381,did, Math.abs(qcv - qsv) < dw)
            if (Math.abs(qcv - qsv) < dw) return true;
          }

          v = `${qsv > -1e-5 && qsv < 1e-5 ? 0 : qsv.toFixed(4)}px`;
          if (`${v}`.length > `${sv}`.length) v = sv;
          // console.log(8382, did, sv, nv, cv, this)
        }

        // Promise.resolve().then(() => {
        //   const o = hookLeftPending.get(this);
        //   if (o && o.key === did) {
        //     this.setProperty(p, o.value);
        //     o.key = null;
        //   }
        // });
        // hookLeftPending.set(this, {
        //   key: did,
        //   value: nv
        // });

        // if (nv != v) {
        //   console.log(8387, v, nv);
        // }

        this.setProperty(p, v);
        // console.log(8383, did, this.getPropertyValue(p))
        return true;
      },
      enumerable: true,
      configurable: true
    };


    if (HOOK_CSSPD_LEFT) {


      Object.defineProperty(CSSStyleDeclaration.prototype, 'left', hookLeftPD);

    }





    const generalEvtHandler = async (_evKey, _fvKey, _debug) => {

      const evKey = `${_evKey}`;
      const fvKey = `${_fvKey}`;
      const debug = !!_debug;

      const _yt_player = await _yt_player_observable.obtain();


      if (!_yt_player || typeof _yt_player !== 'object') return;


      const getArr = (_yt_player) => {

        let arr = [];

        const keys = Reflect.ownKeys(_yt_player);
        for (const k of keys) {

          const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;

          const p = typeof v === 'function' ? v.prototype : 0;
          if (p
            && typeof p[evKey] === 'function' && objectHasOwn(p, evKey) && p[evKey].length >= 0 && !p[fvKey]

          ) {
            arr = addProtoToArr(_yt_player, k, arr) || arr;

          }

        }

        if (arr.length === 0) {

          console.warn(`Key prop [${evKey}] does not exist.`);
        } else {

          return arr;
        }

      };

      const arr = getArr(_yt_player);


      if (!arr) return;

      debug && console.log(`FIX_${evKey}`, arr);

      const f = function (...args) {
        Promise.resolve().then(() => this[fvKey](...args));
      };


      for (const k of arr) {

        const g = _yt_player;
        const gk = g[k];
        const gkp = gk.prototype;

        debug && console.log(237, k, gkp)

        if (typeof gkp[evKey] == 'function' && !gkp[fvKey]) {
          gkp[fvKey] = gkp[evKey];
          gkp[evKey] = f;
        }
      }




    }

    if (!isChatRoomURL) {

      FIX_onVideoDataChange && generalEvtHandler('onVideoDataChange', 'onVideoDataChange57');
      // FIX_onClick && generalEvtHandler('onClick', 'onClick57');
      FIX_onStateChange && generalEvtHandler('onStateChange', 'onStateChange57');
      FIX_onLoopRangeChange && generalEvtHandler('onLoopRangeChange', 'onLoopRangeChange57');
      if (FIX_VideoEVENTS_v2) {
        const FIX_VideoEVENTS_DEBUG = 0;
        // generalEvtHandler('onVideoProgress', 'onVideoProgress57', FIX_VideoEVENTS_DEBUG); // -- // no onVideoProgress in latest YouTube Coding (2025.06.12)
        // generalEvtHandler('onAutoplayBlocked', 'onAutoplayBlocked57', FIX_VideoEVENTS_DEBUG);
        // generalEvtHandler('onLoadProgress', 'onLoadProgress57', FIX_VideoEVENTS_DEBUG); // << CAUSE ISSUE >>
        generalEvtHandler('onFullscreenChange', 'onFullscreenChange57', FIX_VideoEVENTS_DEBUG); // --
        // generalEvtHandler('onLoadedMetadata', 'onLoadedMetadata57', FIX_VideoEVENTS_DEBUG);
        // generalEvtHandler('onDrmOutputRestricted', 'onDrmOutputRestricted57', FIX_VideoEVENTS_DEBUG);
        // generalEvtHandler('onAirPlayActiveChange', 'onAirPlayActiveChange57', FIX_VideoEVENTS_DEBUG);
        // generalEvtHandler('onAirPlayAvailabilityChange', 'onAirPlayAvailabilityChange57', FIX_VideoEVENTS_DEBUG);
        // generalEvtHandler('onApiChange', 'onApiChange57', FIX_VideoEVENTS_DEBUG);

      }
      // onMutedAutoplayChange
      // onVolumeChange
      // onPlaybackRateChange

      // onAirPlayActiveChange
      // onAirPlayAvailabilityChange
      // onApiChange
      // onAutoplayBlocked
      // onDrmOutputRestricted
      // onFullscreenChange
      // onLoadProgress
      // onLoadedMetadata
      // onVideoDataChange
      // onVideoProgress

    }


    let isAmended_Polymer_RenderStatus = false;

    (FIX_Polymer_dom || FIX_Polymer_AF || FIX_stampDomArray) && (async () => {

      const Polymer = await polymerObservable.obtain();
      if (!Polymer) return;

      if (FIX_Polymer_AF && Polymer && Polymer.RenderStatus && !isAmended_Polymer_RenderStatus) {
        isAmended_Polymer_RenderStatus = true;

        if (typeof Polymer.RenderStatus.beforeNextRender === 'function' && typeof Polymer.RenderStatus.afterNextRender === 'function'
          && objectHasOwn(Polymer.RenderStatus, "beforeNextRender") && objectHasOwn(Polymer.RenderStatus, "afterNextRender")
          && Polymer.RenderStatus.beforeNextRender.length === 3 && Polymer.RenderStatus.afterNextRender.length === 3) {
          console.log('[yt-js-engine-tamer] FIX_Polymer_AF fix applied');
          let arrBefore = null, arrAfter = null;
          const push = Array.prototype.push;
          let arr = null;
          Array.prototype.push = function (...args) {
            arr = this;
            return reflectApply(push, this, args);
          }
          try {
            Polymer.RenderStatus.beforeNextRender({}, function () { }, {});
            if (arr) arrBefore = arr;
            arr = null;
            Polymer.RenderStatus.afterNextRender({}, function () { }, {});
            if (arr) arrAfter = arr;
            arr = null;
          } catch (e) { 
            console.warn(e);
          }
          Array.prototype.push = push;
          Polymer.RenderStatus.arrBefore = arrBefore;
          Polymer.RenderStatus.arrAfter = arrAfter;

          if (arrBefore && arrAfter) {

            Function.prototype.call7900 = Function.prototype.call;
            Function.prototype.apply7900 = Function.prototype.apply;
            Function.prototype.apply7948 = function (obj, args) {
              const f = this;
              let m = kRef(obj);
              if (!m) return;
              if (m.is && !m.nodeName) {
                if (!m.isAttached || !m.hostElement) {
                  return;
                }
              }
              try {
                return !args ? f.call7900(m) : f.apply7900(m, args);
              } catch (e) {
                console.warn(e);
              }
              return null;
            }

            arrBefore.push = arrAfter.push = function (a) {
              if (arguments.length !== 1 || !a || a.length === 0 || !a[0]) return reflectApply(push, this, arguments);
              if (a[0].deref) a[0] = kRef(a[0]);
              const f = a[1]
              const obj = a[0]
              const args = a[2];
              f.apply = f.apply7948;
              if (!obj[wk]) obj[wk] = mWeakRef(obj);
              a[0] = obj[wk]
              // console.log(4992, a)
              return reflectApply(push, this, [a]);
            }

          }


        } else {
          console.error('[yt-js-engine-tamer] FIX_Polymer_AF fix NOT applied');
        }
        // Polymer.RenderStatus.beforeNextRender
      }

      if (FIX_Polymer_dom) {

        const checkPDFuncValue = (pd) => {
          return pd && pd.writable && pd.enumerable && pd.configurable && typeof pd.value == 'function'
        }
        const checkPDFuncValue2 = (pd) => {
          return pd && typeof pd.value == 'function'
        }

        const checkPDFuncGet = (pd) => {
          return pd && typeof pd.get == 'function'
        }

        const domX = Polymer.dom(document.createElement('null'));
        const domXP = (((domX || 0).constructor || 0).prototype || 0);
        const pd1 = Object.getOwnPropertyDescriptor(domXP, 'getOwnerRoot');
        const pd2 = Object.getOwnPropertyDescriptor(Node.prototype, 'parentElement');
        const pd3 = Object.getOwnPropertyDescriptor(domXP, 'querySelector'); // undefined
        const pd4 = Object.getOwnPropertyDescriptor(Element.prototype, 'querySelector');
        const pd4b = Object.getOwnPropertyDescriptor(Document.prototype, 'querySelector');
        const pd5 = Object.getOwnPropertyDescriptor(domXP, 'querySelectorAll'); // undefined
        const pd6 = Object.getOwnPropertyDescriptor(Element.prototype, 'querySelectorAll');
        const pd6b = Object.getOwnPropertyDescriptor(Document.prototype, 'querySelectorAll');


        if ((!pd3 || checkPDFuncValue(pd3)) && checkPDFuncValue2(pd4) && checkPDFuncValue2(pd4b) && !('querySelector15' in domXP)) {

          domXP.querySelector15 = domXP.querySelector;

          const querySelectorFn = function (query) {
            try {
              const p = this.node;

              if (p instanceof Document && p.isConnected === true) {
                return reflectApply(pd4b.value, p, [query]);
              }

            } catch (e) { }
            return this.querySelector15(query);
          }

          Object.defineProperty(domXP, 'querySelector', {
            get() {
              return querySelectorFn;
            },
            set(nv) {
              if (nv === querySelectorFn) return true;
              this.querySelector15 = nv;
              return true;
            },

            enumerable: false,
            configurable: true
          });

          Polymer.__fixedQuerySelector__ = 1;
        }

        if ((!pd5 || checkPDFuncValue(pd5)) && checkPDFuncValue2(pd6) && checkPDFuncValue2(pd6b) && !('querySelectorAll15' in domXP)) {

          domXP.querySelectorAll15 = domXP.querySelectorAll;

          const querySelectorAllFn = function (query) {

            try {

              const p = this.node;

              if (p instanceof Document && p.isConnected === true) {
                return reflectApply(pd6b.value, p, [query]);
              }

            } catch (e) {

            }
            return this.querySelectorAll15(query);
          }

          Object.defineProperty(domXP, 'querySelectorAll', {
            get() {
              return querySelectorAllFn;
            },
            set(nv) {
              if (nv === querySelectorAllFn) return true;
              this.querySelectorAll15 = nv;
              return true;
            },

            enumerable: false,
            configurable: true
          });

          Polymer.__fixedQuerySelectorAll__ = 1;
        }
      }


      if (FIX_stampDomArray) {

        Polymer.Base.__connInit__ = function () {
          setupYtComponent(this);
        }


        /** @type {Function} */
        const connectedCallbackK = function (...args) {
          !this.mh35 && typeof this.__connInit__ === 'function' && this.__connInit__();
          const r = this[qm53](...args);
          !this.mh35 && typeof this.__connInit__ === 'function' && this.__connInit__();
          this.mh35 = 1;
          return r;
        };

        connectedCallbackK.m353 = 1;


        const qt53 = Polymer.Base.connectedCallback;
        Polymer.Base[qm53] = dmf.get(qt53) || qt53;

        Polymer.Base.connectedCallback = connectedCallbackK;


        /** @type {Function} */
        const createdK = function (...args) {
          !this.mh36 && typeof this.__connInit__ === 'function' && this.__connInit__();
          const r = this[qn53](...args);
          !this.mh36 && typeof this.__connInit__ === 'function' && this.__connInit__();
          this.mh36 = 1;
          return r;
        };


        createdK.m353 = 1;
        Polymer.Base[qn53] = Polymer.Base.created;
        Polymer.Base.created = createdK;











      }

    })();


    /*

      e.nativeAppendChild = d.prototype.appendChild,
      d.prototype.appendChild = function(h) {
          return function(l) {
              if (l instanceof DocumentFragment) {
                  var m = Array.from(l.children);
                  l = h.nativeAppendChild.call(this, l);
                  if (this.isConnected) {
                      m = g(m);
                      for (var p = m.next(); !p.done; p = m.next())
                          YD(p.value)
                  }
                  return l
              }
              m = l instanceof Element && l.isConnected;
              p = h.nativeAppendChild.call(this, l);
              m && ZD(l);
              this.isConnected && YD(l);
              return p
          }
      }(e),

    */

    CHANGE_appendChild && !Node.prototype.appendChild73 && Node.prototype.appendChild && (() => {

      const f = Node.prototype.appendChild73 = Node.prototype.appendChild;
      if (f) Node.prototype.appendChild = function (a) {
        if (this instanceof Element) { // exclude DocumentFragment
          try {
            let checkFragmentA = (a instanceof DocumentFragment);
            if (!NO_PRELOAD_GENERATE_204_BYPASS && document.head === this) {
              if (headLinkCollection === null) headLinkCollection = document.head.getElementsByTagName('LINK');
              for (const node of headLinkCollection) {
                if (node.rel === 'preload' && node.as === 'fetch') {
                  node.rel = 'prefetch'; // see https://github.com/GoogleChromeLabs/quicklink
                }
              }
            } else if (checkFragmentA && this.nodeName.startsWith('YT-')) { // yt-animated-rolling-number, yt-attributed-string
              checkFragmentA = false;
            }
            if (checkFragmentA && a.firstElementChild === null) {
              // no element in fragmentA
              let doNormal = false;
              for (let child = a.firstChild; child instanceof Node; child = child.nextSibling) {
                if (child.nodeType === 3) { doNormal = true; break; }
              }
              if (!doNormal) return a;
            }
          } catch (e) {
            console.log(e);
          }
        }
        return reflectApply(f, this, arguments);
      }

    })();

    if (FIX_Shady) {

      observablePromise(() => {
        const { ShadyDOM, ShadyCSS } = window;
        if (ShadyDOM) {
          ShadyDOM.handlesDynamicScoping = false; // 9 of 10
          ShadyDOM.noPatch = true; // 1 of 10
          ShadyDOM.patchOnDemand = false; // 1 of 10
          ShadyDOM.preferPerformance = true; // 1 of 10
          ShadyDOM.querySelectorImplementation = undefined; // 1 of 10
        }
        if (ShadyCSS) {
          ShadyCSS.nativeCss = true; // 1 of 10
          ShadyCSS.nativeShadow = true; // 6 of 10
          ShadyCSS.cssBuild = undefined; // 1 of 10
          ShadyCSS.disableRuntime = true; // 1 of 10
        }
        if (ShadyDOM && ShadyCSS) return 1;
      }, promiseForTamerTimeout).obtain(); // clear until 1 is return

    }

    if (FIX_schedulerInstanceInstance & 2) {

      const resolveRenderingList = [];
      resolveRenderingList.push = resolveRenderingList.push;
      resolveRenderingList.slice = resolveRenderingList.slice;
      let postMessage;

      const portFn = () => {
        if (resolveRenderingList.length === 1) {
          const fn = resolveRenderingList[0];
          resolveRenderingList.length = 0;
          fn();
        } else if (resolveRenderingList.length > 0) {
          const fns = resolveRenderingList.slice(0);
          resolveRenderingList.length = 0;
          try {
            for (const fn of fns) {
              fn();
            }
          } catch (e) {
            console.error(e);
            throw e;
          }
        }
      };

      if (typeof MessageChannel !== "undefined") {
        let { port1, port2 } = new MessageChannel();
        port1.onmessage = portFn;
        postMessage = port2.postMessage.bind(port2);
        port1 = port2 = null;
      } else {
        postMessage = portFn;
      }

      ;(async () => {

        const schedulerInstanceInstance_ = await schedulerInstanceObservable.obtain();

        if (!schedulerInstanceInstance_) return;

        // patch the prototype so that the hook is still effective after yt.scheduler.instance.dispose()
        const instProto = Reflect.getPrototypeOf(schedulerInstanceInstance_);
        const target = instProto && objectHasOwn(instProto, 'start') && !objectHasOwn(schedulerInstanceInstance_, 'start') ? instProto : schedulerInstanceInstance_;
        const start = target.start;

        if (target.start993 || target.stop || target.cancel || target.terminate || target.interupt) {
          // hooked already, or another scheduler class (e.g. /embed/ has its own scheduler with `stop`)
          console.debug('[yt-js-engine-tamer] scheduler.start fix is not for this page');
        } else if (typeof start !== 'function' || start.length !== 0) {
          reportYtEngine(`scheduler.start is not hooked; signature = ${typeof start === 'function' ? fnIntegrity(start) : typeof start}`, start);
        } else {
          // just warning. The hook does not depend on the exact coding
          if (!fnIntegrity(start, '0.100.65')) reportYtEngine(`scheduler.start; signature = ${fnIntegrity(start)}; expected = 0.100.65`, start);

          /*

            // 0.100.65 @ 2026.12.30

            f.start = function() {
              this.H = !1;
              if (this.h === 0)
                  switch (this.B = O(this),
                  this.B) {
                  case 1:
                      var a = this.T;
                      this.h = this.N ? window.requestIdleCallback(a, {
                          timeout: 3E3
                      }) : window.setTimeout(a, ja);
                      break;
                  case 2:
                      this.h = window.setTimeout(this.W, this.X);
                      break;
                  case 3:
                      this.h = window.requestAnimationFrame(this.U);
                      break;
                  case 4:
                      this.h = window.setTimeout(this.R, 0);
                      break;
                  case 5:
                      this.h = window.setTimeout(this.V, F)
                  }
            }

            The property names are different in every build, and there are other number properties with similar values
            (e.g. timeout this.X, priority threshold this.o). Do NOT guess the schedule type or the timer id from property access.

            - schedule type: known by which window function is called. YouTube's own type (this.B) is never changed,
              because YouTube uses it to cancel the timer and to decide whether to reschedule.
            - timer id: the property which was empty and then has exactly the value returned by that window function.

          */

          const cm = document.createComment('0');
          const cmObs = new MutationObserver(() => {
            postMessage(true);
          });
          cmObs.observe(cm, { characterData: true });

          let idleDelay = -1;
          // see `web_emulated_idle_callback_delay` in scheduler.js
          const getIdleDelay = () => {
            if (idleDelay < 0) {
              const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
              const delay = (config.EXPERIMENT_FLAGS || 0).web_emulated_idle_callback_delay;
              idleDelay = delay === undefined ? 300 : (+delay || 0);
            }
            return idleDelay;
          };

          const TIMER_TOKEN = -0.8125; // never be a real timer id
          const TYPE_TIMEOUT = 1;
          const TYPE_RAF = 2;
          const TYPE_IDLE = 3;

          let timerIdKey = '';
          let capturing = false;
          let capturedType = 0;
          let capturedFn = null;
          let capturedArg = undefined;
          let nativeId = undefined;
          let setTimeout0, requestAnimationFrame0, requestIdleCallback0;

          const callNative = (type, fn, arg) => reflectApply(type === TYPE_TIMEOUT ? setTimeout0 : type === TYPE_RAF ? requestAnimationFrame0 : requestIdleCallback0, window, [fn, arg]);

          const capture = (type, fn, arg) => {
            if (!timerIdKey || capturedType !== 0) return (nativeId = callNative(type, fn, arg)); // learning, or more than one call
            capturedType = type;
            capturedFn = fn;
            capturedArg = arg;
            return TIMER_TOKEN;
          };
          const setTimeoutFake = function (fn, arg) { return capture(TYPE_TIMEOUT, fn, arg); };
          const requestAnimationFrameFake = function (fn) { return capture(TYPE_RAF, fn, undefined); };
          const requestIdleCallbackFake = function (fn, arg) { return capture(TYPE_IDLE, fn, arg); };

          const findKeys = (inst, value) => Object.keys(inst).filter(key => inst[key] === value);

          const unhook = (reason) => {
            target.start = start;
            reportYtEngine(`scheduler.start is unhooked; ${reason}; signature = ${fnIntegrity(start)}`, start);
          };

          let mzt = 0;

          /**
           * The callback will be invoked only if its timer is not cancelled or replaced by YouTube.
           * @returns {any} timer id. It must be accepted by YouTube's cancellation (window.clearTimeout, window.cancelIdleCallback, etc)
           */
          const schedule = (inst, type, fn, arg) => {
            if (type === TYPE_RAF) return baseRAF(fn);
            const isTimeout = type === TYPE_TIMEOUT;
            const delay = isTimeout ? (+arg || 0) : 0;
            if (isTimeout && delay > 0 && delay !== getIdleDelay()) return callNative(type, fn, arg); // setTimeout(fn, delay)

            let id;
            const run = () => {
              const fn_ = fn, inst_ = inst;
              fn = inst = null;
              if (fn_ !== null && inst_[timerIdKey] === id) fn_();
            };
            if (isTimeout && delay <= 0) {
              // setTimeout(fn, 0)
              mzt = (mzt & 1073741823) + 1;
              id = -mzt; // clearTimeout(id) does nothing
              (FIX_schedulerInstanceInstance & 4) ? nextBrowserTick_(run) : Promise.resolve().then(run);
            } else {
              // requestIdleCallback or its emulation: run it soon, with the native timer as fallback
              cm.data = (cm.data & 7) + 1;
              resolveRenderingList.push(run);
              id = isTimeout ? callNative(type, run, 300.0078125) : requestIdleCallback(run, { timeout: 300.0078125 });
            }
            return id;
          };

          target.start993 = start;
          target.start = function () {
            if (capturing) return;
            if (timerIdKey && this[timerIdKey]) return reflectApply(start, this, []); // already scheduled. YouTube will not schedule again

            setTimeout0 = window.setTimeout;
            requestAnimationFrame0 = window.requestAnimationFrame;
            requestIdleCallback0 = window.requestIdleCallback;
            nativeId = undefined;
            const before = timerIdKey ? null : { ...this };
            capturing = true;
            try {
              window.setTimeout = setTimeoutFake;
              window.requestAnimationFrame = requestAnimationFrameFake;
              if (requestIdleCallback0) window.requestIdleCallback = requestIdleCallbackFake;
              reflectApply(start, this, []);
            } finally {
              window.setTimeout = setTimeout0;
              window.requestAnimationFrame = requestAnimationFrame0;
              if (requestIdleCallback0) window.requestIdleCallback = requestIdleCallback0;
              capturing = false;
            }

            if (!timerIdKey) {
              if (nativeId === undefined) return; // nothing to schedule
              // scheduled natively. If other properties happen to have the same value, find it next time
              const keys = findKeys(this, nativeId).filter(key => !before[key]); // the timer id was 0
              if (keys.length === 1) {
                timerIdKey = keys[0];
                console.log('[yt-js-engine-tamer] scheduler.start fix applied');
              } else if (keys.length === 0) {
                unhook('timer id is not found');
              }
              return;
            }

            const type = capturedType, fn = capturedFn, arg = capturedArg;
            if (type === 0) return; // nothing to schedule
            capturedType = 0;
            capturedFn = capturedArg = null;

            if (this[timerIdKey] === TIMER_TOKEN) {
              this[timerIdKey] = schedule(this, type, fn, arg);
            } else {
              const id = callNative(type, fn, arg);
              for (const key of findKeys(this, TIMER_TOKEN)) this[key] = id;
              unhook('timer id is moved');
            }
          };

          target.start.toString = start.toString.bind(start);

        }
      })();

    }


    FIX_yt_player && !isChatRoomURL && (async () => {

      const fOption = 1 | 0 | 4 | 8; // See PR#105

      const _yt_player = await _yt_player_observable.obtain();

      if (!_yt_player || typeof _yt_player !== 'object') return;

      const g = _yt_player;
      let k;

      if (fOption & 1) {

        // rAf scheduling

        const keyZqOu = getZqOu(_yt_player);
        if (!keyZqOu) {
          console.warn('[yt-js-engine-tamer] FIX_yt_player::keyZqOu error');
          return;
        }
        k = keyZqOu

        const gk = g[k];
        if (typeof gk !== 'function') {
          console.warn('[yt-js-engine-tamer] FIX_yt_player::g[keyZqOu] error');
          return;
        }
        const gkp = gk.prototype;

        if (typeof gkp.start !== 'function' || gkp.start.length !== 0) {
          console.warn('[yt-js-engine-tamer] FIX_yt_player::g[keyZqOu] .start arguments length mismatch');
          return;
        }

        if (typeof gkp.stop !== 'function' || gkp.stop.length !== 0) {
          console.warn('[yt-js-engine-tamer] FIX_yt_player::g[keyZqOu] .stop arguments length mismatch');
          return;
        }

        const dummyObject = new gk;
        const nilFunc = () => { };

        const nilObj = {};

        // console.log(1111111111)

        let keyBoolD = '';
        let keyWindow = '';
        let keyFuncC = '';
        let keyCidj = '';

        for (const t of Reflect.ownKeys(dummyObject)) {
          const y = (Object.getOwnPropertyDescriptor(dummyObject, t) || 0).value;
          if (y instanceof Window) {
            keyWindow = t;
          }
        }

        const vt = `${dummyObject.start}`;

        const dummyObjectProxyHandler = {
          get(target, prop) {
            let v = target[prop]
            if (v instanceof Window && !keyWindow) {
              keyWindow = prop;
            }
            let y = typeof v === 'function' ? nilFunc : typeof v === 'object' ? nilObj : v;
            if (prop === keyWindow) {
              if (vt.includes(`this.${prop}`)) {
                y = {
                  requestAnimationFrame(f) {
                    return 3;
                  },
                  cancelAnimationFrame() {

                  }
                }
              } else {
                console.error("yt code invalid - 0xE345")
              }
          }
            if (!keyFuncC && typeof v === 'function' && !(prop in target.constructor.prototype)) {
              if (vt.includes(`this.${prop}`)) {
                keyFuncC = prop;
              } else {
                console.error("yt code invalid - 0xE346")
              }
            }
            // console.log('[get]', prop, typeof target[prop])


            return y;
          },
          set(target, prop, value) {

            if (typeof value === 'boolean' && !keyBoolD) {
              if (vt.includes(`this.${prop}`)) {
                keyBoolD = prop;
              } else {
                console.error("yt code invalid - 0xE347")
              }
            }
            if (typeof value === 'number' && !keyCidj && value >= 2) {
              if (vt.includes(`this.${prop}`)) {
                keyCidj = prop;
              } else {
                console.error("yt code invalid - 0xE348")
              }
            }

            // console.log('[set]', prop, value)
            target[prop] = value;

            return true;
          }
        };

        reflectApply(dummyObject.start, new Proxy(dummyObject, dummyObjectProxyHandler), []);

        // console.log('gkp.start',gkp.start);
        // console.log('gkp.stop',gkp.stop);
        if (!keyFuncC || !keyBoolD || !keyCidj) {
          reportYtEngine(`player rAF g.${k} is not hooked; ${JSON.stringify({ keyFuncC, keyBoolD, keyCidj, keyWindow })}`, gk, gkp.start, gkp.stop);
          return;
        }

        gkp._activation = false;

        gkp.start = function () {
          // p59 || console.log(12100)
          if (!this._activation) {
            this._activation = true;
            foregroundPromiseFn().then(() => {
              this._activation = false;
              if (this[keyCidj]) {
                Promise.resolve().then(this[keyFuncC]);
              }
            });
          }
          this[keyCidj] = 1;
          this[keyBoolD] = true;
        };

        gkp.stop = function () {
          this[keyCidj] = null;
        };


        /*
          g[k].start = function() {
              this.stop();
              this.D = true;
              var a = requestAnimationFrame
                , b = cancelAnimationFrame;
              this.j =  a.call(this.B, this.C)
          }
          ;
          g[k].stop = function() {
              if (this.isActive()) {
                  var a = requestAnimationFrame
                    , b = cancelAnimationFrame;
                  b.call(this.B, this.j)
              }
              this.j = null
          }
        */
      }

      if (fOption & 4) {
        const keyuG = PERF_471489_ ? getuG(_yt_player) : null;

        if (keyuG) {

          k = keyuG;

          const gk = g[k];
          const gkp = gk.prototype;


          /** @type { Map<string, WeakMap<any, any>> } */
          const ntLogs = new Map();

          if (typeof gkp.updateValue === 'function' && gkp.updateValue.length === 2 && !gkp.updateValue31) {

            gkp.updateValue31 = gkp.updateValue;
            gkp.updateValue = function (a, b) {
              if (typeof a !== 'string') return this.updateValue31(a, b);

              const element = this.element;
              if (!(element instanceof HTMLElement_)) return this.updateValue31(a, b);

              let ntLog = ntLogs.get(a);
              if (!ntLog) ntLogs.set(a, (ntLog = new WeakMap()));

              let cache = ntLog.get(element);
              if (cache && cache.value === b) {
                return;
              }
              if (!cache) {
                this.__oldValueByUpdateValue__ = null;
                ntLog.set(element, cache = { value: b });
              } else {
                this.__oldValueByUpdateValue__ = cache.value;
                cache.value = b;
              }

              return this.updateValue31(a, b);
            }

            /*
              g.k.update = function(a) {
                  for (var b = g.u(Object.keys(a)), c = b.next(); !c.done; c = b.next())
                      c = c.value,
                      this.updateValue(c, a[c])
              }
              ;
              g.k.updateValue = function(a, b) {
                  (a = this.Td["{{" + a + "}}"]) && wG(this, a[0], a[1], b)
              }
            */

          }


        }
      }

      if (fOption & 8) {

        // patch CSS assignment

        /*

          g.JL = function(y, X, l) {
              if (typeof X === "string")
                  si(y, l, X);
              else
                  for (const a in X)
                      si(y, X[a], a)
          }
          ;
        */

        let arr = [];

        const wElm = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

        ;
        for (const k of Reflect.ownKeys(_yt_player)) {
          const v = Object.getOwnPropertyDescriptor(_yt_player, k).value;

          if (
            typeof v === 'function' && v.length === 3 && k.length <= 3
          ) {
            const vt = `${v}`;
            if (vt.length < 94 && vt.length > 74 && vt.includes("string") && vt.includes("typeof ") && vt.includes(" in ")) {

              let s = `s_${Math.random()}`;
              let key01 = `${s}_key01`;
              let v01 = `${s}_v01`;
              let key02 = `${s}_key02`;
              let v02 = `${s}_v02`;
              let key03 = `${s}_key03`;
              let v03 = `${s}_v03`;
              try {
                v(wElm, key01, v01);
                v(wElm, { [key02]: v02, [key03]: v03 }, { valueOf() { throw new Error("INVALID") } });
              } catch (e) { }

              if (wElm.style[key01] === v01 && wElm.style[key02] === v02 && wElm.style[key03] === v03) {
                arr.push(k);
              }

            }
          }

        }


        // https://www.youtube.com/s/player/8456c9de/player_es6.vflset/ja_JP/base.js
        console.log(`[yt-js-engine-tamer] (KeXt.004) [JL]`, arr);
        if (arr.length !== 1) {
          console.warn("[yt-js-engine-tamer]", "Code Difference in g.JL");
        } else {
          let digit = 4;

          const sw = screen.width;
          const sh = screen.height;
          const sz = Math.hypot(sw, sh); // diagonal distance
          const kz = sz * 1.05 + 100; // calc tol

          if (kz * 0.0001 < 0.45) {
            // digit = 4;
          } else if (kz * 0.00001 < 0.45) {
            digit = 5;
          } else if (kz * 0.000001 < 0.45) {
            digit = 6;
          } else if (kz * 0.0000001 < 0.45) {
            digit = 7;
            console.warn("g.JL optimzation might not work for screen > 1km long");
          }

          const isEqualTransform = (v, u) => {
            v = v.toLowerCase();
            u = u.toLowerCase();
            if (u.includes("e-0")) {
              const m = (/\d[.\d]*e-\d+/.exec(u) || 0)[0];
              const d = +m;
              if (d > 0) {
                u = u.replace(m, d);
              }
            }
            if (v.endsWith("(nanpx)")) v = "";
            return v === u;
          }

          const u = (a, b, r, coarse) => {
            let c = r[1];
            if (b === "transform" && typeof c === "string" && typeof a === "object" && a.nodeType === 1) {
              if (c.length > 16 && c.includes(".")) {
                r[1] = c = c.replace(/\d*\.\d{8,}/g, (a) => {
                  let p = +a;
                  if (p > 0) {
                    const h = `${p.toFixed(digit)}`;
                    const k = `${p.toPrecision(digit)}`;
                    let w = h.length > k.length ? +h : +k;
                    if (coarse === 1) w = +w.toFixed(1);
                    else if (coarse === 2) w = +w.toPrecision(3);
                    return `${w}`;
                  }
                  return a;
                });
              }
              if (r[0] === 0 && isEqualTransform(c, (a.style || 0).transform || "")) {
                r[0] = 1;
              }
            }
          };

          const subTransform = async (m, x, a, b, c) => {
            const t = a.__transformCount801__ = (a.__transformCount801__ & 1073741823) + 1;
            await new Promise(resolve => nextBrowserTick_(resolve));
            if (t !== a.__transformCount801__) return;
            m[x](a, b, c);
          }

          const k1 = arr[0];
          const k2 = `__${k1}__e03__`;

          _yt_player[k2] = _yt_player[k1];
          _yt_player[k1] = function (a, b, c) {
            let q = c;
            const r = [0, c];
            if (b === "transform") {
              let coarse = 0;
              if (PREF_COARSE_CSS_TRANSFORM && q.length > 18 && a.nodeName === "DIV") {
                if (q.length > 22 && q.includes("translate")) {
                  if (a._transformTarget801__ === undefined) {
                    a._transformTarget801__ = a.classList.contains("ytp-scrubber-container") ? 1 : 0;
                  }
                  coarse = a._transformTarget801__;
                } else if (q.length > 18 && q.includes("scale")) {
                  if (a._transformTarget801__ === undefined) {
                    a._transformTarget801__ = (a.classList.contains("ytp-play-progress") || a.classList.contains("ytp-load-progress")) ? 2 : 0;
                  }
                  coarse = a._transformTarget801__;
                }
              }
              u(a, b, r, coarse);
              // if (r[0] !== 1) {
              //   console.log("DEBUG_PREF_COARSE_TRANSFORM", b, r, coarse);
              // }
              c = r[1];
            } else if (typeof b === "object") {
              for (const t in b) {
                if (t === "transform") {
                  r[1] = b[t];
                  u(a, t, r, 0);
                  b[t] = r[1];
                } else {
                  r[0] = 2;
                }
              }
            }
            if (r[0] === 1) return;
            if (PREF_COLLECT_CSS_TRANSFORMS && b === "transform") {
              // for onProgress
              // collect all inline CSS changes into one marco event tick
              let bool = false;
              if (q.length > 18 && a.nodeName === "DIV") {
                if (q.length > 22 && q.includes("translate")) {
                  if (a._transformTarget801__ === undefined) {
                    a._transformTarget801__ = a.classList.contains("ytp-scrubber-container") ? 1 : 0;
                  }
                  bool = a._transformTarget801__ > 0;
                } else if (q.length > 18 && q.includes("scale")) {
                  if (a._transformTarget801__ === undefined) {
                    a._transformTarget801__ = (a.classList.contains("ytp-play-progress") || a.classList.contains("ytp-load-progress")) ? 2 : 0;
                  }
                  bool = a._transformTarget801__ > 0;
                }
              }
              if (bool) {
                subTransform(this, k2, a, b, c);
                return;
              }
            }
            return this[k2](a, b, c);
          };          

        }

      }

    })();

    (FIX_PLAYER_ANNOTATION_LEAKAGE || FIX_PLAYER_WATERMARK_MISSING) && !isChatRoomURL && (async () => {
      // YouTube: each annotation calls K.addEventListener("crn_annotations_module", ...) and K.addEventListener("crx_annotations_module", ...) in constructor
      // The cards call K.addEventListener("videodatachange", this.xx.bind(this)) as well.
      // annotations_module.unload() destroys all annotations. But the listeners are not removed.

      const _yt_player = await _yt_player_observable.obtain();
      if (!_yt_player || typeof _yt_player !== 'object') return;

      let moduleProto = null; // class { load() { this.loaded = true } unload() { this.loaded = false } create() getOptions() }
      for (const k of Reflect.ownKeys(_yt_player)) {
        const v = (Object.getOwnPropertyDescriptor(_yt_player, k) || 0).value;
        const p = typeof v === 'function' ? v.prototype : null;
        if (p && ['load', 'unload', 'create', 'getOptions'].every(e => typeof (Object.getOwnPropertyDescriptor(p, e) || 0).value === 'function')) {
          moduleProto = p;
          break;
        }
      }
      if (!moduleProto) {
        console.warn('[yt-js-engine-tamer] FIX_PLAYER_ANNOTATION_LEAKAGE & FIX_PLAYER_WATERMARK_MISSING: player module class is not found');
        return;
      }

      const listenersOfPlayer = new WeakMap();
      const checkedProtos = new WeakMap(); // proto -> is annotations_module

      const recordListeners = (player) => {
        const records = [];
        const addEventListener = player.addEventListener;
        player.addEventListener = function (type, fn) {
          if (type === 'crn_annotations_module' || type === 'crx_annotations_module') {
            records.push([type, fn]);
          } else if (type === 'videodatachange' && typeof fn === 'function' && fn.name.startsWith('bound ')) {
            records.push([type, fn]);
          }
          return reflectApply(addEventListener, this, arguments);
        };
        listenersOfPlayer.set(player, records);
      };

      const fixUnload = (proto) => {
        const unload = proto.unload;
        proto.unload = function () {
          const player = this.player;
          let cards = null;
          for (const v of Object.values(this)) {
            if (v && typeof v === 'object' && v.cards instanceof Array && v.element && v.context) cards = v;
          }
          const r = reflectApply(unload, this, arguments);
          const records = listenersOfPlayer.get(player);
          if (records) {
            for (const [type, fn] of records.splice(0)) {
              // other "videodatachange" listeners are not related to the cards
              if (type === 'videodatachange' && !(cards && objectHasOwn(Object.getPrototypeOf(cards), fn.name.substring(6)))) continue;
              player.removeEventListener(type, fn);
            }
          }
          return r;
        };
      };

      // YouTube: annotations_module can be created by the cards only, before `annotations` of the video is received.
      // load() is not called again when `annotations` is received.
      const watchAnnotations = (module) => {
        const player = module.player;
        if (typeof player.getPlayerResponse !== 'function') return;
        const videoId = (player.getVideoData() || 0).videoId;
        if (!videoId || (player.getPlayerResponse() || 0).annotations) return;
        const onVideoDataChange = () => {
          const isCurrent = module.loaded && (player.getVideoData() || 0).videoId === videoId;
          if (isCurrent && !(player.getPlayerResponse() || 0).annotations) return;
          player.removeEventListener('videodatachange', onVideoDataChange);
          if (isCurrent) {
            module.unload();
            module.load();
          }
        };
        player.addEventListener('videodatachange', onVideoDataChange);
      };

      const load = moduleProto.load;
      moduleProto.load = function () {
        const proto = Object.getPrototypeOf(this);
        if (!checkedProtos.has(proto)) {
          const isAnnotation = objectHasOwn(proto, 'unload') && `${proto.unload}`.includes('"annotations_module"');
          checkedProtos.set(proto, isAnnotation);
          if (isAnnotation && FIX_PLAYER_ANNOTATION_LEAKAGE) fixUnload(proto);
        }
        if (checkedProtos.get(proto)) {
          if (FIX_PLAYER_ANNOTATION_LEAKAGE && !listenersOfPlayer.has(this.player)) recordListeners(this.player);
          if (FIX_PLAYER_WATERMARK_MISSING) watchAnnotations(this);
        }
        return reflectApply(load, this, arguments);
      };
    })();

    FIX_yt_player && !isChatRoomURL && (async () => {
      // timer scheduling

      const _yt_player = await _yt_player_observable.obtain();

      if (!_yt_player || typeof _yt_player !== 'object') return;

      let keyZqQu = getZqQu(_yt_player);

      if (!keyZqQu) return;

      const g = _yt_player
      let k = keyZqQu

      const gk = g[k];
      if (typeof gk !== 'function') return;
      const gkp = gk.prototype;

      /*

        // e03ac44d @ 2026.12.30 - the executor is no longer a method

        g.Zu = function(a, b, c) {
            g.io.call(this);
            this.B = a;
            this.jl = b || 0;
            this.C = c;
            this.D = () => bra(this)
        }
        bra = function(a) {
            a.A = 0;
            a.B && a.B.call(a.C)
        }

      */

      // Find the properties by their values in a dummy timer. Property names are different in every build.
      const extractKeysZqQu = () => {
        const fn = () => { };
        const obj = {};
        const ms = 86400000.5;
        const keys = { keyeC: '', keyC: '', keyhj: '', keyST: '', keyj: '', keyB: '', keyxa: '' };
        const dummy = new gk(fn, ms, obj);
        for (const k of Object.keys(dummy)) {
          const v = dummy[k];
          if (v === fn) keys.keyj = k;
          else if (v === obj) keys.keyB = k;
          else if (v === ms) keys.keyhj = k;
          else if (typeof v === 'function') keys.keyC = keys.keyC ? '?' : k;
        }
        const before = { ...dummy };
        dummy.start();
        const active = dummy.isActive();
        for (const k of Object.keys(dummy)) {
          if (typeof dummy[k] === 'number' && dummy[k] !== before[k]) keys.keyeC = keys.keyeC ? '?' : k;
        }
        dummy.stop();
        if (active !== true || dummy.isActive() !== false || dummy[keys.keyeC] !== 0) keys.keyeC = '';

        for (const k of Object.getOwnPropertyNames(gkp)) {
          if (k === 'stop' || k === 'start' || k === 'isActive' || k === 'constructor' || typeof gkp[k] !== 'function') continue;
          const vt = `${gkp[k]}`;
          if (vt.includes(`this.${keys.keyj}.call(this.${keys.keyB})`)) keys.keyST = k;
          else if (vt.includes(`delete this.${keys.keyj}`)) keys.keyxa = k;
        }
        return keys;
      };

      let keys = null;
      try {
        keys = extractKeysZqQu();
      } catch (e) {
        console.warn(e);
      }

      // [timerId, binded executorFn, 1000ms, executorFn, dataJ, objectB, disposeFn]
      const { keyeC, keyC, keyhj, keyST, keyj, keyB, keyxa } = keys || {};

      // keyST and keyxa are optional
      if (!keyeC || !keyC || !keyhj || !keyj || !keyB || keyeC === '?' || keyC === '?') {
        reportYtEngine(`0xDA30: player timer g.${k} is not hooked; ${JSON.stringify(keys)}`, gk, gkp.start, gkp.stop);
        return;
      }

      let disposeKeys = null;

      const dispose = keyxa ? gkp[keyxa] : null;
      if (dispose) gkp[keyxa] = function () {
        // dispose
        if (!disposeKeys) {
          disposeKeys = Object.getOwnPropertyNames(this).filter(key => {
            if (key != keyeC && key != keyC && key != keyhj && key != keyST && key != keyj && key != keyB && key != keyxa) {
              const t = typeof this[key];
              return t === 'undefined' || t === 'object'
            }
            return false;
          });
        }
        for (const key of disposeKeys) {
          const v = this[key];
          if ((v || 0).length >= 1) return reflectApply(dispose, this, []); // dispose callbacks: function (){if(this.fn)for(;this.fn.length;)this.fn.shift()()}
        }
        if (this[keyeC]) this.stop();
        this[keyj] = null;
        this[keyB] = null;
      };

      gkp.start = function (a) {
        if (this[keyeC]) this.stop();
        const delay = void 0 !== a ? a : this[keyhj];
        this[keyeC] = delay > 2147483647 ? -1 : window.setTimeout(this[keyC], delay || 0); // -1: never fire (same as YouTube)
      };
      gkp.stop = function () {
        if (this[keyeC]) {
          window.clearTimeout(this[keyeC]);
          this[keyeC] = 0;
        }
      };

      gkp.isActive = function () {
        return !!this[keyeC];
      };

      if (keyST) gkp[keyST] = function () {
        this.stop(); // this[keyeC] = 0;
        const fn = this[keyj];
        const obj = this[keyB];
        let skip = false;
        if (!fn) skip = true;
        else if (IGNORE_bufferhealth_CHECK && obj) {
          let m;
          if ((m = obj[keyC]) instanceof Map || (m = obj[keyj]) instanceof Map) {
            if (m.has("bufferhealth")) skip = true;
          }
        }
        if (!skip) {
          reflectApply(fn, obj, []);
        }
      };



      /*

      g.k.eC = 0;
      g.k.xa = function() {
          g.Qu.Vf.xa.call(this);
          this.stop();
          delete this.j;
          delete this.B
      }
      ;
      g.k.start = function(a) {
          this.stop();
          this.eC = g.gg(this.C, void 0 !== a ? a : this.hj)
      }
      ;
      g.k.stop = function() {
          this.isActive() && g.Sa.clearTimeout(this.eC);
          this.eC = 0
      }
      ;
      g.k.isActive = function() {
          return 0 != this.eC
      }
      ;
      g.k.ST = function() {
          this.eC = 0;
          this.j && this.j.call(this.B)
      }
      ;
      */




    })();

    /** 
     * 
     * AdGuard Adblocker Function Call/Apply Issue
     * 
     * 
     * 
     * 
(()=>{
        try {
            const e = "done";
            if (Window.prototype.toString.af468cefec0552b8b5bf95042e3b10c0 === e) return;
            (()=>{
                const e = Function.prototype.call;
                let t = !1, o = !1, n1 = !1;
                const c = {
                    apply: (c, r, a)=>{
                        const i1 = a[0];
                        if ((i1 === null || i1 === void 0 ? void 0 : i1.requestNumber) && (i1 === null || i1 === void 0 ? void 0 : i1.snapshot)) try {
                            o = ((e, t = 5)=>{
                                if ("object" != typeof e || null === e) return !1;
                                const o = new Array(1e3);
                                let c = 0;
                                const r = new WeakSet;
                                for(o[c++] = {
                                    obj: e,
                                    depth: 0
                                }; c > 0 && !n1;){
                                    const { obj: a, depth: i1 } = o[--c];
                                    if (i1 > t || "object" != typeof a || null === a || r.has(a)) continue;
                                    let l;
                                    r.add(a);
                                    try {
                                        l = Object.hasOwn(a, "backoffTimeMs");
                                    } catch (e) {}
                                    if (l) return void 0 !== a.backoffTimeMs || (n1 = !0, !1);
                                    for(const t in a)if (Object.hasOwn(a, t)) {
                                        let n1;
                                        try {
                                            n1 = a[t];
                                        } catch (e) {}
                                        null !== n1 && "object" == typeof n1 && !r.has(n1) && c < o.length && (o[c++] = {
                                            obj: n1,
                                            depth: i1 + 1
                                        });
                                    }
                                }
                                return !1;
                            })(i1), t = !0, (o || n1) && (Function.prototype.call = e);
                        } catch (e) {}
                        return reflectApply(c, r, a);
                    }
                };
                window.Function.prototype.call = new Proxy(window.Function.prototype.call, c);
                window.addEventListener("DOMContentLoaded", async ()=>{
                    if (Function.prototype.call = e, !o && t) return;
                    const n1 = window.location.search, c = new URLSearchParams(n1).get("v");
                    if (!c) return;
                    const r = await (a = "#movie_player", new Promise((e)=>{
                        0;
                        const t = Date.now() + 1e4, o = ()=>{
                            const n1 = document.querySelector(a);
                            n1 ? e(n1) : Date.now() > t ? e(null) : setTimeout(o, 200);
                        };
                        o();
                    }));
                    var a;
                    if (!r) return;
                    var _get;
                    const i1 = (_get = new URLSearchParams(n1).get("t")) !== null && _get !== void 0 ? _get : "0", l = parseInt(i1, 10);
                    if ("function" == typeof r.loadVideoById) try {
                        r.loadVideoById(c, l);
                    } catch (e) {}
                });
            })();
            Object.defineProperty(Window.prototype.toString, "af468cefec0552b8b5bf95042e3b10c0", {
                value: e,
                enumerable: !1,
                writable: !1,
                configurable: !1
            });
        } catch (e) {
            console.error('Error executing AG js rule with uniqueId "af468cefec0552b8b5bf95042e3b10c0" due to: ' + e);
        }
    })()

     * 
     */

    FIX_Animation_n_timeline && (async () => {

      const [timeline, Animation] = await Promise.all([timelineObservable.obtain(), animationObservable.obtain()]);

      if (!timeline || !Animation) return;

      const animationsFix = (timeline) => {
        const animations = (timeline || 0)._animations || 0;
        const c = animations[0];
        if (c) {
          if (c && !c.id && c._isGroup === false && c._holdTime === 0 && c._paused === false && !c._callback && Number.isNaN(c._sequenceNumber) && c.effect.target instanceof HTMLCanvasElement) {
            animations.shift(); // keep animating but no looping
            // c.effect.remove();
          }
        }
      }

      const aniProto = Animation.prototype;
      // aniProto.sequenceNumber = 0; // native YouTube engine bug - sequenceNumber is not set

      const getXroto = (x) => {
        try {
          return x.__proto__;
        } catch (e) { }
        return null;
      }
      const timProto = getXroto(timeline);
      if (!timProto) return;
      if (
        (
          typeof timProto.getAnimations === 'function' && typeof timProto.play === 'function' &&
          typeof timProto._discardAnimations === 'function' && typeof timProto._play === 'function' &&
          typeof timProto._updateAnimationsPromises === 'function' && !timProto.nofCQ &&
          typeof aniProto._updatePromises === 'function' && !aniProto.nofYH
        )

      ) {

        timProto.nofCQ = 1;
        aniProto.nofYH = 1;

        const originalAnimationsWithPromises = ((_updateAnimationsPromises) => {


          /*
            v.animationsWithPromises = v.animationsWithPromises.filter(function (c) {
              return c._updatePromises();
            });
          */

          const p = Array.prototype.filter;

          let res = null;
          Array.prototype.filter = function () {

            res = this;
            return this;

          };
          try {
            reflectApply(_updateAnimationsPromises, {}, []);
          } catch (e) {
            console.warn(e);
          }

          Array.prototype.filter = p;

          if (res && typeof res.length === 'number') {
            /** @type {any[]} */
            const _res = res;
            return _res;
          }


          return null;




        })(timProto._updateAnimationsPromises);

        if (!originalAnimationsWithPromises || typeof originalAnimationsWithPromises.length !== 'number') return;

        // console.log('originalAnimationsWithPromises', originalAnimationsWithPromises)

        aniProto._updatePromises31 = aniProto._updatePromises;

        aniProto._updatePromises = function () {
          var oldPlayState = this._oldPlayState;
          var newPlayState = this.playState;
          // console.log('ett', oldPlayState, newPlayState)
          if (newPlayState !== oldPlayState) {
            this._oldPlayState = newPlayState;
            if (this._readyPromise) {
              if ("idle" == newPlayState) {
                this._rejectReadyPromise();
                this._readyPromise = void 0;
              } else if ("pending" == oldPlayState) {
                this._resolveReadyPromise();
              } else if ("pending" == newPlayState) {
                this._readyPromise = void 0;
              }
            }
            if (this._finishedPromise) {
              if ("idle" == newPlayState) {
                this._rejectFinishedPromise();
                this._finishedPromise = void 0;
              } else if ("finished" == newPlayState) {
                this._resolveFinishedPromise();
              } else if ("finished" == oldPlayState) {
                this._finishedPromise = void 0;
              }
            }
          }
          return this._readyPromise || this._finishedPromise;
        };


        let restartWebAnimationsNextTickFlag = false;

        const looperMethodT = () => {

          const runnerFn = (hRes) => {
            var b = timeline;
            b.currentTime = hRes;
            b._discardAnimations();
            FIX_Animation_n_timeline_cinematic && animationsFix(b);
            if (0 == b._animations.length) {
              restartWebAnimationsNextTickFlag = false;
            } else {
              getRafPromise().then(runnerFn);
            }
          }

          const restartWebAnimationsNextTick = () => {
            if (!restartWebAnimationsNextTickFlag) {
              restartWebAnimationsNextTickFlag = true;
              getRafPromise().then(runnerFn);
            }
          }

          return { restartWebAnimationsNextTick }
        };


        const looperMethodN = () => {
          const CSS_TEXT = `
            @keyframes aF1{0%{order:0}100%{order:1}}
            #a-f[id]{
              visibility:collapse!important;position:fixed!important;display:block!important;top:-100px!important;
              left:-100px!important;margin:0!important;padding:0!important;outline:0!important;border:0!important;
              z-index:-1!important;width:0!important;height:0!important;contain:strict!important;pointer-events:none!important;
              animation:1ms steps(2,jump-none) 0ms infinite alternate forwards running aF1!important
            }
          `;

          const acs = document.createElementNS('http://www.w3.org/2000/svg', 'axxframe');
          acs.id = 'a-f';

          if (!document.getElementById('a-f')) {
            const sheet = new CSSStyleSheet();
            sheet.replaceSync(CSS_TEXT);
            document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
          }

          document.documentElement.insertBefore(acs, document.documentElement.firstChild);

          const _onanimationiteration = function (evt) {
            const hRes = evt.timeStamp;
            var b = timeline;
            b.currentTime = hRes;
            b._discardAnimations();
            FIX_Animation_n_timeline_cinematic && animationsFix(b);
            if (0 == b._animations.length) {
              restartWebAnimationsNextTickFlag = false;
              acs.onanimationiteration = null;
            } else {
              acs.onanimationiteration = _onanimationiteration;
            }

          }



          const restartWebAnimationsNextTick = () => {
            if (!restartWebAnimationsNextTickFlag) {
              restartWebAnimationsNextTickFlag = true;
              acs.onanimationiteration = _onanimationiteration;

            }
          }

          return { restartWebAnimationsNextTick }
        };



        const { restartWebAnimationsNextTick } = ('onanimationiteration' in document.documentElement) ? looperMethodN() : looperMethodT();


        // console.log(571, timProto);
        timProto._play = function (c) {
          c = new Animation(c, this);
          this._animations.push(c);
          restartWebAnimationsNextTick();
          c._updatePromises();
          c._animation.play();
          c._updatePromises();
          return c
        }

        const animationsWithPromisesMap = new Set(originalAnimationsWithPromises);
        originalAnimationsWithPromises.length = 0;
        const throwErrFn = function (...args) {
          throw new Error("Error: " + JSON.stringify(args));
        };
        originalAnimationsWithPromises.push = throwErrFn;
        originalAnimationsWithPromises.splice = throwErrFn;
        originalAnimationsWithPromises.slice = throwErrFn;
        originalAnimationsWithPromises.indexOf = throwErrFn;
        originalAnimationsWithPromises.unshift = throwErrFn;
        originalAnimationsWithPromises.shift = throwErrFn;
        originalAnimationsWithPromises.pop = throwErrFn;
        originalAnimationsWithPromises.filter = throwErrFn;
        originalAnimationsWithPromises.forEach = throwErrFn;
        originalAnimationsWithPromises.map = throwErrFn;


        const _updateAnimationsPromises = () => {
          animationsWithPromisesMap.forEach(c => {
            if (!c._updatePromises()) animationsWithPromisesMap.delete(c);
          });
          /*
          v.animationsWithPromises = v.animationsWithPromises.filter(function (c) {
            return c._updatePromises();
          });
          */
        }

        timProto._updateAnimationsPromises31 = timProto._updateAnimationsPromises;

        timProto._updateAnimationsPromises = _updateAnimationsPromises;

        delete timProto._updateAnimationsPromises;
        Object.defineProperty(timProto, '_updateAnimationsPromises', {
          get() {
            if (animationsWithPromisesMap.size === 0) return nilFn;
            return _updateAnimationsPromises;
          },
          set(nv) {
            delete this._updateAnimationsPromises;
            this._updateAnimationsPromises = nv;
          },
          enumerable: true,
          configurable: true,
        });


        const pdFinished = Object.getOwnPropertyDescriptor(aniProto, 'finished') || 0;
        if (typeof pdFinished.get === 'function' && !pdFinished.set && pdFinished.configurable === true && pdFinished.enumerable === true) {


          Object.defineProperty(aniProto, 'finished', {
            get() {
              this._finishedPromise || (!animationsWithPromisesMap.has(this) && animationsWithPromisesMap.add(this),
                this._finishedPromise = new Promise((resolve, reject) => {
                  this._resolveFinishedPromise = function () {
                    resolve(this)
                  };
                  this._rejectFinishedPromise = function () {
                    const error = new DOMException('The operation was aborted.', 'AbortError');
                    error.type = DOMException.ABORT_ERR;
                    reject(error);
                  };
                }),
                "finished" == this.playState && this._resolveFinishedPromise());
              return this._finishedPromise
            },
            set: undefined,
            enumerable: true,
            configurable: true
          });

        }



        let pdReady = Object.getOwnPropertyDescriptor(aniProto, 'ready') || 0;
        if (typeof pdReady.get === 'function' && !pdReady.set && pdReady.configurable === true && pdReady.enumerable === true) {

          Object.defineProperty(aniProto, 'ready', {
            get() {
              this._readyPromise || (!animationsWithPromisesMap.has(this) && animationsWithPromisesMap.add(this),
                this._readyPromise = new Promise((resolve, reject) => {
                  this._resolveReadyPromise = function () {
                    resolve(this)
                  };
                  this._rejectReadyPromise = function () {
                    const error = new DOMException('The operation was aborted.', 'AbortError');
                    error.type = DOMException.ABORT_ERR;
                    reject(error);
                  };
                }),
                "pending" !== this.playState && this._resolveReadyPromise());
              return this._readyPromise
            },
            set: undefined,
            enumerable: true,
            configurable: true
          });

        }


        if (IGNORE_bindAnimationForCustomEffect && typeof aniProto._rebuildUnderlyingAnimation === 'function' && !aniProto._rebuildUnderlyingAnimation21 && aniProto._rebuildUnderlyingAnimation.length === 0) {

          aniProto._rebuildUnderlyingAnimation21 = aniProto._rebuildUnderlyingAnimation;
          const _rebuildUnderlyingAnimation = function () {
            // if (isNaN(this._sequenceNumber)) return; // do not rebuild underlying animation if native animation is used.
            this.effect && this.effect._onsample && (this.effect._onsample = null);
            return this._rebuildUnderlyingAnimation21();
          }
          aniProto._rebuildUnderlyingAnimation = _rebuildUnderlyingAnimation;
          // delete aniProto._rebuildUnderlyingAnimation;
          // Object.defineProperty(aniProto, '_rebuildUnderlyingAnimation', {
          //   get() {
          //     if (isNaN(this._sequenceNumber)) return nilFn;
          //     return this._rebuildUnderlyingAnimation21;
          //   },
          //   set(nv) {
          //     delete this._rebuildUnderlyingAnimation;
          //     this._rebuildUnderlyingAnimation = nv;
          //   },
          //   enumerable: true,
          //   configurable: true
          // });
        }


        /*


          function f(c) {
              var b = v.timeline;
              b.currentTime = c;
              b._discardAnimations();
              0 == b._animations.length ? d = !1 : requestAnimationFrame(f)
          }
          var h = window.requestAnimationFrame;
          window.requestAnimationFrame = function(c) {
              return h(function(b) {
                  v.timeline._updateAnimationsPromises();
                  c(b);
                  v.timeline._updateAnimationsPromises()
              })
          }
          ;
          v.AnimationTimeline = function() {
              this._animations = [];
              this.currentTime = void 0
          }
          ;
          v.AnimationTimeline.prototype = {
              getAnimations: function() {
                  this._discardAnimations();
                  return this._animations.slice()
              },
              _updateAnimationsPromises: function() {
                  v.animationsWithPromises = v.animationsWithPromises.filter(function(c) {
                      return c._updatePromises()
                  })
              },
              _discardAnimations: function() {
                  this._updateAnimationsPromises();
                  this._animations = this._animations.filter(function(c) {
                      return "finished" != c.playState && "idle" != c.playState
                  })
              },
              _play: function(c) {
                  c = new v.Animation(c,this);
                  this._animations.push(c);
                  v.restartWebAnimationsNextTick();
                  c._updatePromises();
                  c._animation.play();
                  c._updatePromises();
                  return c
              },
              play: function(c) {
                  c && c.remove();
                  return this._play(c)
              }
          };
          var d = !1;
          v.restartWebAnimationsNextTick = function() {
              d || (d = !0,
              requestAnimationFrame(f))
          }
          ;
          var a = new v.AnimationTimeline;
          v.timeline = a;
          try {
              Object.defineProperty(window.document, "timeline", {
                  configurable: !0,
                  get: function() {
                      return a
                  }
              })
          } catch (c) {}
          try {
              window.document.timeline = a
          } catch (c) {}

        */



        /*

      var g = window.getComputedStyle;
      Object.defineProperty(window, "getComputedStyle", {
          configurable: !0,
          enumerable: !0,
          value: function() {
              v.timeline._updateAnimationsPromises();
              var e = g.apply(this, arguments);
              h() && (e = g.apply(this, arguments));
              v.timeline._updateAnimationsPromises();
              return e
          }
      });

      */




      }




    })();

    !isUrlInEmbed && Promise.resolve().then(() => {

      // ==================================== FIX_avoid_incorrect_video_meta ====================================



      class LimitedSizeSet extends Set {
        constructor(n) {
          super();
          this.limit = n;
        }

        add(key) {
          if (!super.has(key)) {
            super.add(key);
            let n = super.size - this.limit;
            if (n > 0) {
              const iterator = super.values();
              do {
                const firstKey = iterator.next().value; // Get the first (oldest) key
                super.delete(firstKey); // Delete the oldest key
              } while (--n > 0)
            }
          }
          return this;
        }

        removeAdd(key) {
          super.delete(key);
          this.add(key);
        }

      }

      // const wk3 = new WeakMap();

      // let mtxVideoId = '';
      // let aje3 = [];
      const mfvContinuationRecorded = new LimitedSizeSet(8);      // record all success continuation keys
      const mfyContinuationIgnored = new LimitedSizeSet(8);       // ignore continuation keys by copying the keys in the past
      let mtzlastAllowedContinuation = '';  // the key stored at the last success; clear when scheduling changes
      let mtzCount = 0;             // the key keeps unchanged
      // let mjtNextMainKey = '';
      let mjtRecordedPrevKey = ''; // the key stored at the last success (no clear)
      let mjtLockPreviousKey = ''; // the key before fetch() should be discarded. (uncertain continuation)
      let mbCId322 = 0;              // cid for delay fetchUpdatedMetadata
      // let allowNoDelay322=false;
      let mbDelayBelowNCalls = 0;   // after N calls, by pass delay; reset when scheduling changes

      let mpKey22 = '';           // last success continutation key & url pair
      let mpUrl22 = '';          // last success continutation key & url pair
      let mpKey21 = '';           // latest requested continutation key & url pair
      let mpUrl21 = '';         // latest requested continutation key & url pair


      async function sha1Hex(message) {
        const msgUint8 = new TextEncoder().encode(message); // encode as (utf-8) Uint8Array
        const hashBuffer = await crypto.subtle.digest("SHA-1", msgUint8); // hash the message
        const hashArray = Array.from(new Uint8Array(hashBuffer)); // convert buffer to byte array
        const hashHex = hashArray
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(""); // convert bytes to hex string
        return hashHex;
      }

      async function continuationLog(a, ...args) {
        let b = a;
        try {
          if (advanceLogging) b = await sha1Hex(a);
          let c = args.map(e => {
            return e === a ? b : e
          });
          console.log(...c)
        } catch (e) { console.warn(e) }
      }

      function copyPreviousContiuationToIgnored374(toClearRecorded) {


        if (mfvContinuationRecorded.size > 0) {
          for (const e of mfvContinuationRecorded) {
            mfyContinuationIgnored.removeAdd(e);
          }
          toClearRecorded && mfvContinuationRecorded.clear();
        }

      }

      function setup_ytTaskEmitterBehavior_TaskMgr374(taskMgr) {

        const tmProto = taskMgr.constructor.prototype;
        if (tmProto && typeof tmProto.addJob === 'function' && tmProto.addJob.length === 3 && typeof tmProto.cancelJob === 'function' && tmProto.cancelJob.length === 1) {

          if (!tmProto.addJob714) {

            tmProto.addJob714 = tmProto.addJob;

            tmProto.addJob = function (a, b, c) {
              const jobId = this.addJob714(a, b, c);
              if (jobId > 0) {
                // const ez = wk3.get(this);
                // const dz = ez ? ez.data?.updatedMetadataEndpoint?.updatedMetadataEndpoint : null;
                // aje3.push({mtx, jobId, a,b,c, element: this, dz, data: (ez?.data || null) })

                this.__lastJobId863__ = jobId;
              }
              return jobId;
            }

          }

          if (!tmProto.cancelJob714) {

            tmProto.cancelJob714 = tmProto.cancelJob;

            tmProto.cancelJob = function (a) {
              const res = this.cancelJob714(a);
              // if (a > 0) {
              //   for (const e of aje3) {
              //     if (e.jobId === a) e.cancelled = true;
              //   }
              // }
              return res;
            }

          }

        }
      }


      const FIX_avoid_incorrect_video_meta_bool = FIX_avoid_incorrect_video_meta && isPrepareCachedV && check_for_set_key_order && !isChatRoomURL;


      FIX_avoid_incorrect_video_meta_bool && whenCEDefined('ytd-video-primary-info-renderer').then(() => {
        let dummy;
        let cProto;
        // let mc = 4;
        // dummy = await observablePromise(() => {
        //   const r = document.querySelector('ytd-video-primary-info-renderer');
        //   if (!r) return;
        //   let cProto = insp(r).constructor.prototype;
        //   if (cProto.fetchUpdatedMetadata) return r;
        //   if (--mc < 0) return -1;
        //   return null;
        // }).obtain();
        dummy = document.createElement('ytd-video-primary-info-renderer');
        if (!(dummy instanceof Element)) return;
        // console.log(5022, dummy)
        cProto = insp(dummy).constructor.prototype;

        cProto.__getEmittorTaskMgr859__ = function () {
          let taskMgr_ = null;
          try {
            taskMgr_ = (this.ytTaskEmitterBehavior || 0).getTaskManager() || null;
          } catch (e) { }
          return taskMgr_;
        }
        if (typeof cProto.fetchUpdatedMetadata === 'function' && cProto.fetchUpdatedMetadata.length === 1 && !cProto.fetchUpdatedMetadata717) {
          // console.log(1234, cProto, cProto.is)
          cProto.fetchUpdatedMetadata717 = cProto.fetchUpdatedMetadata;

          let c_;
          cProto.fetchUpdatedMetadata718 = function (a) {
            // delay or immediate call the actual fetchUpdatedMetadata

            let doImmediately = false;
            if (a && typeof a === 'string' && mjtRecordedPrevKey && mjtRecordedPrevKey === mpKey22 && a === mpKey22 && (!pageSetupVideoId || pageSetupVideoId !== mpUrl22)) {

              if (!pageSetupVideoId && videoPlayingY.videoId === mpUrl22) doImmediately = true;

            } else if (typeof a !== 'string' || mbDelayBelowNCalls > 3 || !mpKey22 || (mpKey22 === a && mpKey22 !== mjtLockPreviousKey) || (mjtLockPreviousKey && mjtLockPreviousKey !== a)) {

              doImmediately = true;

            }

            if (mbCId322) {
              clearTimeout(mbCId322);
              mbCId322 = 0;
            }

            if (doImmediately) return this.fetchUpdatedMetadata717(a);

            let delay = mjtLockPreviousKey === a ? 8000 : 800;

            mbCId322 = setTimeout(() => {
              this.fetchUpdatedMetadata717(a);
            }, delay);

            console.log('[yt-js-engine-tamer]', '5190 delayed fetchUpdatedMetadata', delay);

          }

          cProto.fetchUpdatedMetadata = function (a) {

            if (!pageSetupState) {
              if (c_) clearTimeout(c_);
              c_ = setTimeout(() => {
                this.fetchUpdatedMetadata718(a);
              }, 300);
              return;
            }

            // pageSetupState == 0

            try {

              mbDelayBelowNCalls++;

              if (arguments.length > 1 || !(a === undefined || (typeof a === 'string' && a))) {
                console.warn("CAUTION: fetchUpdatedMetadata coding might have to be updated.");
              }

              // console.log('fum377', a)
              if (typeof a === 'string' && mfyContinuationIgnored.has(a)) {
                console.log('[yt-js-engine-tamer]', '5040 skip fetchUpdatedMetadata', a);
                return;
              }

              if (!a && (this.data || 0).updatedMetadataEndpoint) {
                if (mjtRecordedPrevKey && mjtLockPreviousKey !== mjtRecordedPrevKey) {
                  mjtLockPreviousKey = mjtRecordedPrevKey;
                  LOG_FETCHMETA_UPDATE && continuationLog(mjtLockPreviousKey, '5150 Lock Key', mjtLockPreviousKey);
                }
                // mjtNextMainKey = true;
                mtzlastAllowedContinuation = '';
                mtzCount = 0;
                // allowNoDelay322 = false;
                // fetch new metadata, cancel all previous continuations
                copyPreviousContiuationToIgnored374(true);
              } else if (typeof a === 'string') {
                const videoPlayingId = videoPlayingY.videoId;

                // if(mjtNextMainKey === true) mjtNextMainKey = a;

                let update21 = !!pageSetupVideoId;
                if (mpKey22 === a && mpUrl22 === videoPlayingId && mpUrl22 && videoPlayingId && (!pageSetupVideoId || pageSetupVideoId === videoPlayingId)) {
                  update21 = true;
                } else if (mpKey22 === a && mpUrl22 !== pageSetupVideoId) {
                  LOG_FETCHMETA_UPDATE && continuationLog(mpKey22, '5060 mpUrl22 mismatched', mpKey22, mpUrl22, pageSetupVideoId || '(null)', videoPlayingId || '(null)');
                  return;
                }
                if (update21) {
                  mpKey21 = a;
                  mpUrl21 = pageSetupVideoId || videoPlayingId;
                }

                if (!mfvContinuationRecorded.has(a)) mfvContinuationRecorded.add(a);
              }
              LOG_FETCHMETA_UPDATE && continuationLog(a, '5180 fetchUpdatedMetadata\t', a, pageSetupVideoId || '(null)', videoPlayingY.videoId || '(null)');
              // if (!pageSetupVideoId && typeof a === 'string' && a.length > 40) return; // ignore incorrect continuation
              // if(a === mjtNextMainKey) allowNoDelay322 = false;
              return this.fetchUpdatedMetadata718(a);

            } catch (e) {
              console.log('Code Error in fetchUpdatedMetadata', e);
            }
            return this.fetchUpdatedMetadata717(a)
          }
        }


        if (typeof cProto.scheduleInitialUpdatedMetadataRequest === 'function' && cProto.scheduleInitialUpdatedMetadataRequest.length === 0 && !cProto.scheduleInitialUpdatedMetadataRequest717) {
          // console.log(1234, cProto, cProto.is)
          cProto.scheduleInitialUpdatedMetadataRequest717 = cProto.scheduleInitialUpdatedMetadataRequest;
          let mJob = null;

          cProto.scheduleInitialUpdatedMetadataRequest = function () {

            try {

              if (arguments.length > 0) {
                console.warn("CAUTION: scheduleInitialUpdatedMetadataRequest coding might have to be updated.");
              }
              // mfy = mfv;

              // mjtNextMainKey = '';
              mtzlastAllowedContinuation = '';
              mtzCount = 0;
              if (mbCId322) {
                clearTimeout(mbCId322);
                mbCId322 = 0;
              }
              mbDelayBelowNCalls = 0;
              // allowNoDelay322 = false;
              copyPreviousContiuationToIgnored374(true);

              const taskMgr = this.__getEmittorTaskMgr859__();
              if (FIX_avoid_incorrect_video_meta_emitterBehavior && taskMgr && !taskMgr.addJob714 && taskMgr.addJob && taskMgr.cancelJob) setup_ytTaskEmitterBehavior_TaskMgr374(taskMgr);
              if (FIX_avoid_incorrect_video_meta_emitterBehavior && taskMgr && !taskMgr.addJob714) {
                console.log('[yt-js-engine-tamer]', 'scheduleInitialUpdatedMetadataRequest error 507');
              }

              // prevent depulicated schedule job by clearing previous JobId
              if (taskMgr && typeof taskMgr.addLowPriorityJob === 'function' && taskMgr.addLowPriorityJob.length === 2 && typeof taskMgr.cancelJob === 'function' && taskMgr.cancelJob.length === 1) {

                let res;

                if (mJob) {
                  const job = mJob;
                  mJob = null;
                  console.log('cancelJob', job)
                  taskMgr.cancelJob(job); // clear previous [Interval Meta Update] job
                  // p.cancelJob(a,b);
                }

                // const updatedMetadataEndpoint = this.data?.updatedMetadataEndpoint?.updatedMetadataEndpoint

                let pza = taskMgr.__lastJobId863__;
                try { res = this.scheduleInitialUpdatedMetadataRequest717(); } catch (e) { }
                let pzb = taskMgr.__lastJobId863__
                if (pza !== pzb) {
                  mJob = pzb; // set [Interval Meta Update] jobId
                }

                // if (updatedMetadataEndpoint && updatedMetadataEndpoint.videoId) {
                //   mtxVideoId = updatedMetadataEndpoint.videoId || ''; // set the current target VideoId
                // } else {
                //   mtxVideoId = ''; // sometimes updatedMetadataEndpoint is not ready
                // }

                return res;

              } else {
                console.log('[yt-js-engine-tamer]', 'scheduleInitialUpdatedMetadataRequest error 601');
              }

            } catch (e) {
              console.log('Code Error in scheduleInitialUpdatedMetadataRequest', e);
            }


            return this.scheduleInitialUpdatedMetadataRequest717();
          }
        }


      });

      const extraArguments322 = (a, b, c) => {
        let is = (a || 0).is;
        let videoId = ((b || 0).updatedMetadataEndpoint || 0).videoId;
        let continuation = (c || 0).continuation;
        if (typeof is !== 'string') is = null;
        if (typeof videoId !== 'string') videoId = null;
        if (typeof continuation !== 'string') continuation = null;
        return { is, videoId, continuation };
      };

      FIX_avoid_incorrect_video_meta_bool && promiseForYtActionCalled.then((ytAppDom) => {
        let dummy;
        let cProto;
        dummy = ytAppDom;
        if (!(dummy instanceof Element)) return;
        cProto = insp(dummy).constructor.prototype;
        if (typeof cProto.sendServiceAjax_ === 'function' && cProto.sendServiceAjax_.length === 4 && !cProto.sendServiceAjax717_) {
          // console.log(1234, cProto, cProto.is);
          // cProto.handleServiceRequest717_ = cProto.handleServiceRequest_;
          // cProto.handleServiceRequest_ = function (a, b, c, d) {
          //   console.log(123401, arguments);
          //   return this.handleServiceRequest717_(a, b, c, d);
          // }

          // cProto.handleServiceRequest717_ = cProto.handleServiceRequest_;

          // cProto.handleServiceRequest_ = function(a,b,c,d){
          //   console.log(59901, a?.is, b?.updatedMetadataEndpoint?.videoId, c?.continuation)
          //   if(a?.is === 'ytd-video-primary-info-renderer' && b?.updatedMetadataEndpoint?.videoId && c?.continuation && typeof c?.continuation ==='string'){
          //     console.log('mfv', c.continuation);
          //     mfv.add( c.continuation);
          //   }
          //   return this.handleServiceRequest717_(a,b,c,d);
          // }

          cProto.sendServiceAjax717_ = cProto.sendServiceAjax_;
          cProto.sendServiceAjax_ = function (a, b, c, d) {

            // console.log(8001)
            try {

              const { is, videoId, continuation } = extraArguments322(a, b, c);

              if ((videoId || continuation) && (is !== 'ytd-video-primary-info-renderer')) {
                console.warn("CAUTION: sendServiceAjax_ coding might have to be updated.");
              }

              if (pageSetupVideoId && videoId && continuation) {
                if (mpKey21 && mpUrl21 && mpKey21 === continuation && mpUrl21 !== pageSetupVideoId) {
                  mfyContinuationIgnored.removeAdd(continuation);
                  mfvContinuationRecorded.delete(continuation);
                  return;
                }
              }

              if (mjtLockPreviousKey && mjtLockPreviousKey !== continuation && continuation) {
                copyPreviousContiuationToIgnored374(false);
                mfyContinuationIgnored.delete(continuation);
                mfvContinuationRecorded.removeAdd(continuation);
                mfyContinuationIgnored.removeAdd(mjtLockPreviousKey);
                mfvContinuationRecorded.delete(mjtLockPreviousKey);
                mjtLockPreviousKey = '';
              }
              // if (mjtNextMainKey === continuation) {
              //   copyPreviousContiuationToIgnored(false);
              //   mfyContinuationIgnored.delete(continuation);
              //   mfvContinuationRecorded.add(continuation);
              // }


              if (mfyContinuationIgnored && continuation) {
                if (mfyContinuationIgnored.has(continuation)) {
                  LOG_FETCHMETA_UPDATE && continuationLog(continuation, '5260 matched01', continuation)
                  return;
                }
              }

              // console.log(59902, a?.is, b,c,d)
              // console.log(59903, a?.is, b?.updatedMetadataEndpoint?.videoId, c?.continuation)
              if (is === 'ytd-video-primary-info-renderer' && videoId && continuation && !mfvContinuationRecorded.has(continuation)) {
                // console.log('mfv377', continuation);
                mfvContinuationRecorded.add(continuation);
              }

              // if (videoId) {
              //   if (!pageSetupVideoId) return; // ignore page not ready
              //   // if (mtxVideoId && b.updatedMetadataEndpoint.videoId !== mtxVideoId) return; // ignore videoID not matched
              //   if (videoId !== pageSetupVideoId) {
              //     return;
              //   }
              // }

            } catch (e) {
              console.log('Coding Error in sendServiceAjax_', e)
            }
            // console.log(8002)
            // console.log(123402, arguments);
            // console.log(5162, 'a',a?.is,'b',b,'c',c,'d',d);

            // console.log(5211, b?.updatedMetadataEndpoint?.kdkw33);
            // if(b &&b.updatedMetadataEndpoint && !b.updatedMetadataEndpoint.kdkw33){
            //   b.updatedMetadataEndpoint = new Proxy(b.updatedMetadataEndpoint, {
            //     get(target, prop, receiver){
            //       console.log('xxs99', target.videoId, mtx)
            //       if(prop ==='kdkw33') return 1;
            //       console.log(3322, prop, target)
            //       if(prop === 'initialDelayMs') {
            //         throw new Error("ABCC");
            //       }
            //       return target[prop];
            //     },
            //     set(target, prop, value, receiver){

            //       if(prop ==='kdkw33') return true;
            //       target[prop]=value;
            //       return true;
            //     }
            //   });
            // }
            // console.log(5533, b?.updatedMetadataEndpoint?.kdkw33)
            return this.sendServiceAjax717_(a, b, c, d);
          }
        }

        function delayClearOtherKeys(lztContinuation) {
          // // schedule delayed removal if mfyContinuationIgnored is not empty
          // getRafPromise().then(() => {
          //   // assume the repeat continuation could be only for popstate which is triggered by user interaction
          //   // foreground page only

          // });


          if (lztContinuation !== mtzlastAllowedContinuation) return;
          if (lztContinuation !== mpKey21 || lztContinuation !== mpKey22) return;
          if (!mfyContinuationIgnored.size) return;
          if (mfyContinuationIgnored.size > 1) {
            LOG_FETCHMETA_UPDATE && continuationLog(lztContinuation, 'delayClearOtherKeys, current = ', lztContinuation);
          }
          mfyContinuationIgnored.forEach((value, key) => {
            if (key !== lztContinuation) {
              mfyContinuationIgnored.delete(key);
              LOG_FETCHMETA_UPDATE && continuationLog(key, 'previous continuation removed from ignored store', key);
            }
          });

        }
        if (typeof cProto.getCancellableNetworkPromise_ === 'function' && cProto.getCancellableNetworkPromise_.length === 5 && !cProto.getCancellableNetworkPromise717_) {
          cProto.getCancellableNetworkPromise717_ = cProto.getCancellableNetworkPromise_;
          cProto.getCancellableNetworkPromise_ = function (a, b, c, d, e) {

            // console.log(8003)
            try {


              const { is, videoId, continuation } = extraArguments322(b, c, d);

              if ((videoId || continuation) && (is !== 'ytd-video-primary-info-renderer')) {
                console.warn("CAUTION: getCancellableNetworkPromise_ coding might have to be updated.");
              }

              if (pageSetupVideoId && videoId && continuation) {
                if (mpKey21 && mpUrl21 && mpKey21 === continuation && mpUrl21 !== pageSetupVideoId) {
                  mfyContinuationIgnored.removeAdd(continuation);
                  mfvContinuationRecorded.delete(continuation);
                  return;
                }
              }

              if (mjtLockPreviousKey && mjtLockPreviousKey !== continuation && continuation) {
                copyPreviousContiuationToIgnored374(false);
                mfyContinuationIgnored.delete(continuation);
                mfvContinuationRecorded.removeAdd(continuation);
                mfyContinuationIgnored.removeAdd(mjtLockPreviousKey);
                mfvContinuationRecorded.delete(mjtLockPreviousKey);
                mjtLockPreviousKey = '';
              }

              // if (mjtNextMainKey === continuation) {
              //   copyPreviousContiuationToIgnored(false);
              //   mfyContinuationIgnored.delete(continuation);
              //   mfvContinuationRecorded.add(continuation);
              // }

              const lztContinuation = continuation;

              if (mfyContinuationIgnored && lztContinuation && typeof lztContinuation === 'string') {
                if (mfyContinuationIgnored.has(lztContinuation)) {
                  LOG_FETCHMETA_UPDATE && continuationLog(lztContinuation, '5360 matched02', lztContinuation)
                  return;
                }
              }

              // if (videoId) {
              //   if (!pageSetupVideoId) return; // ignore page not ready
              //   // if (mtxVideoId && c.updatedMetadataEndpoint.videoId !== mtxVideoId) return; // ignore videoID not matched
              //   if (videoId !== pageSetupVideoId) {
              //     return;
              //   }
              // }

              if (typeof lztContinuation === 'string' && mtzlastAllowedContinuation !== lztContinuation) {
                mtzlastAllowedContinuation = lztContinuation;
                // console.log(70401, lztContinuation, mfyContinuationIgnored.size)

                LOG_FETCHMETA_UPDATE && continuationLog(lztContinuation, '5382 Continuation sets to\t', lztContinuation, `C${mtzCount}.R${mfvContinuationRecorded.size}.I${mfyContinuationIgnored.size}`);
                mjtRecordedPrevKey = lztContinuation;
                if (mjtLockPreviousKey === lztContinuation) mjtLockPreviousKey = '';
                // if (mfyContinuationIgnored.size > 0) {
                //   delayClearOtherKeys(lztContinuation);
                // }
                mtzCount = 0;
                // allowNoDelay322 = false;
              } else if (typeof lztContinuation === 'string' && mtzlastAllowedContinuation && mtzlastAllowedContinuation === lztContinuation) {
                // repeated
                if (++mtzCount > 1e9) mtzCount = 1e4;
                LOG_FETCHMETA_UPDATE && continuationLog(lztContinuation, '5386 Same Continuation\t\t', lztContinuation, `C${mtzCount}.R${mfvContinuationRecorded.size}.I${mfyContinuationIgnored.size}`);

                // if (mtzCount >= 3) allowNoDelay322 = true;
                if (mtzCount >= 3 && mfyContinuationIgnored.size > 0) {
                  Promise.resolve(lztContinuation).then(delayClearOtherKeys).catch(console.warn);
                }
                if (mtzCount === 5) {
                  mfvContinuationRecorded.clear();
                  mfvContinuationRecorded.add(lztContinuation);
                }

              }

              if (typeof lztContinuation === 'string' && lztContinuation && (pageSetupVideoId || videoPlayingY.videoId)) {
                mpKey22 = lztContinuation;
                mpUrl22 = pageSetupVideoId || videoPlayingY.videoId;
              }

              if (mbCId322) {
                clearTimeout(mbCId322);
                mbCId322 = 0;
              }
            } catch (e) {
              console.log('Coding Error in getCancellableNetworkPromise_', e)
            }

            // console.log(8004)
            // console.log(123403, arguments);
            // if(c.updatedMetadataEndpoint) console.log(123404, pageSetupVideoId, JSON.stringify(c.updatedMetadataEndpoint))

            // console.log(5163, a?.is,b,c,d,e);
            return this.getCancellableNetworkPromise717_(a, b, c, d, e);
          }
        }
      });

      // ==================================== FIX_avoid_incorrect_video_meta ====================================


      FIX_ytdExpander_childrenChanged && !isChatRoomURL && whenCEDefined('ytd-expander').then(() => {

        let dummy;
        let cProto;

        dummy = document.createElement('ytd-expander');
        cProto = insp(dummy).constructor.prototype;

        /*

          // 0.99.50 @ 2026.10.08
        
          _.e.initChildrenObserver = function() {
              var U = this;
              this.observer = new MutationObserver(function() {
                  U.childrenChanged()
              }
              );
              this.recomputeOnResize && window.ResizeObserver && (this.resizeThrottle = new _.mu(this.childrenChanged,50,this),
              this.resizeObserver = new ResizeObserver(function() {
                  var c;
                  (c = U.resizeThrottle) == null || c.fire()
              }
              ),
              this.resizeObserver.observe(this.content));
              this.observer.observe(this.content, {
                  subtree: !0,
                  childList: !0,
                  attributes: !0,
                  characterData: !0
              });
              this.childrenChanged()
          }
          ;

          // 0.63.31 @ 2026.10.08

          _.e.childrenChanged = function() {
              var U = this
                , c = _.UC(function() {
                  return U.alwaysToggleable
              })
                , v = _.UC(function() {
                  return U.canToggleJobId
              });
              c ? this.canToggle = c : v || (this.canToggleJobId = window.requestAnimationFrame(function() {
                  j2(function() {
                      U.canToggleJobId = 0;
                      U.calculateCanCollapse()
                  })
              }))
          }
          ;

        */

        if (fnIntegrity(cProto.initChildrenObserver, '0.48.21') && fnIntegrity(cProto.childrenChanged, '0.40.22')) {

          cProto.initChildrenObserver14 = cProto.initChildrenObserver;
          cProto.childrenChanged14 = cProto.childrenChanged;

          cProto.initChildrenObserver = function () {
            var a = this;
            this.observer = new MutationObserver(function () {
              a.childrenChanged()
            }
            );
            this.observer.observe(this.content, {
              subtree: !0,
              childList: !0,
              attributes: !0,
              characterData: !0
            });
            this.childrenChanged()
          }
            ;
          cProto.childrenChanged = function () {
            if (this.alwaysToggleable) {
              this.canToggle = this.alwaysToggleable;
            } else if (!this.canToggleJobId) {
              this.canToggleJobId = 1;
              foregroundPromiseFn().then(() => {
                this.canToggleJobId = 0;
                this.calculateCanCollapse()
              })
            }
          }

          // console.log(cProto.initChildrenObserver)
          console.debug('ytd-expander-fix-childrenChanged');

        } else {
          assertor(() => fnIntegrity(cProto.initChildrenObserver, '0.48.21'));
          assertor(() => fnIntegrity(cProto.childrenChanged, '0.40.22'));
        }

      });


      FIX_paper_ripple_animate && whenCEDefined('paper-ripple').then(() => {

        let dummy;
        let cProto;
        dummy = document.createElement('paper-ripple');
        cProto = insp(dummy).constructor.prototype;

        if (fnIntegrity(cProto.animate, '0.74.5')) {


          cProto.animate34 = cProto.animate;
          cProto.animate = function () {
            if (this._animating) {
              var a;
              const ripples = this.ripples;
              for (a = 0; a < ripples.length; ++a) {
                var b = ripples[a];
                b.draw();
                this.$.background.style.opacity = b.outerOpacity;
                b.isOpacityFullyDecayed && !b.isRestingAtMaxRadius && this.removeRipple(b)
              }
              if ((this.shouldKeepAnimating || 0) !== ripples.length) {
                if (!this._boundAnimate38) this._boundAnimate38 = this.animate.bind(this);
                foregroundPromiseFn().then(this._boundAnimate38);
              } else {
                this.onAnimationComplete();
              }
            }
          }

          console.debug('FIX_paper_ripple_animate')

          // console.log(cProto.animate)

        } else {
          assertor(() => fnIntegrity(cProto.animate, '0.74.5'));
        }

      });

      if (FIX_doIdomRender) {

        const xsetTimeout = function (f, d) {
          if (xsetTimeout.m511 === 1 && !d) {
            xsetTimeout.m511 = 2;
            xsetTimeout.m568 = f;
          } else {
            return reflectApply(setTimeout, window, arguments)
          }

        }

        /**
         *
            IGb = function(a) {
                    var b, c = null == (b = a.requestAninmationFrameResolver) ? void 0 : b.promise;
                    c || (a.requestAninmationFrameResolver = new Vi,
                    c = a.requestAninmationFrameResolver.promise,
                    Da.requestAnimationFrame(function() {
                        var d;
                        null == (d = a.requestAninmationFrameResolver) || d.resolve();
                        a.requestAninmationFrameResolver = null
                    }));
                    return c
                }


         */

        const xrequestAnimationFrame = function (f) {
          const h = `${f}`;
          if (h.startsWith("function(){setTimeout(function(){") && h.endsWith("})}")) {
            let t = null;
            xsetTimeout.m511 = 1;
            f();
            if (xsetTimeout.m511 === 2) {
              t = xsetTimeout.m568;
              xsetTimeout.m568 = null;
            }
            xsetTimeout.m511 = 0;
            if (typeof t === 'function') {
              foregroundPromiseFn().then(t);
            }
          } else if (h.includes("requestAninmationFrameResolver")) {
            foregroundPromiseFn().then(f);
          } else {
            return reflectApply(requestAnimationFrame, window, arguments);
          }
        }

        let busy = false;
        const doIdomRender = function () {

          if (!this) return;
          if (busy) {
            return this.doIdomRender13(...arguments);
          }
          busy = true;
          const { requestAnimationFrame, setTimeout } = window;
          window.requestAnimationFrame = xrequestAnimationFrame;
          window.setTimeout = xsetTimeout;
          let r;
          try {
            r = this.doIdomRender13(...arguments);
          } catch (e) {
            // ignored
          }
          window.requestAnimationFrame = requestAnimationFrame;
          window.setTimeout = setTimeout;
          busy = false;
          return r;
        };
        for (const ytTag of ['ytd-lottie-player', 'yt-attributed-string', 'yt-image', 'yt-icon-shape', 'yt-button-shape', 'yt-button-view-model', 'yt-icon-badge-shape']) {


          whenCEDefined(ytTag).then(() => {

            let dummy;
            let cProto;
            dummy = document.createElement(ytTag);
            cProto = insp(dummy).constructor.prototype;

            if (typeof cProto.doIdomRender !== 'function') return; // removed in YouTube engine 2026.12
            cProto.doIdomRender13 = cProto.doIdomRender;
            cProto.doIdomRender = doIdomRender;

            if (cProto.doIdomRender13 === cProto.templatingFn) cProto.templatingFn = doIdomRender;

            console.debug('[yt-js-engine-tamer] FIX_doIdomRender', ytTag)



          });

        }

      }




      FIX_POPUP_UNIQUE_ID && whenCEDefined('ytd-popup-container').then(async () => {

        const sMap = new Map();

        const ZTa = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split("");
        const ZT = function () {
          for (var a = Array(36), b = 0, c, d = 0; d < 36; d++)
            d == 8 || d == 13 || d == 18 || d == 23 ? a[d] = "-" : d == 14 ? a[d] = "4" : (b <= 2 && (b = 33554432 + Math.random() * 16777216 | 0),
              c = b & 15,
              b >>= 4,
              a[d] = ZTa[d == 19 ? c & 3 | 8 : c]);
          return a.join("")
        };


        const popupContainerCollection = document.getElementsByTagName('ytd-popup-container');

        const popupContainer = await observablePromise(() => {
          return popupContainerCollection[0];
        }).obtain();


        let cProto;
        cProto = insp(popupContainer).constructor.prototype;


        if (!cProto || typeof cProto.handleOpenPopupAction !== 'function' || cProto.handleOpenPopupAction3868 || (cProto.handleOpenPopupAction.length !== 2 && cProto.handleOpenPopupAction.length !== 3)) {
          console.log('FIX_POPUP_UNIQUE_ID NG')
          return;
        }
        cProto.handleOpenPopupAction3868 = cProto.handleOpenPopupAction;

        cProto.handleOpenPopupAction = function (a, b, bq) {

          if (typeof (a || 0) === 'object' && !a.__jOdQA__) {

            a.__jOdQA__ = true;

            try {

              const h = this.hostElement;

              if (h instanceof HTMLElement_) {

                const map = h.__skme44__ = h.__skme44__ || new Map();

                let mKey = '';
                const wKey = firstObjectKey(a);
                const wObj = wKey ? a[wKey] : null;
                if (wKey && wObj && typeof (wObj.popup || 0) === 'object') {
                  const pKey = firstObjectKey(wObj.popup)
                  const pObj = pKey ? wObj.popup[pKey] : null;
                  let contentKey = '';
                  let headerKey = '';

                  if (pObj && pObj.identifier && pObj.content && pObj.header) {
                    contentKey = firstObjectKey(pObj.content)
                    headerKey = firstObjectKey(pObj.header)
                  }
                  if (contentKey && headerKey) {

                    mKey = `${wKey}(popupType:${wObj.popupType},popup(${pKey}(content(${contentKey}:...),header(${headerKey}:...),identifer(surface:${pObj.identifier.surface}))))`

                    if (mKey) {

                      if (!wObj.uniqueId) {
                        for (let i = 0; i < 8; i++) {
                          wObj.uniqueId = ZT();
                          if (!sMap.has(wObj.uniqueId)) break;
                        }
                      }
                      const oId = wObj.uniqueId

                      let nId_ = map.get(mKey);
                      if (!nId_) {
                        map.set(mKey, nId_ = oId);
                      }

                      wObj.uniqueId = nId_ || wObj.uniqueId;

                      const nId = wObj.uniqueId

                      sMap.set(oId, nId);
                      sMap.set(nId, nId);

                      wObj.uniqueId = nId;
                      pObj.targetId = nId;
                      pObj.identifier.tag = nId;

                      if (oId !== nId) {
                        console.log('FIX_POPUP_UNIQUE_ID', oId, nId);
                      }

                    }

                  }
                }

                // console.log(12213, mKey, a, b, h)

              }

            } catch (e) {
              console.warn(e)
            }

            try {

              const results = searchNestedObject(a, (x) => {
                if (typeof x === 'string' && x.length === 36) {
                  if (/[a-zA-Z\d]{8}-[a-zA-Z\d]{4}-[a-zA-Z\d]{4}-[a-zA-Z\d]{4}-[a-zA-Z\d]{12}/.test(x)) return true;
                }
                return false;
              });
              for (const [obj, key] of results) {
                const oId = obj[key];
                const nId = sMap.get(oId);
                if (nId) obj[key] = nId;
              }
            } catch (e) {
              console.warn(e)
            }


          }

          return this.handleOpenPopupAction3868(...arguments)
        }

        console.log('FIX_POPUP_UNIQUE_ID OK')


      });

      if (DISABLE_MODERN_TRANSCRIPT && !isChatRoomURL) {
        observablePromise(() => {
          const config = (win.yt || 0).config_ || (win.ytcfg || 0).data_ || 0;
          if (config && config.EXPERIMENT_FLAGS) {
            config.EXPERIMENT_FLAGS.web_video_companion_modern_transcript = false;
            console.log('[yt-js-engine-tamer] web_video_companion_modern_transcript fix applied');
            return true;
          }
        }).obtain();
        const collection = document.getElementsByTagName("ytd-button-renderer");
        const ow = new WeakSet();
        const loopSet = (o, parents) => {
          if (!o || typeof o !== "object") return;
          if (ow.has(o)) return;
          ow.add(o);
          const pds = Object.getOwnPropertyDescriptors(o);
          for (const [key, pd] of Object.entries(pds)) {
            const val = pd.value;
            if (pd.writable === true && pd.configurable && pd.enumerable && val && typeof val === "object") {
              if (val.targetId === "PAmodern_transcript_view") {
                if (o[key].targetId === "PAmodern_transcript_view") {
                  o[key].targetId = "engagement-panel-searchable-transcript";
                }
              } else if (val.tag === "PAmodern_transcript_view") {
                if (o[key].tag === "PAmodern_transcript_view" && parents.includes("showEngagementPanelEndpoint")) {
                  o[key].tag = "engagement-panel-searchable-transcript";
                }
              } else {
                if (!ow.has(val)) loopSet(val, [...parents, key]);
              }
            }
          }
        };

        new MutationObserver(() => {
          for (const e of collection) {
            if ((e.className || "").includes("-transcript-")) {
              const cnt = insp(e);
              const command = (cnt.data || 0).command;
              if (command && !ow.has(command)) {
                loopSet(command, []);
              }
            }
          }
        }).observe(document, { subtree: true, childList: true });
      }

      FIX_TRANSCRIPT_SEGMENTS && !isChatRoomURL && whenCEDefined('yt-formatted-string').then(async () => {

        let dummy;
        let cProto;
        dummy = document.createElement('yt-formatted-string');
        cProto = insp(dummy).constructor.prototype;

        if (!cProto || typeof cProto.setNodeStyle_ !== 'function' || cProto.setNodeStyle17_ || cProto.setNodeStyle_.length !== 2) {
          console.log('FIX_TRANSCRIPT_SEGMENTS(2) NG');
          return;
        }

        cProto.setNodeStyle17_ = cProto.setNodeStyle_;
        cProto.setNodeStyle_ = function (a, b) {
          if (b instanceof HTMLElement_ && typeof (a || 0) === 'object') b.classList.toggle('yt-formatted-string-block-line', !!a.blockLine);
          return this.setNodeStyle17_(a, b);
        }

        console.log('FIX_TRANSCRIPT_SEGMENTS(2) OK');
      });

    });

  });




  if (isMainWindow) {

    console.groupCollapsed(
      "%cYouTube JS Engine Tamer",
      "background-color: #EDE43B ; color: #000 ; font-weight: bold ; padding: 4px ;"
    );



    console.log("Script is loaded.");
    console.log("This script changes the core mechanisms of the YouTube JS engine.");

    console.log("This script is experimental and subject to further changes.");

    console.log("This might boost your YouTube performance.");

    console.log("CAUTION: This might break your YouTube.");


    if (prepareLogs.length >= 1) {
      console.log(" =========================================================================== ");

      for (const msg of prepareLogs) {
        console.log(msg)
      }

      console.log(" =========================================================================== ");
    }

    console.groupEnd();

  }



})();
