function isoParts(active = lab.scope.enabled && lab.fault !== "dhcp") {
  const keys = Array.from({ length: 4 }, (_, r) =>
    Array.from(
      { length: 10 },
      (_, i) =>
        '<rect x="' +
        (5 + i * 8) +
        '" y="' +
        (5 + r * 6) +
        '" width="6" height="4" rx="1" fill="#403660"/>',
    ).join(""),
  ).join("");
  const bays = Array.from(
    { length: 4 },
    (_, j) =>
      '<g transform="translate(0 ' +
      j * 20 +
      ')"><rect x="6" y="6" width="66" height="17" rx="3" fill="#211d3a"/><path d="M12 12h29m-29 5h29" stroke="#696187" stroke-width="2"/><circle cx="63" cy="14" r="2.5" fill="' +
      (active ? "#b9ef54" : "#ff8761") +
      '"/></g>',
  ).join("");
  return { keys, bays };
}
function isoDefs() {
  return ` <defs>
 <pattern id="iso" width="60" height="30" patternUnits="userSpaceOnUse"><path d="M0 15 30 0 60 15 30 30Z" fill="none" stroke="var(--dot)" stroke-width=".8"/></pattern>
 <linearGradient id="lid" x2=".9" y2=".7"><stop stop-color="#e6e2ff"/><stop offset="1" stop-color="#9481d8"/></linearGradient>
 <linearGradient id="screenBG" x2="1" y2="1"><stop stop-color="#443575"/><stop offset="1" stop-color="#16142d"/></linearGradient>
 <filter id="shadow" x="-40%" y="-70%" width="180%" height="240%"><feGaussianBlur stdDeviation="6"/></filter></defs>
 <rect width="100%" height="100%" fill="var(--grid)"/><rect width="100%" height="100%" fill="url(#iso)" opacity=".68"/>
`;
}
function isoLaptop(keys) {
  return ` <path d="M35 218v7l69 36 94-47v-8Z" fill="#7666ac" stroke="#48387c"/>
 <g transform="matrix(1 -.5 1 .5 35 218)"><rect width="94" height="69" rx="4" fill="url(#lid)"/>${keys}<rect x="28" y="37" width="36" height="22" rx="2" fill="#a8a0dc" stroke="#695e99"/></g>
 <g transform="matrix(1 -.5 .07 1 30 143)">
 <rect x="-4" y="-3" width="99" height="79" rx="5" fill="#a392df"/><rect width="95" height="75" rx="4" fill="#574983"/>
 <rect x="4" y="4" width="87" height="67" rx="2" fill="url(#screenBG)"/>
 <path d="M15 17l7 5-7 5M28 27h12" stroke="#c8f568" stroke-width="3" fill="none"/>
 <path d="M15 38h60m-60 8h34m-34 8h48" stroke="#b4a0fc" stroke-width="3"/>
 </g>`;
}
function isoServer(bays) {
  return ` <path d="M486 105l67-33 78 39-67 33Z" fill="url(#lid)"/>
 <path d="M564 144l67-33v101l-67 34Z" fill="#564583"/>
 <g transform="matrix(1 .5 0 1 486 105)"><rect width="78" height="102" fill="#8976c5"/>${bays}<path d="M8 92h28" stroke="#4d407a" stroke-width="4"/></g>
 <g transform="matrix(1 -.5 0 1 564 144)"><path d="M14 25h40m-40 7h40m-40 7h40m-40 7h40" stroke="#382d5c" stroke-width="3"/></g>
`;
}
function isoSwitch() {
  return `<path d="M267 121l43-22 68 34-44 22Z" fill="url(#lid)"/><path d="M267 121v17l67 34v-17Z" fill="#8977c6"/><path d="M334 155l44-22v17l-44 22Z" fill="#564583"/><path d="M273 132l55 28" stroke="#201b35" stroke-width="8" stroke-dasharray="7 3"/><path d="M296 120l25 12m-4-13 24 12" stroke="white" stroke-width="3"/>`;
}
function packetCube(tone, path, seconds) {
  return `<g pointer-events="none" opacity="0"><animate attributeName="opacity" begin="indefinite" dur="${seconds}s" values="1;1;0" keyTimes="0;.89;1" fill="freeze"/><circle r="23" fill="${tone}" opacity=".18"/><path d="M-13 -6 0 -13 13 -6 0 1Z" fill="${tone}"/><path d="M-13 -6 0 1v14l-13-7Z" fill="${tone}"/><path d="M13 -6 0 1v14l13-7Z" fill="${tone}" opacity=".8"/><path d="M-13 -6 0 1 13 -6M0 1V15" stroke="var(--panel)" stroke-width="1.8" fill="none"/><animateMotion begin="indefinite" dur="${seconds}s" path="${path}" fill="freeze"/></g>`;
}
function isoRouter() {
  return `<path d="M-49 -12v25a49 23 0 0 0 98 0v-25" fill="#50427d"/><ellipse cy="-12" rx="49" ry="24" fill="url(#lid)" stroke="#cabaff"/><path d="M-30 -15l16-8m-6 0h6v4m44 10-16 8m6 0h-6v-4M11-16l15-8m-7 0h7v4M-11-8l-15 8m7 0h-7v-4" stroke="#332856" stroke-width="3" fill="none"/><path d="M-27 18v7m8-5v7m8-6v7" stroke="#b9ef54" stroke-width="4"/><path d="M5 25l26-5" stroke="#211c38" stroke-width="6" stroke-dasharray="5 2"/>`;
}
function printerArt() {
  return `<path d="M-50 -10l44-22 56 28-43 22Z" fill="url(#lid)"/><path d="M-50-10v32l57 28V18Z" fill="#8471bb"/><path d="M7 18l43-22v32L7 50Z" fill="#4c4278"/><path d="M-28-18v-35l48 24v35Z" fill="#eeeeff"/><path d="M-21-40l30 15m-30-6 20 10" stroke="#8477ba" stroke-width="3"/><path d="M-43 8l44 22" stroke="#25203d" stroke-width="9"/><path d="M-40 10l38 19-18 10-38-19Z" fill="#d8d4ed"/><circle cx="39" cy="10" r="3" fill="#b9ef54"/>`;
}
function packetCaption(f, tone) {
  const request = f.path[0] === "pc";
  let heading, detail;
  switch (f.proto) {
    case "ARP":
      heading = request ? "ARP · Broadcast" : "ARP · Resposta";
      detail = request ? f.info : f.from;
      break;
    case "DNS":
      heading = request ? "DNS · Consulta A" : "DNS · Resposta";
      detail = f.info.replace(/^Consulta A · /, "");
      break;
    case "ICMP":
      heading = "ICMP · " + f.info;
      detail = (f.seq ? "Seq " + f.seq + "  ·  " : "") + "TTL " + f.ttl;
      break;
    default:
      heading = f.proto + " · " + f.info;
      detail = f.ports + "  ·  TTL " + f.ttl;
  }
  // A consulta DNS pode incluir texto digitado no terminal.
  const value = (detail.length > 25 ? detail.slice(0, 24) + "…" : detail)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;");
  return `<g id="hop" pointer-events="none" transform="translate(30 285)"><text style="font-size:12px;letter-spacing:1px;fill:${tone}"></text><text y="22" style="font-size:16px"></text></g><g pointer-events="none" transform="translate(36 14)">
    <rect y="4" width="264" height="66" rx="11" fill="#190e46" opacity=".08"/>
    <rect width="264" height="66" rx="11" fill="var(--panel)" stroke="${tone}" stroke-width="1.5"/>
    <circle cx="19" cy="20" r="8" fill="${tone}" opacity=".17"/>
    <circle cx="19" cy="20" r="4.5" fill="${tone}"/>
    <text x="35" y="26" style="fill:${tone};font-size:17px;font-weight:700">${heading}</text>
    <text x="15" y="52" style="font:15px Consolas,monospace">${value}</text>
  </g>`;
}

