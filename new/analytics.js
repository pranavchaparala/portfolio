/* The same Google Analytics and Umami properties as the current site. Only on the real
   domain, so local previews are never counted. */
if (/(^|\.)pranavchaparala\.com$/.test(location.hostname)) {
  const add = (src, attrs = {}) => document.head.append(Object.assign(document.createElement('script'), { src, async: true }, attrs));
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', 'G-ZQ1FRLB07W');
  add('https://www.googletagmanager.com/gtag/js?id=G-ZQ1FRLB07W');
  const umami = document.createElement('script');
  umami.defer = true;
  umami.src = 'https://cloud.umami.is/script.js';
  umami.dataset.websiteId = 'ac456770-c586-452f-afe2-117426e32d21';
  document.head.append(umami);
}
