export const DIRECTION_STORAGE_KEY = "docnyx-direction";

/**
 * Sets direction before first paint for returning visitors, avoiding a flash of
 * the wrong reading direction. Kept tiny and dependency-free.
 */
export const DIRECTION_SCRIPT = `(function(){try{var d=localStorage.getItem('${DIRECTION_STORAGE_KEY}');if(d==='rtl'){var r=document.documentElement;r.setAttribute('dir','rtl');r.setAttribute('lang','ar');}}catch(e){}})();`;
