// chatbot.js — reads live DAX values, calls Claude API
(function () {

  // ✅ FIX 1: Renamed to 'supplyData' to avoid conflict with API response variable
  const supplyData = window.SUPPLY_DATA || {};

  // ✅ FIX 2: System prompt now uses supplyData (not data)
  const SYSTEM = `You are a supply chain analyst AI embedded in a Power BI dashboard.
Current dashboard data (filtered to user's current selection):
- On-time delivery rate: ${supplyData.onTimeDelivery}
- Quality pass rate: ${supplyData.qualityPassRate}
- Avg lead time: ${supplyData.avgLeadDays} days
- Avg downtime: ${supplyData.avgDowntime} minutes
- Total orders: ${supplyData.totalOrders}
Answer concisely with specific numbers from this data. If data shows '--' or is missing, say the data is not available for the current filter.`;

  // Inject chatbot UI into the root div
  const root = document.getElementById('chatbot-root');
  if (!root) return;

  root.innerHTML = `
    <div id="msgs" style="
      height:220px;
      overflow-y:auto;
      padding:10px;
      display:flex;
      flex-direction:column;
      gap:6px;
      font-size:12px;
      font-family:sans-serif;
      background:#fafafa;
      border:1px solid #e5e5e5;
      border-radius:8px;
    "></div>
    <div style="display:flex;gap:6px;margin-top:8px;">
      <input id="qin"
        placeholder="Ask about your supply chain..."
        style="flex:1;padding:7px 10px;border:1px solid #ddd;border-radius:6px;font-size:12px;outline:none;"
        onkeydown="if(event.key==='Enter') window._askClaude()"
      >
      <button onclick="window._askClaude()"
        style="padding:7px 14px;background:#1D9E75;color:#fff;
        border:none;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;">
        Ask
      </button>
    </div>`;

  let history = [];

  window._askClaude = async function () {
    const inp = document.getElementById('qin');
    const q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    inp.disabled = true;

    addMsg(q, 'user');
    const loadingEl = addMsg('Analyzing...', 'bot');

    history.push({ role: 'user', content: q });

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // ✅ FIX 3: Added required anthropic-version header
          'anthropic-version': '2023-06-01',
          // ✅ NOTE: In production Power BI, this key comes from your backend proxy
          // Never expose a real API key in client-side JS in production
          'x-api-key': 'YOUR_API_KEY_HERE'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 500,
          system: SYSTEM,
          messages: history
        })
      });

      // ✅ FIX 4: Renamed response variable to 'apiData' — no conflict with supplyData
      const apiData = await res.json();
      const reply = apiData.content?.[0]?.text || 'No response received.';
      history.push({ role: 'assistant', content: reply });
      loadingEl.textContent = reply;

    } catch (err) {
      loadingEl.textContent = 'Error contacting Claude. Check console.';
      console.error('Claude API error:', err);
    }

    inp.disabled = false;
    inp.focus();
  };

  function addMsg(text, role) {
    const msgs = document.getElementById('msgs');
    const d = document.createElement('div');
    d.style.cssText = `
      padding:7px 10px;
      border-radius:8px;
      max-width:85%;
      word-wrap:break-word;
      line-height:1.4;
      background:${role === 'user' ? '#1D9E75' : '#ffffff'};
      color:${role === 'user' ? '#fff' : '#333'};
      align-self:${role === 'user' ? 'flex-end' : 'flex-start'};
      border:${role === 'bot' ? '1px solid #e5e5e5' : 'none'};
    `;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

})();