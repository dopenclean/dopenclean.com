export function KdsChargeArt() {
  return <g className="kds-charge-art">
    <g className="kds-eyes">
      {[[255,185],[336,171]].map(([x,y],i)=><g key={x} transform={`translate(${x} ${y}) rotate(-15) scale(${i?-1:1} 1)`}>
        <ellipse rx="22" ry="30" fill="#fdfdfd"/>
        <path d="M-22-15Q-3-10 20 1Q14 22-2 21Q-17 18-22-15Z" fill="#072248"/>
        <path className="kds-iris" d="M-17-7Q-1-3 15 2Q9 18-2 16Q-12 14-17-7Z" fill="#48ccff"/>
        <path d="M-10-5Q-12 11-1 13Q7 13 9 2Q4 12-1 9Q-6 9-6-3Z" fill="#f3ffff"/>
        <path d="M-29-17Q-5-13 22 1L17 4Q-6-6-29-17Z" fill="#142d47"/>
        <path d="M-15-7Q-2-4 12 1" stroke="#cfffff" strokeWidth="3" fill="none"/>
      </g>)}
    </g>
    <path d="M281 216Q298 222 314 208Q310 235 294 235Q285 232 281 216Z" fill="#182639" stroke="#101117" strokeWidth="3" strokeLinejoin="round"/>
    <g className="kds-current" fill="#38cbff">
      <path d="M117 317Q123 268 155 241L145 251L150 207Q137 239 128 246L134 231Q111 253 118 279L108 271Z M389 247L407 218Q408 195 397 178L416 193L401 143Q430 190 421 213L416 202Q420 228 389 247Z"/>
      <path d="M165 131Q157 99 182 75L167 80Q186 45 230 40L214 47L264 37Q236 50 206 55L213 48Q184 61 179 83L186 82Z M408 343Q436 365 422 399L432 390Q430 421 396 445L410 421L401 425Q424 391 408 343Z"/>
    </g>
  </g>
}
