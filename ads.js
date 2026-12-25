/* 애드센스 광고 자리. 게시자 ID와 광고 단위는 https://ohhyeongeun.github.io/ 와 같은 것을 씁니다.
   슬롯을 비워 두면 그 자리는 숨습니다. 내장 앱 실행 화면(#app/…)에는 광고 자리를 두지 않습니다. */
(function () {
  "use strict";
  const CLIENT = "ca-pub-3962674534015999";
  const SLOTS = { home: "6596248109", guide: "6596248109" };

  // [너비, 높이] 넓은 것부터
  const SIZES = [[728, 90], [336, 280], [300, 250], [250, 250]];

  function fill(box) {
    const id = SLOTS[box.dataset.adPlace];
    if (!id || box.childElementCount) return;
    const label = document.createElement("p");
    label.className = "ad-label";
    label.textContent = "광고";
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    // 자동 크기(data-ad-format="auto")는 바깥 틀의 높이까지 바꿔 화면이 깨지므로, 자리 너비에 맞는 크기를 직접 정합니다.
    const [w, h] = SIZES.find(([min]) => min <= box.clientWidth) || SIZES[SIZES.length - 1];
    ins.style.cssText = `display:inline-block;width:${w}px;height:${h}px`;
    ins.dataset.adClient = CLIENT;
    ins.dataset.adSlot = id;
    box.append(label, ins);
    // 광고가 없거나 막혔으면 빈 칸을 남기지 않습니다.
    const update = (timedOut) => {
      const status = ins.dataset.adStatus;
      // 광고 차단 프로그램은 주소 없는 가짜 틀을 넣고 "filled"라고 표시합니다. 진짜 광고 틀에는 https 주소가 있습니다.
      const fake = status === "filled" && !ins.querySelector('iframe[src^="https:"]');
      const blocked = timedOut === true && !ins.dataset.adsbygoogleStatus;
      box.classList.toggle("is-empty", status === "unfilled" || fake || blocked);
    };
    new MutationObserver(update).observe(ins, {
      attributes: true, childList: true, subtree: true,
      attributeFilter: ["data-ad-status", "data-adsbygoogle-status", "src"],
    });
    setTimeout(update, 8000, true);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (_) {
      box.hidden = true;
    }
  }

  // 숨은 화면에서는 너비가 0이라 광고가 실패합니다. 자리가 화면에 가까워질 때 한 번만 요청합니다.
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || !entry.boundingClientRect.width) return;
      seen.unobserve(entry.target);
      fill(entry.target);
    });
  }, { rootMargin: "300px" });
  document.querySelectorAll("[data-ad-place]").forEach((box) => seen.observe(box));
})();
