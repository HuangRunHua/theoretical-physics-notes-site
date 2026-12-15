/* DocC keeps TeX in code voice; this extension typesets it after every SPA navigation. */
(() => {
  let pending;
  let queue = Promise.resolve();
  let previous = [];
  const contentSizeObserver = new ResizeObserver(() => requestAnimationFrame(fitInlineMath));

  function fitInlineMath() {
    for (const element of document.querySelectorAll('.physics-math-inline')) {
      const math = element.querySelector('mjx-container');
      const paragraph = element.closest('p, li, .content');
      if (!math || !paragraph?.clientWidth) continue;
      element.classList.toggle('physics-math-wide', math.getBoundingClientRect().width > paragraph.clientWidth + 1);
    }
  }

  function makeMath(source, display) {
    const container = document.createElement(display ? 'div' : 'span');
    container.className = display ? 'physics-math-display' : 'physics-math-inline';
    container.dataset.latex = source.slice(2, -2).trim();
    container.append(document.createTextNode(source));
    if (display) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'physics-copy-math';
      button.textContent = '复制 LaTeX';
      button.setAttribute('aria-label', '复制此公式的 LaTeX 源码');
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(container.dataset.latex);
          button.textContent = '已复制';
          setTimeout(() => { button.textContent = '复制 LaTeX'; }, 1500);
        } catch (error) {
          button.textContent = '复制失败';
          console.error('Could not copy formula', error);
        }
      });
      container.append(button);
    }
    return container;
  }

  function linkOriginalDiagrams() {
    for (const img of document.querySelectorAll('.content img[src*="/mechanics-ch"], .content img[src*="/statistical-ch"]')) {
      if (img.closest('a')) continue;
      const picture = img.closest('picture') || img;
      const link = document.createElement('a');
      link.className = 'physics-diagram-link';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', '在新标签页查看原尺寸图片：' + img.alt);
      link.title = '查看原尺寸图片';
      const update = () => { link.href = img.currentSrc || img.src; };
      update();
      img.addEventListener('load', update);
      picture.replaceWith(link);
      link.append(picture);
    }
  }

  async function render() {
    if (!window.MathJax?.startup?.promise) return;
    await MathJax.startup.promise;
    const detached = previous.filter(element => !element.isConnected);
    if (detached.length) MathJax.typesetClear(detached);
    const fresh = [];
    for (const listing of document.querySelectorAll('.content .code-listing')) {
      const pre = listing.querySelector('pre');
      const source = pre?.textContent.trim();
      if (!source?.startsWith('\\[') || !source.endsWith('\\]')) continue;
      const element = makeMath(source, true);
      listing.replaceWith(element);
      fresh.push(element);
    }
    // DocC stores article headings as plain text, including code markers.
    // Render the protected TeX there without replacing native anchor controls.
    for (const heading of document.querySelectorAll('.content h2, .content h3, .content h4, .content h5')) {
      const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walker.nextNode()) {
        const text = walker.currentNode;
        if (!text.parentElement.closest('.physics-math-inline, svg, [aria-hidden="true"]') && text.textContent.includes('`\\(')) texts.push(text);
      }
      for (const text of texts) {
        const fragment = document.createDocumentFragment();
        let position = 0;
        for (const match of text.textContent.matchAll(/`(\\\([\s\S]*?\\\))`/g)) {
          fragment.append(document.createTextNode(text.textContent.slice(position, match.index)));
          const element = makeMath(match[1], false);
          fragment.append(element);
          fresh.push(element);
          position = match.index + match[0].length;
        }
        if (position) {
          fragment.append(document.createTextNode(text.textContent.slice(position)));
          text.replaceWith(fragment);
        }
      }
    }
    for (const code of document.querySelectorAll('.content code')) {
      const source = code.textContent.trim();
      if (!source.startsWith('\\(') || !source.endsWith('\\)')) continue;
      const element = makeMath(source, false);
      code.replaceWith(element);
      fresh.push(element);
    }
    if (fresh.length) {
      await MathJax.typesetPromise(fresh);
      for (const element of fresh) {
        if (element.querySelector('[data-mjx-error]')) {
          console.error('Formula rendering failed:', element.dataset.latex);
        }
      }
    }
    fitInlineMath();
    linkOriginalDiagrams();
    contentSizeObserver.disconnect();
    for (const content of document.querySelectorAll('.content')) {
      if (content.querySelector('.physics-math-inline')) contentSizeObserver.observe(content);
    }
    previous = [...document.querySelectorAll('.physics-math-inline, .physics-math-display')];
    document.documentElement.dataset.physicsMath = 'ready';
  }

  function schedule() {
    clearTimeout(pending);
    pending = setTimeout(() => {
      queue = queue.then(render).catch(error => {
        document.documentElement.dataset.physicsMath = 'error';
        console.error('Physics math extension failed:', error);
      });
    }, 40);
  }

  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