// A ponta da linha usa as mesmas distâncias cumulativas que o animateMotion
// do pacote. Assim o ponteiro acompanha inclusive a curva no switch.
function routeOverlay(points, tone, seconds) {
  const distances = [0];
  let html = "";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    distances.push(distances[i - 1] + length);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    html += `<g transform="translate(${a.x} ${a.y}) rotate(${angle})">
      <path d="M0 0H${length}" stroke="${tone}" stroke-width="10" opacity=".13"/>
      <path d="M0 0H${length}" stroke="${tone}" stroke-width="3.5" stroke-dasharray="9 5">
        <animate attributeName="stroke-dashoffset" from="0" to="-70" begin="indefinite" dur="${seconds}s" fill="freeze"/>
      </path>
      <path transform="translate(${length / 2} 0)" d="M-9 -8 9 0 -9 8 -5 0Z" fill="${tone}" stroke="var(--grid)" stroke-width="1.5"/>
    </g>`;
  }
  const times = distances.map((d) => d / distances.at(-1)).join(";");
  const values = points
    .map(({ x, y }) =>
      points.length === 2 && points.some((n) => n.id === "srv")
        ? `M270 80 L310 180 L${x} ${y}`
        : `M200 80 L${x} ${y}`,
    )
    .join(";");
  return `<g pointer-events="none">${html}
    <path fill="none" stroke="${tone}" stroke-width="1.5" opacity=".75" stroke-dasharray="3 4">
      <animate attributeName="d" values="${values}" keyTimes="${times}" begin="indefinite" dur="${seconds}s" fill="freeze"/>
    </path>
  </g>`;
}

