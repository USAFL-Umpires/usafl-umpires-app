/* The Hub's own illustrated icons. One recipe for all of them: a 96 grid, a 6px round line, a see-through
   body, a lit lower edge, a slight tilt, and a single detail in orange. Colours come from the card (hub.css, .art).
   body: closed shapes that get the glass fill and the line. line: extra strokes. hot: the orange detail. dot: filled orange. */
(() => {
  const A = {
    whistle: { tilt: -10, body: "M38 36H80a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H59.2A22 22 0 1 1 38 36Z", hot: "M46 58a8 8 0 1 1-16 0a8 8 0 1 1 16 0M38 13v9M20 18l4 8M56 18l-4 8" },
    footy: { tilt: -24, body: "M11 48C22 19 74 19 85 48C74 77 22 77 11 48Z", hot: "M32 42H64M39 36v12M48 36v12M57 36v12" },
    boundary: { tilt: -8, body: "M24 37C33 14 71 14 80 37C71 60 33 60 24 37Z", line: "M40 33H64M47 28v10M57 28v10", hot: "M12 82Q48 66 84 82" },
    flags: { tilt: 0, body: "M62 16L84 28L72 52L50 40ZM34 16L12 28L24 52L46 40Z", line: "M62 16L25 84M34 16L71 84", hot: "M62 16L84 28L72 52L50 40Z" },
    medal: { tilt: -8, body: "M33 55L27 85L48 75L69 85L63 55M71 36a23 23 0 1 1-46 0a23 23 0 1 1 46 0Z", hot: "M48 25L51.5 32.4L59.4 33.4L53.6 39L55 47L48 43.2L41 47L42.4 39L36.6 33.4L44.5 32.4Z", fine: 1 },
    calendar: { tilt: -8, body: "M27 20H69a11 11 0 0 1 11 11V69a11 11 0 0 1-11 11H27a11 11 0 0 1-11-11V31a11 11 0 0 1 11-11Z", line: "M16 41H80M34 12V27M62 12V27M32 55h6", hot: "M55 55h10v10h-10Z" },
    passport: { tilt: 8, body: "M31 11H65a10 10 0 0 1 10 10V75a10 10 0 0 1-10 10H31a10 10 0 0 1-10-10V21a10 10 0 0 1 10-10Z", line: "M38 70H58", hot: "M64 41a16 16 0 1 1-32 0a16 16 0 1 1 32 0M33 41H63M48 25C40 34 40 48 48 57C56 48 56 34 48 25", fine: 1 },
    suitcase: { tilt: -8, body: "M24 31H72a11 11 0 0 1 11 11V69a11 11 0 0 1-11 11H24a11 11 0 0 1-11-11V42a11 11 0 0 1 11-11Z", line: "M35 31V23a8 8 0 0 1 8-8H53a8 8 0 0 1 8 8V31", hot: "M31 32V79M65 32V79" },
    plane: { tilt: 45, body: "M48 9C53 9 55 16 55 22V36L85 54V64L55 57V72L64 79V86L48 82L32 86V79L41 72V57L11 64V54L41 36V22C41 16 43 9 48 9Z", hot: "M48 24V34" },
    bed: { tilt: -6, body: "M14 45H70a12 12 0 0 1 12 12V66H14Z", line: "M14 24V78M82 66V78", hot: "M27 33h12a6 6 0 0 1 6 6v6H21v-6a6 6 0 0 1 6-6Z" },
    list: { tilt: 8, body: "M30 17H66a10 10 0 0 1 10 10V75a10 10 0 0 1-10 10H30a10 10 0 0 1-10-10V27a10 10 0 0 1 10-10ZM42 10H54a5 5 0 0 1 5 5V20a5 5 0 0 1-5 5H42a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5Z", line: "M58 46H62M58 66H62", hot: "M33 46l5 5l9-10M33 66l5 5l9-10" },
    shield: { tilt: -6, body: "M48 11C57 18 68 21 80 21V45C80 65 67 78 48 86C29 78 16 65 16 45V21C28 21 39 18 48 11Z", hot: "M48 34V60M35 47H61" },
    chat: { tilt: -8, body: "M26 17H70a12 12 0 0 1 12 12V53a12 12 0 0 1-12 12H47L29 81V65H26a12 12 0 0 1-12-12V29a12 12 0 0 1 12-12Z", dot: [[33, 41], [48, 41], [63, 41]] },
    papers: { tilt: 8, body: "M32 11H55L76 32V75a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V21a10 10 0 0 1 10-10Z", line: "M55 12V32H75", hot: "M36 59l8 8l16-17" },
    person: { tilt: -8, body: "M24 18H72a11 11 0 0 1 11 11V67a11 11 0 0 1-11 11H24a11 11 0 0 1-11-11V29a11 11 0 0 1 11-11Z", line: "M60 42H69M60 55H69", hot: "M44 38a7 7 0 1 1-14 0a7 7 0 1 1 14 0M26 62a11 11 0 0 1 22 0" },
  };
  window.HUB_ART = (name, cls = "") => {
    const a = A[name], strokes = a.body + (a.line || ""), dots = (a.dot || []).map((d) => `<circle cx="${d[0]}" cy="${d[1]}" r="4.5"/>`).join("");
    return `<svg class="art ${cls}" viewBox="0 0 96 96" aria-hidden="true"><g${a.tilt ? ` transform="rotate(${a.tilt} 48 48)"` : ""}><path class="edge" d="${strokes + (a.hot || "")}"/><path class="glass" d="${a.body}"/><path class="ln" d="${strokes}"/>${a.hot ? `<path class="hot${a.fine ? " fine" : ""}" d="${a.hot}"/>` : ""}${dots}</g></svg>`;
  };
  window.HUB_ART.names = Object.keys(A);
})();
