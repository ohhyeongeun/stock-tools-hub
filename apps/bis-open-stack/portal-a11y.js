(() => {
  const flowSelect = document.getElementById('portal-flow');
  const syncFlowDesc = () => {
    if (!flowSelect) return;
    const descId = `portal-flow-desc-${flowSelect.value}`;
    if (document.getElementById(descId)) {
      flowSelect.setAttribute('aria-describedby', descId);
    }
  };
  if (flowSelect) {
    flowSelect.addEventListener('change', syncFlowDesc);
    syncFlowDesc();
  }
})();