function networkScene(svg, nodes, links, f) {
  const { keys, bays } = isoParts(true);
  const map = new Map(nodes.map((n) => [n.id, n]));
  const guided = f && svg.id === "scene";
  const seconds = f?.series ? 1 : 1.5;
  const tone = guided
    ? protocolColor(f)
    : f?.reply === false || (f?.reply === undefined && f?.path[0] === "pc")
      ? "var(--lime)"
      : "var(--vio)";
  const path = (ids) =>
    "M" + ids.map((id) => [map.get(id).x, map.get(id).y]).join(" L");
  let html = isoDefs();
  for (const [a, b] of links) {
    if (!map.has(a) || !map.has(b)) continue;
    const lit = f?.path.some(
      (id, i) =>
        i &&
        ((id === a && f.path[i - 1] === b) ||
          (id === b && f.path[i - 1] === a)),
    );
    html +=
      '<path stroke="var(--dot)" stroke-width="7" d="' +
      path([a, b]) +
      '"/><path stroke="' +
      (lit ? tone : "var(--muted)") +
      '" stroke-dasharray="7 4" stroke-width="2" d="' +
      path([a, b]) +
      '"/>';
  }
  if (guided)
    html += routeOverlay(
      f.path.map((id) => map.get(id)),
      tone,
      seconds,
    );
  for (const n of nodes) {
    const art = {
      pc:
        '<g transform="scale(.64) translate(-113 -181)">' +
        isoLaptop(keys) +
        "</g>",
      sw: '<g transform="translate(-322 -136)">' + isoSwitch() + "</g>",
      gw: isoRouter(),
      printer: printerArt(),
      srv:
        '<g transform="scale(.57) translate(-558 -165)">' +
        isoServer(bays) +
        "</g>",
      dns:
        '<g transform="scale(.57) translate(-558 -165)">' +
        isoServer(isoParts().bays) +
        "</g>",
    }[n.type];
    const y = n.type === "sw" ? 49 : 67;
    if (guided && f.path.includes(n.id)) {
      html += `<g transform="translate(${n.x} ${n.y + y - 36})" pointer-events="none">
        <ellipse rx="64" ry="22" fill="${tone}" fill-opacity=".13" stroke="${tone}" stroke-width="2"/>
        <ellipse rx="64" ry="22" fill="none" stroke="${tone}" stroke-width="2" opacity="0">
          <animateTransform attributeName="transform" type="scale" begin="indefinite" dur="${seconds}s" from=".96" to="1.23"/>
          <animate attributeName="opacity" begin="indefinite" dur="${seconds}s" values=".8;.35;0"/>
        </ellipse>
      </g>`;
    }
    html +=
      '<g transform="translate(' +
      n.x +
      " " +
      n.y +
      ')" data-node="' +
      n.id +
      '" style="cursor:pointer" text-anchor="middle"><ellipse filter="url(#shadow)" cy="' +
      (y - 22) +
      '" rx="45" ry="11" fill="#180f38" opacity=".44"/>' +
      art +
      '<text y="' +
      y +
      '">' +
      n.name +
      '</text><text class="ip" y="' +
      (y + 18) +
      '">' +
      n.ip +
      "</text></g>";
  }
  if (f)
    html += packetCube(
      tone,
      path(f.path),
      guided ? seconds : (f.series ? 1 : 2) / speed,
    );
  if (guided) html += packetCaption(f, tone);
  // A bancada pode continuar no DOM oculta. Cada SVG deve resolver seus próprios recursos.
  svg.innerHTML = html.replace(
    /(id="|url\(#)(iso|lid|screenBG|shadow)\b/g,
    (_, prefix, id) => prefix + svg.id + "-" + id,
  );
  startPacket(svg);
}
function startPacket(svg) {
  svg
    .querySelectorAll('[begin="indefinite"]')
    .forEach((el) => el.beginElement());
}
