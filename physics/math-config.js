/* Loaded before the local MathJax bundle; all fonts are served with the site. */
window.MathJax = {
  tex: {
    inlineMath: [['\\(', '\\)']],
    displayMath: [['\\[', '\\]']],
    tags: 'none',
    // Match the operator declared in classical-field/note.tex.
    macros: { arcsinh: '\\operatorname{arcsinh}', bm: ['\\boldsymbol{#1}', 1] },
  },
  chtml: {
    fontURL: new URL('vendor/mathjax/output/chtml/fonts/woff-v2', document.currentScript.src).href,
  },
  options: { enableMenu: false },
  startup: { typeset: false },
};
