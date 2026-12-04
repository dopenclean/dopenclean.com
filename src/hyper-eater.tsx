export const ledgerArt = ['chart'].map(name =>
  `${import.meta.env.BASE_URL}projects/hyper-eater/${name}.webp`)

const languages = [
  ['Python',54.9,'#ce8317'], ['TypeScript',38.5,'#247bb8'], ['CSS',4.3,'#9759be'],
  ['SQL',2.2,'#158b79'], ['JavaScript',.1,'#e55c45'],
] as const

export function HyperEaterLedger() {
  return <div className="he-ledger">
    <p><strong>What is it?</strong> A 24/7 autonomous trading bot on Hyperliquid. It tracks 21 markets and handles each trade from entry to exit.</p>
    <section className="he-desk" aria-label="Hyper Eater trading desk">
      <h2>Inside the trading desk</h2>
      <dl className="he-strip">
        <div><dt>Open positions</dt><dd>1</dd></div><div><dt>Status</dt><dd className="he-gain">Live</dd></div>
        <div><dt>Asset</dt><dd>XPL</dd></div><div><dt>Balance</dt><dd>$819.50</dd></div>
        <div><dt>Live P&amp;L</dt><dd className="he-gain">+$64.10</dd></div>
      </dl>
      <div className="he-workspace">
        <figure className="he-chart"><figcaption>XPLUSD Â· 1h Â· Hyperliquid</figcaption>
          <div className="he-market">Mark <b className="he-entry">0.046515</b><span>24h change <b className="he-gain">+3.14%</b></span></div>
          <img src={ledgerArt[0]} width="1215" height="500" alt="XPL hourly candlesticks falling sharply on the 27th, then trading sideways through the 29th."/>
        </figure>
        <section className="he-position"><h3>Positions</h3><div><strong>XPL <em>Short</em></strong><b className="he-gain">+$64.10</b></div>
          <dl><dt>Entry</dt><dd>$0.0675</dd><dt>Stop</dt><dd>$0.0542</dd><dt>Size</dt><dd>$210</dd></dl>
          <footer>Step 3/7 Â· Stop locked at +2R</footer>
        </section>
      </div>
      <p>As the price fell, the bot moved its stop down to protect part of the gain.</p>
    </section>
    <section className="he-stack"><h2>Tech stacks</h2>
      <div className="he-language-bar" aria-hidden="true">{languages.map(([name,share,color])=><i key={name} style={{width:share+'%',background:color}}/>)}</div>
      <ul>{languages.map(([name,share,color])=><li key={name}><i style={{background:color}}/>{name} {share}%</li>)}</ul>
    </section>
  </div>
}
