/* Edit, Don't Imitate: interactive figures. Data: data.js (window.D), generated from the paper. */
(function(){
"use strict";
var D = window.D, NS = "http://www.w3.org/2000/svg";
var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var $ = function(id){ return document.getElementById(id); };
var fmt = function(x,d){ return (x==null || isNaN(x)) ? "n/a" : Number(x).toFixed(d==null?3:d); };
var sgn = function(x,d){ return (x>=0?"+":"\u2212") + fmt(Math.abs(x),d); };
var escH = function(t){ return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); };
var escTok = function(t){ return escH(JSON.stringify(String(t)).slice(1,-1)); };

function el(t,a,txt){
  var n = document.createElementNS(NS,t);
  for (var k in a) if (a[k]!=null) n.setAttribute(k,a[k]);
  if (txt!=null) n.textContent = txt;
  return n;
}
function clear(n){ while(n && n.firstChild) n.removeChild(n.firstChild); }
function tag(t,cls,txt){
  var n=document.createElement(t); if(cls) n.className=cls;
  if(txt!=null) n.textContent=txt; return n;
}
function css(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
function typeset(node){
  var MJ = window.MathJax;
  if (MJ && MJ.typesetPromise){
    if (MJ.typesetClear) MJ.typesetClear([node]);
    MJ.typesetPromise([node]).catch(function(){});
  }   /* otherwise MathJax has not started yet; its startup pass covers the whole page */
}
function onFirstView(node, thr, fn){
  if (!("IntersectionObserver" in window)){ fn(); return; }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting){ io.disconnect(); fn(); } });
  }, {threshold:thr});
  io.observe(node);
}

/* ── tooltip ───────────────────────────────────────────── */
var TIP = $("tip");
function tipShow(html, x, y){
  TIP.innerHTML = html;
  TIP.classList.add("on");
  var r = TIP.getBoundingClientRect();
  var left = x + 16, top = y - r.height - 12;
  if (left + r.width > window.innerWidth - 10) left = Math.max(8, x - r.width - 16);
  if (top < 8) top = y + 20;
  TIP.style.left = left + "px";
  TIP.style.top  = top + "px";
}
function tipHide(){ TIP.classList.remove("on"); }
function swatch(v, ring){
  return ring ? '<i style="background:none;border:2px solid '+v+';width:8px;height:8px;border-radius:50%"></i>'
              : '<i style="background:'+v+'"></i>';
}
function key(shape, col, label){
  return '<b><i class="k-'+shape+'" style="background:'+col+'"></i>'+label+'</b>';
}

/* ── phone layout: charts redraw at their real width below NARROW_AT ── */
var NARROW_AT = 560;
function narrowW(n){
  var w = n ? parseFloat(getComputedStyle(n).width) : NaN;
  return (w > 0 && w < NARROW_AT) ? Math.floor(w) : 0;
}
function reflow(n, draw){
  var last = narrowW(n), t = null;
  window.addEventListener("resize", function(){
    clearTimeout(t);
    t = setTimeout(function(){ var w = narrowW(n); if (w !== last){ last = w; draw(); } }, 160);
  });
}
function textW(node, fs){
  try { var w = node.getComputedTextLength(); if (w > 0) return w; } catch(e){}
  return (node.textContent||"").length * (fs||12) * 0.56;
}
function svgLegend(svg, items, x0, y0, W){
  var x = x0, y = y0, rowH = 18;
  items.forEach(function(g){
    var t = el("text",{x:0, y:y+9.5, class:"tick"}, g[0]);
    svg.appendChild(t);
    var w = 14 + textW(t, 11.5);
    if (x > x0 && x + w > W){ x = x0; y += rowH; t.setAttribute("y", y+9.5); }
    svg.appendChild(el("rect",{x:x, y:y+1, width:9, height:9, rx:2.5, fill:css(g[1])}));
    t.setAttribute("x", x+14);
    x += w + 14;
  });
  return y - y0 + rowH;
}

/* ── scroll reveal + progress rail ─────────────────────── */
(function(){
  var bar = $("prog");
  var tick = function(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h>0 ? (window.scrollY/h)*100 : 0) + "%";
  };
  window.addEventListener("scroll", tick, {passive:true});
  window.addEventListener("resize", tick); tick();
  var items = [].slice.call(document.querySelectorAll(".rv"));
  if (RM || !("IntersectionObserver" in window)){
    items.forEach(function(n){ n.classList.add("in"); }); return;
  }
  var io = new IntersectionObserver(function(es){
    var k = 0;
    es.forEach(function(e){
      if (!e.isIntersecting) return;
      e.target.style.transitionDelay = (k++ * 75) + "ms";
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, {rootMargin:"0px 0px -10% 0px", threshold:0.05});
  items.forEach(function(n){ io.observe(n); });
})();

/* line draw-in, the first time a figure is seen */
function armDraw(svg){
  if (RM) return;
  var fig = svg.closest("figure") || svg;
  var run = function(){
    [].slice.call(svg.querySelectorAll("path.ln")).forEach(function(p){
      var L; try { L = p.getTotalLength(); } catch(e){ L = 0; }
      if (!L) return;
      p.style.setProperty("--len", L);
      p.classList.remove("draw"); void p.getBBox();
      p.classList.add("draw");
    });
  };
  if (fig.__drawn){ return; }
  onFirstView(fig, 0.15, function(){ fig.__drawn = 1; run(); });
}

/* ── small builders ────────────────────────────────────── */
function table(host, head, rows){
  clear(host);
  var t = tag("table"), th = document.createElement("thead"), tr = document.createElement("tr");
  head.forEach(function(h){
    var c = tag("th", h && h.cls || null, h && h.v!==undefined ? h.v : h); tr.appendChild(c);
  });
  th.appendChild(tr); t.appendChild(th);
  var tb = document.createElement("tbody");
  rows.forEach(function(r){
    var x = document.createElement("tr");
    if (r.cls) x.className = r.cls;
    (r.cells||r).forEach(function(c){
      x.appendChild(tag("td",(c && c.cls)||null,(c && c.v!==undefined)?c.v:c));
    });
    tb.appendChild(x);
  });
  t.appendChild(tb); host.appendChild(t);
}
/* button group; returns pick(i) so a figure can change its own state */
function btnRow(host, items, initial, onPick, silent){
  clear(host);
  var bs = items.map(function(it,i){
    var b = tag("button", it.cls||null, null);
    b.type = "button";
    if (it.html) b.innerHTML = it.html; else b.textContent = it.label;
    b.setAttribute("aria-pressed", String(i===initial));
    b.onclick = function(){ pick(i, true); };
    host.appendChild(b); return b;
  });
  function pick(i, user){
    bs.forEach(function(o,j){ o.setAttribute("aria-pressed", String(i===j)); });
    onPick(items[i].value, i, !!user);
  }
  if (!silent) onPick(items[initial].value, initial, false);
  return pick;
}
/* best and second best per column (higher is better) */
function ranks(vals){
  var s = vals.slice().sort(function(a,b){ return b-a; });
  return function(v){ return v===s[0] ? "win" : (v===s[1] ? "second" : null); };
}
var METRIC = ["Geometry3K pass@1","Geometry3K pass@8","MathVerse","Fig-desc recall",
              "Geoperception pass@1","Geoperception pass@4"];
var MDEC = [3,3,1,3,3,3];
var isPts = function(m){ return m===2; };       /* MathVerse is reported in points */

/* ════════════ 1. the description oracle ════════════ */
(function(){
  var O = D.oracle, svg = $("or-svg"), cap = $("or-cap"), S = {desc:false, k:"p1"}, built = null,
      touched = false;
  $("or-leg").innerHTML = key("sq", css("--mute"), "image + question")
    + key("sq", css("--s1"), "+ reference figure description")
    + '<b><i class="dash"></i>8B, image + question</b>';

  function build(){
    clear(svg);
    var nw = narrowW(svg);
    var W = nw || 680, H = nw ? Math.round(nw*0.86) : 320, L = nw ? 34 : 44, R = nw ? 6 : 16,
        T = 30, B = 36, iw = W-L-R, ih = H-T-B;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var fy = function(v){ return T + ih - v*ih; };
    [0,0.2,0.4,0.6,0.8,1].forEach(function(v){
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:"gl"}));
      svg.appendChild(el("text",{x:L-9,y:fy(v)+4,class:"tick","text-anchor":"end"}, v.toFixed(1)));
    });
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(0),y2:fy(0),class:"ax"}));
    var yl = el("text",{x:0,y:T-14,class:"tick","text-anchor":"start"},"");
    svg.appendChild(yl);
    var gw = iw/3, bw = nw ? Math.min(38, Math.floor(gw*0.34)) : 62, gap = nw ? 4 : 8;
    var ref = el("line",{x1:L,x2:L+iw,class:"ax mv","stroke-dasharray":"5 5"});
    svg.appendChild(ref);
    var groups = O.models.map(function(m,i){
      var cx = L + gw*(i+0.5);
      var r0 = el("rect",{x:cx-gap/2-bw, y:fy(0), width:bw, height:0, rx:4, fill:css("--mute"),
        "fill-opacity":0.55, class:"vbar"});
      var r1 = el("rect",{x:cx+gap/2, y:fy(0), width:bw, height:0, rx:4, fill:css("--s1"), class:"vbar"});
      var t0 = el("text",{x:cx-gap/2-bw/2, y:fy(0)-8, class:"tick vlab","text-anchor":"middle",
        style:"font-weight:600;fill:var(--ink);font-variant-numeric:tabular-nums"});
      var t1 = el("text",{x:cx+gap/2+bw/2, y:fy(0)-8, class:"tick vlab","text-anchor":"middle",
        style:"font-weight:600;fill:var(--ink);font-variant-numeric:tabular-nums", opacity:0});
      var dl = el("text",{x:cx+gap/2+bw/2, y:fy(0)-24, class:"tick vlab","text-anchor":"middle",
        style:"font-weight:700;fill:"+css("--s1"), opacity:0});
      [r0,r1,t0,t1,dl].forEach(function(n){ svg.appendChild(n); });
      svg.appendChild(el("text",{x:cx, y:fy(0)+20, class:"lab","text-anchor":"middle",
        style:"fill:var(--ink)"}, nw ? m : "Qwen3-VL-"+m));
      var hit = el("rect",{x:cx-gw/2+4, y:T, width:gw-8, height:ih, fill:"transparent"});
      hit.addEventListener("mousemove", function(ev){
        var a = O[S.k].none[i], b = O[S.k].desc[i];
        tipShow("<em>Qwen3-VL-"+m+" &middot; Geometry3K "+(S.k==="p1"?"pass@1":"pass@8")+"</em><br>"
          + swatch(css("--mute"))+"image + question &nbsp;<b>"+fmt(a)+"</b><br>"
          + swatch(css("--s1"))+"+ description &nbsp;<b>"+fmt(b)+"</b> &nbsp;<em>"+sgn(b-a,3)+"</em>",
          ev.clientX, ev.clientY);
      });
      hit.addEventListener("mouseleave", tipHide);
      svg.appendChild(hit);
      return {r0:r0, r1:r1, t0:t0, t1:t1, dl:dl};
    });
    return {fy:fy, groups:groups, ref:ref, yl:yl, L:L, iw:iw};
  }

  function paint(){
    if (!built) built = build();
    var k = S.k, none = O[k].none, desc = O[k].desc, fy = built.fy;
    built.yl.textContent = "Geometry3K " + (k==="p1" ? "pass@1" : "pass@8");
    built.groups.forEach(function(g,i){
      g.r0.setAttribute("y", fy(none[i])); g.r0.setAttribute("height", fy(0)-fy(none[i]));
      var on = S.desc;
      g.r1.setAttribute("y", on ? fy(desc[i]) : fy(0));
      g.r1.setAttribute("height", on ? fy(0)-fy(desc[i]) : 0);
      g.t0.textContent = fmt(none[i]); g.t0.setAttribute("y", fy(none[i])-8);
      g.t1.textContent = fmt(desc[i]); g.t1.setAttribute("y", fy(desc[i])-8);
      g.t1.setAttribute("opacity", on?1:0);
      g.dl.textContent = "+" + (desc[i]-none[i]).toFixed(2);
      g.dl.setAttribute("y", fy(desc[i])-24); g.dl.setAttribute("opacity", on?1:0);
    });
    var y8 = fy(none[2]);
    built.ref.setAttribute("y1", y8); built.ref.setAttribute("y2", y8);
    var gains = desc.map(function(d,i){ return d-none[i]; });
    var lo = Math.min.apply(null,gains).toFixed(2), hi = Math.max.apply(null,gains).toFixed(2);
    var met = k==="p1" ? "pass@1" : "pass@8";
    var rel = function(a,b){ return Math.abs(a-b) < 0.0005 ? "matching" : (a>b ? "above" : "below"); };
    if (!S.desc){
      cap.innerHTML = "Geometry3K test set, "+met+" over 32 samples per problem, with the image and "
        + "the question only. Accuracy grows with scale, from "+fmt(none[0])+" at 2B to "+fmt(none[2])
        + " at 8B. Switch on the reference description to see what a faithful reading of the "
        + "diagram is worth.";
    } else {
      cap.innerHTML = "The same models with a reference figure description added at test time. "
        + "Every model gains between +"+lo+" and +"+hi+" "+met+". <b>The 2B model reaches "+fmt(desc[0])
        + ", "+rel(desc[0],none[1])+" the 4B model without one ("+fmt(none[1])+"), and the 4B model "
        + "reaches "+fmt(desc[1])+", "+rel(desc[1],none[2])+" the 8B model without one ("
        + fmt(none[2])+").</b>";
    }
  }
  var pickMode = btnRow($("or-mode"), [{label:"Image + question", value:false},
    {label:"+ reference description", value:true, cls:"or"}], 0,
    function(v,i,user){ if (user) touched = true; S.desc = v; paint(); }, true);
  btnRow($("or-metric"), [{label:"pass@1", value:"p1"},{label:"pass@8", value:"p8"}], 0,
    function(v){ S.k = v; paint(); }, true);
  paint();
  reflow(svg, function(){ built = null; paint(); });
  /* reveal the description once the reader can see the chart */
  onFirstView($("fig-oracle"), 0.5, function(){
    setTimeout(function(){ if (!touched) pickMode(1); }, RM ? 0 : 900);
  });
  var rows = [];
  ["p1","p8"].forEach(function(k){
    O.models.forEach(function(m,i){
      rows.push({cls: i===0 ? "grp" : null, cells:[i===0 ? (k==="p1"?"pass@1":"pass@8") : "",
        "Qwen3-VL-"+m, fmt(O[k].none[i]), fmt(O[k].desc[i]), sgn(O[k].desc[i]-O[k].none[i])]});
    });
  });
  table($("or-tab"), ["metric","model","image + question","+ description","gain"], rows);
})();

/* ════════════ 2. token viewer ════════════ */
(function(){
  var E = D.examples, host = $("tk-text"), strip = $("tk-strip"), head = $("tk-head"),
      cnt = $("tk-count"), pct = $("tk-pct"), cap = $("tk-cap"), diffBox = $("tk-diff"),
      editBtn = $("tk-edit"), cur = 0, T = "priv", spans = [], cells = [], touched = false;
  var LABEL = {"602":"Leg vs hypotenuse", "674":"Arithmetic slip", "1584":"Diameter as radius"};
  var NOTE = {
    "602":"The strongest sits on x in \u201cthe hypotenuse is labeled as x\u201d, the misreading itself.",
    "674":"The strongest sits on the wrong digit of 41.2036 (the product is 41.61); the setup AB = 56 cos 42\u00b0 is left alone.",
    "1584":"The strongest sits on \u201cradius\u201d, where the figure labels a diameter of 10 cm."};
  var unbox = function(s){ var m = /^\\boxed\{([\s\S]*)\}$/.exec(s.trim()); return m ? m[1] : s; };
  var texify = function(s){ return escH(s).replace(/\$([^$]+)\$/g, "\\($1\\)"); };

  $("tk-leg").innerHTML =
    '<span><i style="background:rgba('+css("--kpos")+',.85)"></i>\\(k_t &gt; 0\\): in the corrective mask</span>'
    + '<span><i style="background:rgba('+css("--kneg")+',.2)"></i>\\(k_t \\le 0\\): discarded</span>';

  function shade(k){
    if (k > 0){ var a = 0.30 + 0.70*Math.min(1, k/2); return ["rgba("+css("--kpos")+","+a.toFixed(3)+")", a > 0.62]; }
    if (k < 0){ var b = 0.14*Math.min(1, -k/2); return ["rgba("+css("--kneg")+","+b.toFixed(3)+")", false]; }
    return ["transparent", false];
  }
  function buildExample(){
    var e = E[cur];
    head.innerHTML = '<div class="plate"><img src="'+e.img+'" alt="Diagram for this problem"></div>'
      + '<div><p class="q">Question: '+texify(e.question)+'</p><div class="ans">'
      + '<span class="bad">model <b>\\('+unbox(e.wrong)+'\\)</b></span>'
      + '<span class="good">correct <b>\\('+unbox(e.right)+'\\)</b></span></div></div>';
    typeset(head);
    clear(host); spans = [];
    e.tokens.forEach(function(t,i){
      var s = document.createElement("span");
      s.textContent = t; s.setAttribute("data-i", i);
      host.appendChild(s); spans.push(s);
    });
    host.scrollTop = 0;
    clear(diffBox);
    e.diff.forEach(function(p){
      diffBox.appendChild(p[0]==="eq" ? document.createTextNode(p[1])
                                      : tag(p[0]==="del" ? "del" : "ins", null, p[1]));
    });
    buildStrip();
  }
  function buildStrip(){
    var e = E[cur];
    clear(strip);
    var W = narrowW(strip) || 680, H = 18, n = e.tokens.length, w = W/n;
    strip.setAttribute("viewBox","0 0 "+W+" "+H);
    cells = e.tokens.map(function(_,i){
      var r = el("rect",{x:(i*w).toFixed(2), y:0, width:Math.max(0.7, w-0.3).toFixed(2), height:H,
        style:"transition:fill .45s ease;cursor:pointer"});
      strip.appendChild(r); return r;
    });
    strip.onclick = function(ev){
      var b = strip.getBoundingClientRect(), i = Math.floor((ev.clientX-b.left)/b.width*n);
      var s = spans[Math.max(0, Math.min(n-1, i))];
      if (!s) return;
      host.scrollTop = s.offsetTop - host.offsetTop - 60;
      s.animate && s.animate([{outlineColor:css("--ink")},{outlineColor:"transparent"}],
        {duration:1200});
    };
    paint();
  }
  function paint(){
    var e = E[cur], ks = T==="priv" ? e.kp : e.ke, n = T==="priv" ? e.np : e.ne;
    var red = css("--s2"), off = css("--grid");
    spans.forEach(function(s,i){
      var sh = shade(ks[i]);
      s.style.backgroundColor = sh[0]; s.style.color = sh[1] ? "#fff" : "";
      s.classList.toggle("kp", ks[i] > 0);
    });
    cells.forEach(function(r,i){ r.setAttribute("fill", ks[i] > 0 ? red : off); });
    var p = (100*n/e.n).toFixed(1);
    cnt.textContent = "k > 0 on " + n + " of " + e.n + " tokens (" + p + "%)";
    pct.textContent = p + "% flagged";
    var s = "Qwen3-VL-2B's incorrect response, scored token by token by a frozen Qwen3-VL-8B teacher. ";
    if (T==="priv"){
      s += "Privileged conditioning (the description, the image and the question): \\(k_t > 0\\) on "
        + n + " of " + e.n + " tokens (" + p + "%), <b>spread across passages that are correct.</b>";
    } else {
      s += "Minimal-edit conditioning (the description, the reference solution, the response itself "
        + "and the edit instruction): \\(k_t > 0\\) on " + n + " of " + e.n + " tokens (" + p
        + "%). <b>" + NOTE[e.idx] + "</b>";
    }
    s += " Shading grows with \\(|k_t|\\); tokens whose \\(k_t\\) rounds to zero stay unshaded. "
      + "Click the strip to jump to a position.";
    if (!diffBox.hidden) s += " The edit shown below the response is for illustration only: "
      + "training never generates it, it only scores the original tokens.";
    cap.innerHTML = s; typeset(cap);
  }
  host.addEventListener("mousemove", function(ev){
    var s = ev.target, i = s && s.getAttribute ? s.getAttribute("data-i") : null;
    if (i==null){ tipHide(); return; }
    var e = E[cur]; i = +i;
    var f = function(k){ return (k>=10 ? "\u2265 +10 (clipped)" : (k<=-10 ? "\u2264 \u221210 (clipped)" : sgn(k,3))); };
    var kc = T==="priv" ? e.kp[i] : e.ke[i];
    tipShow("<em>token "+(i+1)+" of "+e.n+"</em> &nbsp;<code>"+escTok(e.tokens[i])+"</code><br>"
      + swatch(css("--mute"))+"privileged teacher &nbsp;<b>"+f(e.kp[i])+"</b><br>"
      + swatch(css("--s3"))+"minimal-edit teacher &nbsp;<b>"+f(e.ke[i])+"</b><br>"
      + "<em>"+(kc>0 ? "in the mask" : "discarded")+" under the "+(T==="priv"?"privileged":"minimal-edit")
      + " teacher</em>", ev.clientX, ev.clientY);
  });
  host.addEventListener("mouseleave", tipHide);

  btnRow($("tk-ex"), E.map(function(e){ return {label:LABEL[e.idx] || e.title, value:0}; }), 0,
    function(v,i,user){ if (user) touched = true; cur = i; buildExample(); }, false);
  var pickT = btnRow($("tk-teacher"), [{label:"Privileged teacher", value:"priv", cls:"or"},
    {label:"Minimal-edit teacher", value:"edit"}], 0,
    function(v,i,user){ if (user) touched = true; T = v; paint(); }, true);
  editBtn.onclick = function(){
    diffBox.hidden = !diffBox.hidden;
    editBtn.setAttribute("aria-pressed", String(!diffBox.hidden));
    editBtn.textContent = diffBox.hidden ? "Show the edit the teacher would make" : "Hide the edit";
    paint();
  };
  reflow(strip, buildStrip);
  /* once visible, flip from the privileged to the minimal-edit teacher */
  onFirstView($("fig-tokens"), 0.45, function(){
    setTimeout(function(){ if (!touched) pickT(1); }, RM ? 0 : 1700);
  });
})();

/* ════════════ overview: the training loop, step by step ════════════ */
(function(){
  var fig = $("fig-overview"), svg = $("ov-svg");
  if (!fig || !svg) return;
  var cap = $("ov-cap"), pill = $("ov-n"), playB = $("ov-play"), roll = $("ov-roll"),
      tokBox = $("ov-tok"), maskG = $("ov-mask"), N = 9, cur = 0, timer = null, fx = null,
      playing = false, userPaused = false;
  /* the leg vs hypotenuse example: tokens from "I see ..." through the misread x */
  var e = D.examples[0], ix = e.ke.indexOf(Math.max.apply(null, e.ke)), a = e.tokens.indexOf("I");
  var toks = e.tokens.slice(a, ix+2), ks = e.ke.slice(a, ix+2), errAt = 0;
  for (var q = ix-a; q >= 0; q--) if (/^\s*The$/.test(toks[q])){ errAt = q; break; }
  var plain = toks.slice(0, errAt).join(""), err = toks.slice(errAt).join("") + " ...";
  var CAP = [
    "The training loop, step by step, on the example above. <b>The teacher only scores; it never generates.</b>",
    "The student samples a rollout from the image and the question alone. This one misreads the hypotenuse as x.",
    "A rule-based verifier checks the final answer: \\(32\\sqrt{3}\\), where the reference answer is 16.",
    "The rollout is incorrect, so it goes to the minimal-edit teacher.",
    "The teacher also reads a verified reference solution and the figure description, which the student never sees.",
    "The teacher writes nothing. It scores the student's own tokens: those a minimal edit would keep get "
      + "\\(k_t \\le 0\\), the misread x gets \\(k_t > 0\\).",
    "Only tokens with \\(k_t > 0\\) enter the corrective mask, about 2% of the tokens in incorrect rollouts.",
    "The corrective loss on the selected tokens updates the student policy. Dashed arrows mark loss computation.",
    "Correct rollouts take the other branch and are reinforced with the GRPO task reward.",
    "The updated policy samples the next rollouts, closing the on-policy loop. At test time the student sees "
      + "only the image and the question."];
  var HOLD = [0, 4200, 2700, 2500, 3100, 3600, 3000, 2800, 3100, 3800];

  function renderRoll(n){
    var full = plain.length + err.length; n = Math.min(n, full);
    clear(roll);
    roll.appendChild(document.createTextNode(plain.slice(0, n)));
    if (n > plain.length) roll.appendChild(tag("span", "err", err.slice(0, n - plain.length)));
  }
  clear(tokBox);
  var spans = toks.map(function(t){ var sp = tag("span", "tok", t); tokBox.appendChild(sp); return sp; });
  tokBox.appendChild(document.createTextNode(" ..."));
  function renderTok(n){
    spans.forEach(function(sp,i){ sp.className = "tok" + (i < n ? (ks[i] > 0 ? " r" : " g") : ""); });
  }
  var cells = [], x0 = 731, cw = 172/toks.length;
  toks.forEach(function(_,i){
    var r = el("rect",{x:(x0+i*cw+0.4).toFixed(2), y:123, width:Math.max(1.5, cw-1.3).toFixed(2), height:15,
      rx:1.5, class:"mc"});
    maskG.appendChild(r); cells.push(r);
  });
  function renderMask(n){
    cells.forEach(function(c,i){ c.setAttribute("class", "mc" + (i < n ? (ks[i] > 0 ? " r" : " g") : "")); });
  }
  function stopFx(){ if (fx){ clearInterval(fx); fx = null; } }
  /* everything before step n in its finished state; step n itself animated */
  function effects(n, anim){
    stopFx();
    var BIG = 1e9;
    renderRoll(n >= 1 ? ((n===1 && anim) ? 0 : BIG) : BIG);
    renderTok(n >= 5 ? ((n===5 && anim) ? 0 : BIG) : 0);
    renderMask(n >= 6 ? ((n===6 && anim) ? 0 : BIG) : 0);
    if (!anim) return;
    var c = 0;
    if (n === 1) fx = setInterval(function(){ c += 2; renderRoll(c); if (c >= plain.length+err.length) stopFx(); }, 24);
    if (n === 5) fx = setInterval(function(){ c++; renderTok(c); if (c >= spans.length) stopFx(); }, 75);
    if (n === 6) fx = setInterval(function(){ c++; renderMask(c); if (c >= cells.length) stopFx(); }, 50);
  }
  var groups = [].slice.call(svg.querySelectorAll(".st"));
  function show(n, anim){
    cur = n;
    groups.forEach(function(g){
      var st = +g.getAttribute("data-step");
      g.classList.toggle("on", st <= n); g.classList.toggle("cur", st === n);
    });
    effects(n, anim && !RM);
    pill.textContent = n ? "step " + n + " of " + N : N + " steps";
    /* on a phone the diagram is wider than the screen: pan to the step being shown */
    var wrap = svg.parentNode;
    if (n && wrap.scrollWidth > wrap.clientWidth + 2){
      try {
        var bb = groups[n-1].getBBox(), sc = svg.getBoundingClientRect().width / 920;
        wrap.scrollTo({left: Math.max(0, (bb.x + bb.width/2)*sc - wrap.clientWidth/2), behavior: RM ? "auto" : "smooth"});
      } catch(err){}
    }
    cap.innerHTML = CAP[n];
    typeset(cap);
  }
  function tick(){
    var nx = cur >= N ? 1 : cur + 1;
    show(nx, true);
    timer = setTimeout(tick, HOLD[nx]);
  }
  function play(){
    if (playing) return;
    playing = true; playB.innerHTML = "&#10074;&#10074; Pause";
    clearTimeout(timer); timer = setTimeout(tick, cur ? HOLD[cur] : 400);
  }
  function pause(){ playing = false; clearTimeout(timer); timer = null; playB.innerHTML = "&#9654; Play"; }
  playB.onclick = function(){ if (playing){ userPaused = true; pause(); } else { userPaused = false; play(); } };
  $("ov-step").onclick = function(){ userPaused = true; pause(); show(cur >= N ? 1 : cur + 1, true); };
  $("ov-reset").onclick = function(){ userPaused = true; pause(); show(1, true); };
  fig.classList.add("anim");
  if (RM || !("IntersectionObserver" in window)){ show(N, false); return; }
  show(0, false);
  new IntersectionObserver(function(es){
    es.forEach(function(en){
      if (en.isIntersecting){ if (!userPaused) play(); }
      else pause();
    });
  }, {threshold:0.35}).observe(fig);
})();

/* ── generic small line chart with a crosshair ─────────── */
function miniLine(svg, cfg){
  clear(svg);
  var nw = narrowW(svg);
  var W = nw || cfg.W || 330, H = nw ? Math.round(nw*0.62) : (cfg.H || 200),
      L = cfg.L || 44, R = 10, T = 12, B = 30, iw = W-L-R, ih = H-T-B;
  svg.setAttribute("viewBox","0 0 "+W+" "+H);
  var fx = function(v){ return L + (v-cfg.xs[0])/(cfg.xs[1]-cfg.xs[0])*iw; };
  var fy = function(v){ return T + ih - (v-cfg.ys[0])/(cfg.ys[1]-cfg.ys[0])*ih; };
  cfg.yticks.forEach(function(v){
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:"gl"}));
    svg.appendChild(el("text",{x:L-8,y:fy(v)+4,class:"tick","text-anchor":"end"}, cfg.yfmt(v)));
  });
  svg.appendChild(el("line",{x1:L,x2:L+iw,y1:T+ih,y2:T+ih,class:"ax"}));
  cfg.xticks.forEach(function(v){
    svg.appendChild(el("text",{x:fx(v),y:T+ih+17,class:"tick","text-anchor":"middle"}, String(v)));
  });
  var d = cfg.pts.map(function(p,i){ return (i?"L":"M")+fx(p[0]).toFixed(2)+" "+fy(p[1]).toFixed(2); }).join(" ");
  svg.appendChild(el("path",{d:d, class:"ln", stroke:css(cfg.color), "stroke-width":2.2}));
  var g = el("g",{opacity:0}), vl = el("line",{y1:T,y2:T+ih,class:"ax"}),
      dt = el("circle",{r:4.6,class:"dot",fill:css(cfg.color)});
  g.appendChild(vl); g.appendChild(dt); svg.appendChild(g);
  var hit = el("rect",{x:L,y:T,width:iw,height:ih,fill:"transparent",style:"cursor:crosshair"});
  svg.appendChild(hit);
  hit.addEventListener("mousemove", function(ev){
    var b = svg.getBoundingClientRect(), xv = cfg.xs[0] + ((ev.clientX-b.left)*(W/b.width)-L)/iw*(cfg.xs[1]-cfg.xs[0]);
    var best = null;
    cfg.pts.forEach(function(p){ if (!best || Math.abs(p[0]-xv) < Math.abs(best[0]-xv)) best = p; });
    vl.setAttribute("x1",fx(best[0])); vl.setAttribute("x2",fx(best[0]));
    dt.setAttribute("cx",fx(best[0])); dt.setAttribute("cy",fy(best[1])); g.setAttribute("opacity",1);
    tipShow("<em>"+cfg.name+" &middot; step "+best[0]+"</em><br>"+swatch(css(cfg.color))+"<b>"+cfg.tipfmt(best[1])+"</b>",
      ev.clientX, ev.clientY);
  });
  hit.addEventListener("mouseleave", function(){ g.setAttribute("opacity",0); tipHide(); });
  armDraw(svg);
}

/* ════════════ 3. full-method dynamics ════════════ */
(function(){
  var F = D.dyn.full, grid = $("dyn-grid");
  var pc = function(d){ return function(v){ return (100*v).toFixed(d)+"%"; }; };
  var mean = function(a){ return a.reduce(function(s,p){ return s+p[1]; },0)/a.length; };
  var panels = [
    {key:"keep", title:"Corrective mask keep rate", sub:"mean "+pc(1)(mean(F.keep))+" over 250 steps",
     ys:[0,0.04], yticks:[0,0.01,0.02,0.03,0.04], yfmt:pc(0), tipfmt:pc(2), color:"--s2"},
    {key:"correct", title:"Correct-rollout fraction",
     sub:pc(0)(F.correct[0][1])+" \u2192 "+pc(0)(F.correct[F.correct.length-1][1]),
     ys:[0,0.72], yticks:[0,0.2,0.4,0.6], yfmt:pc(0), tipfmt:pc(1), color:"--s3"}];
  var svgs = panels.map(function(p){
    var box = tag("div","sm");
    box.appendChild(tag("h4",null,p.title)); box.appendChild(tag("p",null,p.sub));
    var svg = el("svg",{class:"chart",role:"img","aria-label":p.title+" over training steps"});
    box.appendChild(svg); grid.appendChild(box); return svg;
  });
  function draw(){
    panels.forEach(function(p,i){
      miniLine(svgs[i], {pts:F[p.key], xs:[0,250], ys:p.ys, yticks:p.yticks, yfmt:p.yfmt,
        xticks:[0,50,100,150,200,250], color:p.color, name:p.title, tipfmt:p.tipfmt});
    });
  }
  draw();
  reflow(grid, draw);
  var rows = [];
  for (var s=0; s<F.keep.length; s++){
    var st = F.keep[s][0];
    if (st===1 || st%25===0){
      var c = F.correct.filter(function(p){ return p[0]===st; })[0];
      rows.push([String(st), pc(2)(F.keep[s][1]), c ? pc(1)(c[1]) : "n/a"]);
    }
  }
  table($("dyn-tab"), ["step","mask keep rate","correct rollouts"], rows);
})();

/* ════════════ 4. main results explorer ════════════ */
(function(){
  var svg = $("mn-svg"), cap = $("mn-cap"), S = {scale:"main2b", m:0}, built = null;
  var ORK = ["p1","p8"];
  function fam(name){
    if (/base/.test(name)) return "base";
    if (/^SFT|^GRPO/.test(name)) return "other";
    if (/naive OPD/.test(name)) return "naive";
    if (/privileged OPD/.test(name)) return "priv";
    if (/self-teacher/.test(name)) return "meself";
    return "me";
  }
  var FILL = {base:["--ink3",0.9], other:["--mute",0.42], naive:["--s2",0.85], priv:["--s1",1],
              me:["--s3",1], meself:["--s3",0.62]};
  $("mn-leg").innerHTML = key("sq", css("--ink3"), "base model") + key("sq", css("--mute"), "SFT and GRPO")
    + key("sq", css("--s2"), "naive OPD") + key("sq", css("--s1"), "privileged OPD")
    + key("sq", css("--s3"), "minimal-edit (ours)")
    + '<b><i class="dash or"></i>base model + description at test time</b>';

  function build(){
    clear(svg);
    var rows = D[S.scale], nw = narrowW(svg);
    var W = nw || 680, L = nw ? 4 : 238, R = nw ? 44 : 54, T = 26, rowH = nw ? 33 : 22, B = 30;
    var famGap = 7, y = T, prevFam = null, ys = [];
    rows.forEach(function(r){
      var f = fam(r.name);
      var g = (f==="meself" ? "me" : f) , pg = (prevFam==="meself" ? "me" : prevFam);
      if (prevFam && g !== pg) y += famGap;
      ys.push(y); y += rowH; prevFam = f;
    });
    var H = y + B;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var iw = W-L-R;
    var axis = el("g"); svg.appendChild(axis);
    var refs = el("g"); svg.appendChild(refs);
    var items = rows.map(function(r,i){
      var f = fam(r.name), yy = ys[i], by = nw ? yy+15 : yy+4, bh = nw ? 11 : 14;
      if (f==="me" || f==="meself")
        svg.appendChild(el("rect",{x:0, y:yy, width:W, height:rowH-1, rx:4, fill:css("--s3"),
          "fill-opacity":0.07}));
      svg.appendChild(el("text",{x:nw ? L+2 : L-10, y:nw ? yy+10 : yy+15.5, class:"tick",
        "text-anchor":nw?"start":"end",
        style:"font-size:"+(nw?"11px":"11.5px")+((f==="me"||f==="meself")?";font-weight:600;fill:var(--ink)":"")
          +(nw?";paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round":"")},
        r.name));
      var bar = el("rect",{x:L, y:by, width:0, height:bh, rx:3, fill:css(FILL[f][0]),
        "fill-opacity":FILL[f][1], class:"bar"});
      var val = el("text",{x:L+4, y:by+bh-2.5, class:"tick mv",
        style:"font-variant-numeric:tabular-nums;font-size:11px"});
      svg.appendChild(bar); svg.appendChild(val);
      var hit = el("rect",{x:0, y:yy, width:W, height:rowH, fill:"transparent"});
      hit.addEventListener("mousemove", function(ev){
        var m = S.m, v = r.v[m], b = rows[0].v[m];
        tipShow("<em>"+escH(r.name)+"</em><br>"+swatch(css(FILL[f][0]))+METRIC[m]+" &nbsp;<b>"+fmt(v,MDEC[m])
          + "</b>"+(i ? " &nbsp;<em>"+sgn(v-b,MDEC[m])+" vs base</em>" : ""), ev.clientX, ev.clientY);
      });
      hit.addEventListener("mouseleave", tipHide);
      svg.appendChild(hit);
      return {bar:bar, val:val, r:r, f:f};
    });
    return {items:items, axis:axis, refs:refs, L:L, iw:iw, T:T, H:H, B:B, nw:nw, W:W};
  }
  function paint(){
    if (!built) built = build();
    var m = S.m, rows = D[S.scale], pts = isPts(m), xmax = pts ? 70 : 1;
    var fx = function(v){ return built.L + v/xmax*built.iw; };
    clear(built.axis); clear(built.refs);
    var yb = built.H - built.B + 4;
    var ticks = pts ? [0,10,20,30,40,50,60,70] : [0,0.2,0.4,0.6,0.8,1];
    ticks.forEach(function(v){
      built.axis.appendChild(el("line",{x1:fx(v),x2:fx(v),y1:built.T-6,y2:yb-6,class:"gl"}));
      built.axis.appendChild(el("text",{x:fx(v),y:yb+10,class:"tick","text-anchor":"middle"},
        pts ? String(v) : v.toFixed(1)));
    });
    var rank = ranks(rows.map(function(r){ return r.v[m]; }));
    built.items.forEach(function(it){
      var v = it.r.v[m];
      it.bar.setAttribute("width", Math.max(1, fx(v)-built.L).toFixed(2));
      it.val.textContent = fmt(v, MDEC[m]);
      it.val.setAttribute("x", (fx(v)+5).toFixed(2));
      it.val.style.fontWeight = rank(v)==="win" ? "700" : "400";
      it.val.style.fill = rank(v)==="win" ? "var(--ink)" : "";
    });
    var base = rows[0].v[m];
    built.refs.appendChild(el("line",{x1:fx(base),x2:fx(base),y1:built.T-6,y2:yb-6,
      stroke:css("--ink3"),"stroke-width":1,"stroke-opacity":0.55}));
    var scaleIdx = S.scale==="main2b" ? 0 : 2, or = null;
    if (m < 2){
      or = D.oracle[ORK[m]].desc[scaleIdx];
      built.refs.appendChild(el("line",{x1:fx(or),x2:fx(or),y1:built.T-10,y2:yb-6,stroke:css("--s1"),
        "stroke-width":1.6,"stroke-dasharray":"5 4"}));
      built.refs.appendChild(el("text",{x:fx(or),y:built.T-13,class:"tick","text-anchor":"middle",
        style:"font-size:10.5px;font-weight:600;fill:"+css("--s1")}, "base + description "+fmt(or)));
    }
    var sc = S.scale==="main2b" ? "2B" : "8B";
    var best = rows.reduce(function(a,r){ return r.v[m] > a.v[m] ? r : a; }, rows[0]);
    var me = rows.filter(function(r){ return fam(r.name)==="me"; })[0];
    var what = ["Geometry3K pass@1, 32 samples per problem",
                "Geometry3K pass@8, 32 samples per problem",
                "MathVerse, mean over its five splits, greedy decoding, scored by the benchmark's GPT-4o mini judge; never seen in training",
                "Figure-description recall: the share of the reference description's facts that the model's own description recovers (mean of three samples per diagram)",
                "Geoperception pass@1, low-level geometric relations, balanced across predicate categories, three seeds",
                "Geoperception pass@4, three seeds"][m];
    var s = what + ", Qwen3-VL-" + sc + " student. ";
    if (or != null){
      s += "The dashed line is the base model given the reference description at test time ("+fmt(or)
        + "). <b>Minimal-edit distillation reaches "+fmt(me.v[m])+" with the image and the question alone.</b>";
    } else {
      s += "<b>Best: "+escH(best.name)+", "+fmt(best.v[m],MDEC[m])+"</b>"
        + (best===me ? "." : "; minimal-edit with the larger teacher: "+fmt(me.v[m],MDEC[m])+".");
    }
    cap.innerHTML = s;
    var ranksAll = [0,1,2,3,4,5].map(function(j){ return ranks(rows.map(function(r){ return r.v[j]; })); });
    table($("mn-tab"), ["method"].concat(METRIC), rows.map(function(r){
      var f = fam(r.name);
      return {cls:(f==="me"||f==="meself") ? "hl" : null,
        cells:[r.name].concat(r.v.map(function(v,j){ return {v:fmt(v,MDEC[j]), cls:ranksAll[j](v)}; }))};
    }));
  }
  btnRow($("mn-scale"), [{label:"Qwen3-VL-2B student", value:"main2b"},
    {label:"Qwen3-VL-8B student", value:"main8b"}], 0,
    function(v){ S.scale = v; built = null; paint(); }, true);
  btnRow($("mn-metric"), METRIC.map(function(n,i){ return {label:n, value:i}; }), 0,
    function(v){ S.m = v; paint(); }, true);
  paint();
  reflow(svg, function(){ built = null; paint(); });
})();

/* ════════════ 5. Geoperception by predicate ════════════ */
(function(){
  var svg = $("gp-svg"), cap = $("gp-cap"), S = {scale:"2b"};
  var ROWS = ["Angle classification","Line comparison","Point on line","Equality","Point on circle",
              "Parallelism","Perpendicularity","Average"];
  var PICK = {
    "2b":[[/^Base$/,"base model","--mute",1],[/^GRPO \(plain/,"GRPO (plain prompt)","--s2",0],
          [/^Privileged OPD/,"privileged OPD (8B teacher)","--s1",0],
          [/^Minimal-edit \(8B/,"minimal-edit (8B teacher)","--s3",0],
          [/self-teacher/,"minimal-edit (self-teacher)","--s3b",0]],
    "8b":[[/^Base$/,"base model","--mute",1],[/^GRPO \(plain/,"GRPO (plain prompt)","--s2",0],
          [/^Privileged OPD/,"privileged OPD (32B teacher)","--s1",0],
          [/^Minimal-edit \(32B/,"minimal-edit (32B teacher)","--s3",0],
          [/self-teacher/,"minimal-edit (self-teacher)","--s3b",0]],
    "7b":[[/^Qwen2\.5-VL-7B$/,"Qwen2.5-VL-7B base","--mute",1],[/^Perception-R1/,"Perception-R1","--s1",0],
          [/^NoisyRollout/,"NoisyRollout","--s2",0],[/^Vision-R1/,"Vision-R1","--ink3",0],
          [/^Minimal-edit/,"minimal-edit (ours)","--s3",0]]};
  function sel(){
    var tab = D.geop[S.scale];
    return PICK[S.scale].map(function(p){
      var r = tab.filter(function(x){ return p[0].test(x.name); })[0];
      return {name:p[1], col:p[2], ring:p[3], v:r.v};
    });
  }
  function draw(){
    clear(svg);
    var ms = sel(), nw = narrowW(svg);
    var W = nw || 680, L = nw ? 4 : 150, R = 14, T = 8, rowH = nw ? 40 : 30, B = 34,
        H = T + ROWS.length*rowH + B, iw = W-L-R;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var fx = function(v){ return L + v*iw; };
    [0,0.2,0.4,0.6,0.8,1].forEach(function(v){
      svg.appendChild(el("line",{x1:fx(v),x2:fx(v),y1:T,y2:T+ROWS.length*rowH,class:"gl"}));
      svg.appendChild(el("text",{x:fx(v),y:T+ROWS.length*rowH+16,class:"tick","text-anchor":"middle"}, v.toFixed(1)));
    });
    svg.appendChild(el("text",{x:L+iw/2,y:H-2,class:"tick","text-anchor":"middle"},"Geoperception pass@1"));
    ROWS.forEach(function(rn,ri){
      var y = T + ri*rowH + (nw ? 26 : rowH/2);
      var vals = ms.map(function(m){ return m.v[ri]; });
      if (ri===ROWS.length-1)
        svg.appendChild(el("line",{x1:0,x2:W,y1:T+ri*rowH,y2:T+ri*rowH,class:"ax"}));
      svg.appendChild(el("text",{x:nw ? L : L-12, y:nw ? y-12 : y+4, class:"tick",
        "text-anchor":nw?"start":"end", style:ri===ROWS.length-1?"font-weight:600;fill:var(--ink)":""}, rn));
      svg.appendChild(el("line",{x1:fx(Math.min.apply(null,vals)),x2:fx(Math.max.apply(null,vals)),
        y1:y,y2:y,stroke:css("--axis"),"stroke-width":2.5,"stroke-linecap":"round"}));
      ms.forEach(function(m,mi){
        var lead = m.col==="--s3";
        svg.appendChild(el("circle",{cx:fx(m.v[ri]),cy:y,r:lead?6:4.6,
          fill:m.ring?"none":css(m.col), stroke:m.ring?css(m.col):css("--surface"),
          "stroke-width":m.ring?2:1.5}));
      });
      var hit = el("rect",{x:0,y:T+ri*rowH,width:W,height:rowH,fill:"transparent"});
      hit.addEventListener("mousemove", function(ev){
        var order = ms.slice().sort(function(a,b){ return b.v[ri]-a.v[ri]; });
        tipShow("<em>"+rn+"</em><br>"+order.map(function(m){
          return swatch(css(m.col), m.ring)+m.name+" &nbsp;<b>"+fmt(m.v[ri])+"</b>"; }).join("<br>"),
          ev.clientX, ev.clientY);
      });
      hit.addEventListener("mouseleave", tipHide);
      svg.appendChild(hit);
    });
    $("gp-leg").innerHTML = ms.map(function(m){
      return m.ring ? '<b><i class="k-ring" style="border-color:'+css(m.col)+'"></i>'+m.name+'</b>'
                    : key("dot", css(m.col), m.name); }).join("");
    /* caption: counts over the full table, not just the plotted subset */
    var tab = D.geop[S.scale], isMe = function(n){ return /^Minimal-edit/.test(n); };
    var wins = 0;
    for (var c=0;c<7;c++){
      var top = tab.reduce(function(a,r){ return r.v[c] > a.v[c] ? r : a; }, tab[0]);
      if (isMe(top.name)) wins++;
    }
    var topAvg = tab.reduce(function(a,r){ return r.v[7] > a.v[7] ? r : a; }, tab[0]);
    var meR = tab.filter(function(r){ return isMe(r.name); })[0], base = tab[0];
    var who = {"2b":"Qwen3-VL-2B students","8b":"Qwen3-VL-8B students","7b":"Qwen2.5-VL-7B checkpoints"}[S.scale];
    cap.innerHTML = "Geoperception pass@1 by predicate category, "+who+", eight rollouts per problem "
      + "averaged over three seeds; a subset of methods is drawn, all are in the table. "
      + "<b>Minimal-edit distillation"+(S.scale==="7b"?"":" (either teacher)")+" has the top score on "
      + wins+" of 7 predicates"+(isMe(topAvg.name) ? " and the best average" : "")+"; its average is "
      + fmt(meR.v[7])+" against "+fmt(base.v[7])+" for the base model.</b>";
    var rk = [0,1,2,3,4,5,6,7].map(function(j){ return ranks(tab.map(function(r){ return r.v[j]; })); });
    table($("gp-tab"), ["method"].concat(D.geop_cols), tab.map(function(r){
      return {cls:isMe(r.name)?"hl":null, cells:[r.name].concat(r.v.map(function(v,j){ return {v:fmt(v), cls:rk[j](v)}; }))};
    }));
  }
  btnRow($("gp-scale"), [{label:"Qwen3-VL-2B", value:"2b"},{label:"Qwen3-VL-8B", value:"8b"},
    {label:"Qwen2.5-VL-7B", value:"7b"}], 0, function(v){ S.scale = v; draw(); }, true);
  draw();
  reflow(svg, draw);
})();

/* ════════════ 6. self-teacher: change from the base model ════════════ */
(function(){
  var svg = $("sf-svg"), cap = $("sf-cap"), S = {scale:"main2b"};
  var M = [[/^naive OPD/,"naive OPD, larger teacher","--s2",0],[/^privileged OPD/,"privileged OPD, larger teacher","--s1",0],
           [/^minimal-edit \((8B|32B) teacher/,"minimal-edit, larger teacher","--s3",0],
           [/self-teacher/,"minimal-edit, self-teacher","--s3b",1]];
  var delta = function(m, v, b){ return isPts(m) ? v-b : 100*(v-b); };
  function draw(){
    clear(svg);
    var rows = D[S.scale], base = rows[0];
    var ms = M.map(function(p){
      var r = rows.filter(function(x){ return p[0].test(x.name); })[0];
      return {name:p[1], col:p[2], ring:p[3], r:r};
    });
    var all = []; ms.forEach(function(m){ m.r.v.forEach(function(v,j){ all.push(delta(j,v,base.v[j])); }); });
    var lo = Math.min(0, Math.floor((Math.min.apply(null,all)-1)/5)*5),
        hi = Math.ceil((Math.max.apply(null,all)+1)/5)*5;
    var nw = narrowW(svg);
    var W = nw || 680, L = nw ? 4 : 170, R = 16, T = 22, rowH = nw ? 42 : 34, B = 36,
        H = T + 6*rowH + B, iw = W-L-R;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var fx = function(v){ return L + (v-lo)/(hi-lo)*iw; };
    var step = (hi-lo) > 30 ? 10 : 5;
    for (var v=lo; v<=hi; v+=step){
      svg.appendChild(el("line",{x1:fx(v),x2:fx(v),y1:T-4,y2:T+6*rowH,class:v===0?"ax":"gl"}));
      svg.appendChild(el("text",{x:fx(v),y:T+6*rowH+16,class:"tick","text-anchor":"middle"}, (v>0?"+":"")+v));
    }
    svg.appendChild(el("text",{x:fx(0),y:T-9,class:"tick","text-anchor":"middle",
      style:"font-weight:600"},"base model"));
    svg.appendChild(el("text",{x:L+iw/2,y:H-2,class:"tick","text-anchor":"middle"},
      "change from the base model (percentage points; MathVerse in points)"));
    METRIC.forEach(function(mn,j){
      var y = T + j*rowH + (nw ? 28 : rowH/2);
      svg.appendChild(el("text",{x:nw?L:L-12, y:nw?y-13:y+4, class:"tick","text-anchor":nw?"start":"end"}, mn));
      var ds = ms.map(function(m){ return delta(j, m.r.v[j], base.v[j]); });
      svg.appendChild(el("line",{x1:fx(Math.min.apply(null,ds)),x2:fx(Math.max.apply(null,ds)),y1:y,y2:y,
        stroke:css("--axis"),"stroke-width":2.5,"stroke-linecap":"round"}));
      ms.forEach(function(m,mi){
        svg.appendChild(el("circle",{cx:fx(ds[mi]),cy:y,r:m.col==="--s3"?6:4.8,
          fill:m.ring?"none":css(m.col), stroke:m.ring?css(m.col):css("--surface"),
          "stroke-width":m.ring?2.2:1.5}));
      });
      var hit = el("rect",{x:0,y:T+j*rowH,width:W,height:rowH,fill:"transparent"});
      hit.addEventListener("mousemove", function(ev){
        tipShow("<em>"+mn+" &middot; base "+fmt(base.v[j],MDEC[j])+"</em><br>"+ms.map(function(m,mi){
          return swatch(css(m.col), m.ring)+m.name+" &nbsp;<b>"+fmt(m.r.v[j],MDEC[j])+"</b> &nbsp;<em>"
            + sgn(ds[mi],1)+"</em>"; }).join("<br>"), ev.clientX, ev.clientY);
      });
      hit.addEventListener("mouseleave", tipHide);
      svg.appendChild(hit);
    });
    $("sf-leg").innerHTML = ms.map(function(m){
      return m.ring ? '<b><i class="k-ring" style="border-color:'+css(m.col)+'"></i>'+m.name+'</b>'
                    : key("dot", css(m.col), m.name); }).join("");
    var big = ms[2].r, self = ms[3].r, nv = ms[0].r, pv = ms[1].r, close = 0, beat = 0;
    for (var j=0;j<6;j++){
      if (Math.abs(delta(j,self.v[j],big.v[j])) <= 1.0) close++;
      if (self.v[j] > nv.v[j] && self.v[j] > pv.v[j]) beat++;
    }
    var sc = S.scale==="main2b" ? "2B" : "8B", tb = S.scale==="main2b" ? "8B" : "32B";
    cap.innerHTML = "Change from the Qwen3-VL-"+sc+" base model for the four on-policy distillation runs; "
      + "the larger teacher is Qwen3-VL-"+tb+". <b>The self-teacher is within one point of the larger "
      + "teacher on "+close+" of 6 metrics and beats both larger-teacher OPD baselines on "+beat+" of 6.</b>";
    table($("sf-tab"), ["method"].concat(METRIC), [base].concat(ms.map(function(m){ return m.r; })).map(function(r,i){
      return {cls:i>=3?"hl":null, cells:[r.name].concat(r.v.map(function(v,j){
        return i===0 ? fmt(v,MDEC[j]) : fmt(v,MDEC[j])+" ("+sgn(delta(j,v,base.v[j]),1)+")"; }))};
    }));
  }
  btnRow($("sf-scale"), [{label:"Qwen3-VL-2B student", value:"main2b"},{label:"Qwen3-VL-8B student", value:"main8b"}], 0,
    function(v){ S.scale = v; draw(); }, true);
  draw();
  reflow(svg, draw);
})();

/* ════════════ 7. published 7B checkpoints vs training-set size ════════════ */
(function(){
  var svg = $("q25-svg"), cap = $("q25-cap"), S = {m:0}, Q = D.q25;
  var size = function(s){
    if (!/\d/.test(s)) return null;
    return s.split("+").reduce(function(a,t){ var x = parseFloat(t); return a + (/K/i.test(t) ? x*1000 : x); }, 0);
  };
  var kfmt = function(n){ return n >= 1000 ? (n/1000).toFixed(n%1000 ? 1 : 0).replace(/\.0$/,"")+"K" : String(n); };
  function draw(){
    clear(svg);
    var m = S.m, nw = narrowW(svg), base = Q[0];
    var pts = Q.slice(1).map(function(r){ return {name:r.name.replace(/-7B$/,""), n:size(r.train), v:r.v[m],
      train:r.train, me:/^minimal-edit/i.test(r.name)}; });
    var vs = pts.map(function(p){ return p.v; }).concat([base.v[m]]);
    var span = Math.max.apply(null,vs) - Math.min.apply(null,vs), pad = Math.max(span*0.18, isPts(m)?1:0.01);
    var y0 = Math.min.apply(null,vs)-pad, y1 = Math.max.apply(null,vs)+pad;
    var W = nw || 680, H = nw ? Math.round(nw*0.95) : 330, L = nw ? 40 : 52, R = nw ? 70 : 120, T = 22, B = 42,
        iw = W-L-R, ih = H-T-B;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var lx0 = Math.log(1000), lx1 = Math.log(300000);
    var fx = function(n){ return L + (Math.log(n)-lx0)/(lx1-lx0)*iw; };
    var fy = function(v){ return T + ih - (v-y0)/(y1-y0)*ih; };
    var nt = 5, stp = (y1-y0)/nt;
    for (var i=0;i<=nt;i++){
      var v = y0 + i*stp;
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:"gl"}));
      svg.appendChild(el("text",{x:L-8,y:fy(v)+4,class:"tick","text-anchor":"end"}, fmt(v, isPts(m)?1:2)));
    }
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:T+ih,y2:T+ih,class:"ax"}));
    (nw ? [1e3,1e4,1e5] : [1e3,3e3,1e4,3e4,1e5,3e5]).forEach(function(n){
      svg.appendChild(el("text",{x:fx(n),y:T+ih+17,class:"tick","text-anchor":"middle"}, kfmt(n)));
    });
    svg.appendChild(el("text",{x:L+iw/2,y:H-4,class:"tick","text-anchor":"middle"},"training examples (log scale)"));
    svg.appendChild(el("text",{x:0,y:T-10,class:"tick","text-anchor":"start"},METRIC[m]));
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(base.v[m]),y2:fy(base.v[m]),class:"ax","stroke-dasharray":"5 5"}));
    /* points first, then labels placed greedily: each label takes the first candidate spot
       that stays inside the plot and clears every other label and point */
    var over = function(u,v){ return u[0]<v[2] && v[0]<u[2] && u[1]<v[3] && v[1]<u[3]; };
    var dotB = pts.map(function(p){
      var x = fx(p.n), y = fy(p.v), r = (p.me?7:5.4) + 2; return [x-r,y-r,x+r,y+r]; });
    pts.forEach(function(p){
      svg.appendChild(el("circle",{cx:fx(p.n),cy:fy(p.v),r:p.me?7:5.4,
        fill:css(p.me?"--s3":"--mute"),stroke:css("--surface"),"stroke-width":1.6}));
    });
    var bl = el("text",{x:L+iw,y:fy(base.v[m])+15,class:"tick","text-anchor":"end"},
      "Qwen2.5-VL-7B base, "+fmt(base.v[m],MDEC[m]));
    svg.appendChild(bl);
    var bw0 = textW(bl, 11.5), placed = [[L+iw-bw0-2, fy(base.v[m])+3, L+iw+2, fy(base.v[m])+18]];
    var order = pts.map(function(p,i){ return i; })
      .sort(function(x,y){ return (pts[y].me?1:0)-(pts[x].me?1:0) || pts[x].n-pts[y].n; });
    order.forEach(function(i){
      var p = pts[i], px = fx(p.n), py = fy(p.v);
      var t = el("text",{class:"tick", style:p.me?"font-weight:700;fill:"+css("--s3"):"fill:var(--ink)"},
        (p.me ? "minimal-edit" : p.name)+" "+fmt(p.v,MDEC[m]));
      svg.appendChild(t);
      var w = textW(t, 11.5), h = 12, pick = null;
      var C = [[px+11,py+4,"start"],[px-11,py+4,"end"],[px,py-11,"middle"],[px,py+20,"middle"],
               [px+9,py-9,"start"],[px+9,py+18,"start"],[px-9,py-9,"end"],[px-9,py+18,"end"]];
      for (var c=0;c<C.length && !pick;c++){
        var q = C[c], x0 = q[2]==="start" ? q[0] : (q[2]==="end" ? q[0]-w : q[0]-w/2);
        var bx = [x0-2, q[1]-h+1, x0+w+2, q[1]+3];
        if (bx[0] < 0 || bx[2] > W || bx[1] < T-4 || bx[3] > T+ih) continue;
        if (placed.some(function(u){ return over(u,bx); })) continue;
        if (dotB.some(function(u,j){ return j!==i && over(u,bx); })) continue;
        pick = [q, bx];
      }
      if (!pick){ var q0 = C[0]; pick = [q0, [q0[0]-2, q0[1]-h+1, q0[0]+w+2, q0[1]+3]]; }
      t.setAttribute("x", pick[0][0].toFixed(1)); t.setAttribute("y", pick[0][1].toFixed(1));
      t.setAttribute("text-anchor", pick[0][2]);
      placed.push(pick[1]);
    });
    pts.forEach(function(p){
      var hit = el("circle",{cx:fx(p.n),cy:fy(p.v),r:12,fill:"transparent"});
      hit.addEventListener("mousemove", function(ev){
        tipShow("<em>"+escH(p.me ? "minimal-edit (ours)" : p.name)+" &middot; "+p.train+" training examples</em><br>"
          + swatch(css(p.me?"--s3":"--mute"))+METRIC[m]+" &nbsp;<b>"+fmt(p.v,MDEC[m])+"</b>", ev.clientX, ev.clientY);
      });
      hit.addEventListener("mouseleave", tipHide);
      svg.appendChild(hit);
    });
    var best = Q.reduce(function(a,r){ return r.v[m] > a.v[m] ? r : a; }, Q[0]);
    var me = Q[Q.length-1];
    cap.innerHTML = METRIC[m]+" on the Qwen2.5-VL-7B backbone against training-set size; sizes add up "
      + "the datasets each checkpoint lists. The dashed line is the untrained model. <b>"
      + (best===me ? "Minimal-edit distillation leads at "+fmt(me.v[m],MDEC[m])+" with 1.8K training problems."
                   : escH(best.name)+" leads at "+fmt(best.v[m],MDEC[m])+"; minimal-edit distillation scores "
                     + fmt(me.v[m],MDEC[m])+".") + "</b>";
  }
  btnRow($("q25-metric"), METRIC.map(function(n,i){ return {label:n, value:i}; }), 0,
    function(v){ S.m = v; draw(); }, true);
  draw();
  reflow(svg, draw);
  var rk = [0,1,2,3,4,5].map(function(j){ return ranks(Q.map(function(r){ return r.v[j]; })); });
  table($("q25-tab"), ["model","training examples"].concat(METRIC), Q.map(function(r,i){
    return {cls:i===Q.length-1?"hl":null, cells:[r.name, r.train==="--" ? "none" : r.train]
      .concat(r.v.map(function(v,j){ return {v:fmt(v,MDEC[j]), cls:rk[j](v)}; }))};
  }));
})();

/* ════════════ 8. ablation configurations ════════════ */
(function(){
  var name = function(n){ return n.replace(/\bME\b/,"minimal-edit"); };
  var host = $("cfg-tab"), t = document.createElement("thead"), tr = document.createElement("tr");
  [["configuration",""],["minimal-edit teacher","c"],["task reward","c"],["corrective mask","c"]].forEach(function(h){
    tr.appendChild(tag("th", h[1]||null, h[0])); });
  t.appendChild(tr); host.appendChild(t);
  var tb = document.createElement("tbody");
  D.ablcfg.forEach(function(r){
    var x = document.createElement("tr");
    if (r.name==="full method") x.className = "hl";
    x.appendChild(tag("td", null, name(r.name)));
    r.v.forEach(function(v){
      x.appendChild(tag("td", v===1||v==="R" ? "ck" : "xx", v===1 ? "\u2713" : (v==="R" ? "random 2%" : "\u2717")));
    });
    tb.appendChild(x);
  });
  host.appendChild(tb);
})();

/* ════════════ 9. ablation training dynamics ════════════ */
(function(){
  var A = D.dyn, svg = $("ab-svg"), cap = $("ab-cap"), S = {m:"entropy"};
  var COL = ["--a1","--a2","--a3","--s3","--a5"], shown = A.runs.map(function(){ return true; });
  var KN = [[-9,0],[0,0.62],[0.15,0.66],[0.5,1]];
  var interp = function(v){
    if (v <= KN[0][0]) return 0;
    for (var i=1;i<KN.length;i++) if (v <= KN[i][0])
      return KN[i-1][1] + (v-KN[i-1][0])/(KN[i][0]-KN[i-1][0])*(KN[i][1]-KN[i-1][1]);
    return 1;
  };
  var CFG = {
    entropy:{y:function(v){ return (Math.log(Math.max(v,0.11))-Math.log(0.11))/(Math.log(14)-Math.log(0.11)); },
             ticks:[0.2,0.5,1,2,5,10], tf:function(v){ return String(v); }, vf:function(v){ return fmt(v,3); },
             label:"policy entropy (log scale)"},
    length:{y:function(v){ return v/2200; }, ticks:[0,500,1000,1500,2000], tf:String,
            vf:function(v){ return fmt(v,0)+" tokens"; }, label:"mean response length", rule:2048},
    loss:{y:interp, ticks:[-8,-6,-4,-2,0,0.2,0.3,0.4,0.5], tf:function(v){ return v>0 ? v.toFixed(1) : String(v).replace("-","\u2212"); },
          vf:function(v){ return sgn(v,3); }, label:"distillation loss (compressed below zero)"}};
  var CAP = {
    entropy:"Policy entropy on a log scale, Qwen3-VL-2B student with the 8B teacher. <b>The three runs without "
      + "the corrective mask explode and were stopped; without task reward, entropy collapses. Only the full method stays stable.</b>",
    length:"Mean response length. The runs without the corrective mask shorten sharply before they are stopped. "
      + "<b>Without task reward, responses grow until they hit the 2048-token generation limit.</b>",
    loss:"Distillation loss over the first 50 steps; the vertical scale is compressed below zero. <b>Without the "
      + "corrective mask, preserved tokens with negative \\(k_t\\) dominate and the loss falls toward \u22128; with the "
      + "mask it stays small and positive.</b>"};
  var host = $("ab-runs");
  A.runs.forEach(function(rn,i){
    var b = tag("button"); b.type = "button";
    b.innerHTML = '<i class="chip" style="background:'+css(COL[i])+'"></i>';
    b.appendChild(document.createTextNode(rn));
    b.setAttribute("aria-pressed","true");
    b.onclick = function(){ shown[i] = !shown[i]; b.setAttribute("aria-pressed", String(shown[i])); draw(); };
    host.appendChild(b);
  });
  function draw(){
    clear(svg);
    var c = CFG[S.m], xmax = A.xmax[S.m], ser = A.series[S.m], nw = narrowW(svg);
    var W = nw || 680, H = nw ? Math.round(nw*0.85) : 330, L = nw ? 38 : 50, R = 12, T = 22, B = 40,
        iw = W-L-R, ih = H-T-B;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var fx = function(v){ return L + v/xmax*iw; };
    var fy = function(v){ return T + ih - c.y(v)*ih; };
    c.ticks.forEach(function(v){
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:v===0&&S.m==="loss"?"ax":"gl"}));
      svg.appendChild(el("text",{x:L-8,y:fy(v)+4,class:"tick","text-anchor":"end"}, c.tf(v)));
    });
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:T+ih,y2:T+ih,class:"ax"}));
    var xt = xmax===50 ? [0,10,20,30,40,50] : [0,25,50,75,100,125,150];
    xt.filter(function(v){ return v<=xmax; }).forEach(function(v){
      svg.appendChild(el("text",{x:fx(v),y:T+ih+17,class:"tick","text-anchor":"middle"}, String(v)));
    });
    svg.appendChild(el("text",{x:L+iw/2,y:H-4,class:"tick","text-anchor":"middle"},"training step"));
    svg.appendChild(el("text",{x:0,y:T-10,class:"tick","text-anchor":"start"}, c.label));
    if (c.rule){
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(c.rule),y2:fy(c.rule),class:"ax","stroke-dasharray":"5 5"}));
      svg.appendChild(el("text",{x:L+6,y:fy(c.rule)-6,class:"tick"},"generation limit"));
    }
    /* long runs first so the short ones stay visible; the full method on top */
    var order = ser.map(function(s,i){ return i; }).filter(function(i){ return shown[i]; })
      .sort(function(a,b){ return (a===3) - (b===3) || ser[b].length - ser[a].length; });
    order.forEach(function(i){
      var pts = ser[i];
      var d = pts.map(function(p,k){ return (k?"L":"M")+fx(p[0]).toFixed(2)+" "+fy(p[1]).toFixed(2); }).join(" ");
      svg.appendChild(el("path",{d:d, class:"ln"+(i===3?" lead":""), stroke:css(COL[i]),
        "stroke-width":i===3?3.2:2.1, "stroke-opacity":i===3?1:0.92}));
      var last = pts[pts.length-1];
      if (last[0] < xmax - 2)
        svg.appendChild(el("circle",{cx:fx(last[0]),cy:fy(last[1]),r:3.6,fill:css(COL[i]),stroke:css("--surface"),"stroke-width":1.4}));
    });
    var g = el("g",{opacity:0}), vl = el("line",{y1:T,y2:T+ih,class:"ax"});
    g.appendChild(vl); svg.appendChild(g);
    var hit = el("rect",{x:L,y:T,width:iw,height:ih,fill:"transparent",style:"cursor:crosshair"});
    svg.appendChild(hit);
    hit.addEventListener("mousemove", function(ev){
      var b = svg.getBoundingClientRect(), xv = Math.round(((ev.clientX-b.left)*(W/b.width)-L)/iw*xmax);
      vl.setAttribute("x1",fx(xv)); vl.setAttribute("x2",fx(xv)); g.setAttribute("opacity",1);
      var rows = [];
      order.slice().reverse().forEach(function(i){
        var p = ser[i].filter(function(q){ return q[0]===xv; })[0];
        rows.push(swatch(css(COL[i]))+escH(A.runs[i])+" &nbsp;<b>"+(p ? c.vf(p[1]) : "stopped")+"</b>");
      });
      tipShow("<em>step "+xv+"</em><br>"+rows.join("<br>"), ev.clientX, ev.clientY);
    });
    hit.addEventListener("mouseleave", function(){ g.setAttribute("opacity",0); tipHide(); });
    cap.innerHTML = CAP[S.m];
    typeset(cap);
    armDraw(svg);
  }
  btnRow($("ab-metric"), [{label:"Policy entropy", value:"entropy"},{label:"Response length", value:"length"},
    {label:"Distillation loss", value:"loss"}], 0, function(v){ S.m = v; draw(); }, true);
  draw();
  reflow(svg, draw);
})();

/* ════════════ 10. corrective weight sweep ════════════ */
(function(){
  var C = D.coef, base = D.main2b[0].v, grid = $("coef-grid");
  var sweep = C.filter(function(r){ return !/no ref/.test(r.name); }), noref = C.filter(function(r){ return /no ref/.test(r.name); })[0];
  var lam = sweep.map(function(r){ return parseFloat(r.name); });
  $("coef-leg").innerHTML = key("dot", css("--s3"), "corrective weight sweep")
    + '<b><i class="k-ring" style="border-color:'+css("--s1")+'"></i>\u03bb = 0.01, no reference solution</b>'
    + '<b><i class="dash"></i>base model</b>';
  var svgs = METRIC.map(function(mn, j){
    var box = tag("div","sm"), bi = 0;
    sweep.forEach(function(r,i){ if (r.v[j] > sweep[bi].v[j]) bi = i; });
    box.appendChild(tag("h4",null,mn));
    box.appendChild(tag("p",null,"best "+fmt(sweep[bi].v[j],MDEC[j])+" at \u03bb = "+sweep[bi].name));
    var svg = el("svg",{class:"chart",role:"img","aria-label":mn+" against the corrective weight"});
    box.appendChild(svg); grid.appendChild(box); return svg;
  });
  function panel(svg, j){
    clear(svg);
    var nw = narrowW(svg) || 0;
    var W = nw || 210, H = Math.round(W*0.7), L = 36, R = 8, T = 8, B = 22, iw = W-L-R, ih = H-T-B;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var vals = sweep.map(function(r){ return r.v[j]; }).concat([noref.v[j], base[j]]);
    var lo = Math.min.apply(null,vals), hi = Math.max.apply(null,vals), pad = (hi-lo)*0.12;
    lo -= pad; hi += pad;
    var fx = function(l){ return L + (Math.log(l)-Math.log(0.0007))/(Math.log(0.14)-Math.log(0.0007))*iw; };
    var fy = function(v){ return T + ih - (v-lo)/(hi-lo)*ih; };
    [lo+pad, (lo+hi)/2, hi-pad].forEach(function(v){
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:"gl"}));
      svg.appendChild(el("text",{x:L-5,y:fy(v)+3.5,class:"tick","text-anchor":"end",style:"font-size:9.5px"},
        fmt(v, isPts(j)?0:2)));
    });
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:T+ih,y2:T+ih,class:"ax"}));
    [0.001,0.01,0.1].forEach(function(l){
      svg.appendChild(el("text",{x:fx(l),y:T+ih+14,class:"tick","text-anchor":"middle",style:"font-size:9.5px"}, String(l)));
    });
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(base[j]),y2:fy(base[j]),class:"ax","stroke-dasharray":"4 4"}));
    var d = sweep.map(function(r,i){ return (i?"L":"M")+fx(lam[i]).toFixed(2)+" "+fy(r.v[j]).toFixed(2); }).join(" ");
    svg.appendChild(el("path",{d:d,class:"ln",stroke:css("--s3"),"stroke-width":2}));
    sweep.forEach(function(r,i){
      svg.appendChild(el("circle",{cx:fx(lam[i]),cy:fy(r.v[j]),r:lam[i]===0.01?4.6:3.4,fill:css("--s3"),
        stroke:css("--surface"),"stroke-width":1.4}));
    });
    svg.appendChild(el("circle",{cx:fx(0.01),cy:fy(noref.v[j]),r:4.2,fill:css("--surface"),stroke:css("--s1"),"stroke-width":2}));
    var hit = el("rect",{x:L,y:T,width:iw,height:ih,fill:"transparent"});
    hit.addEventListener("mousemove", function(ev){
      tipShow("<em>"+METRIC[j]+"</em><br>"+sweep.map(function(r){
        return swatch(css("--s3"))+"\u03bb = "+r.name+" &nbsp;<b>"+fmt(r.v[j],MDEC[j])+"</b>"; }).join("<br>")
        + "<br>"+swatch(css("--s1"),1)+"no reference solution &nbsp;<b>"+fmt(noref.v[j],MDEC[j])+"</b>"
        + "<br><em>base model "+fmt(base[j],MDEC[j])+"</em>", ev.clientX, ev.clientY);
    });
    hit.addEventListener("mouseleave", tipHide);
    svg.appendChild(hit);
    armDraw(svg);
  }
  function draw(){ svgs.forEach(function(s,j){ panel(s,j); }); }
  draw();
  reflow(grid, draw);
  var rk = [0,1,2,3,4,5].map(function(j){ return ranks(C.map(function(r){ return r.v[j]; })); });
  table($("coef-tab"), ["\u03bb"].concat(METRIC), [{name:"base model", v:base, base:1}].concat(C).map(function(r){
    return {cls:r.name==="0.01"?"hl":(r.base?"":null), cells:[r.name].concat(r.v.map(function(v,j){
      return {v:fmt(v,MDEC[j]), cls:r.base?null:rk[j](v)}; }))};
  }));
})();

/* ════════════ 11. compute ════════════ */
(function(){
  var P = D.compute, svg = $("cost-svg"), cap = $("cost-cap"), inp = $("cost-w"), out = $("cost-wv");
  var CFGS = [{k:"2b", name:"2B student, 8B teacher", col:"--s1"}, {k:"8b", name:"8B student, 32B teacher", col:"--s3"}];
  var ratio = function(p, w){ return 1 + 2*p.r*(w*(p.Pt+2*p.R) - p.D)/(2*p.R + (10+2*p.r)*p.D); };
  var wstar = function(p){ return p.D/(p.Pt+2*p.R); };
  var built = null;
  function build(){
    clear(svg);
    var nw = narrowW(svg);
    var W = nw || 680, H = nw ? Math.round(nw*0.85) : 310, L = nw ? 40 : 50, R = nw ? 10 : 16, T = 18, B = 40,
        iw = W-L-R, ih = H-T-B, y0 = 0.5, y1 = 1.85;
    svg.setAttribute("viewBox","0 0 "+W+" "+H);
    var fx = function(w){ return L + w*iw; }, fy = function(v){ return T + ih - (v-y0)/(y1-y0)*ih; };
    [0.6,0.8,1.0,1.2,1.4,1.6,1.8].forEach(function(v){
      svg.appendChild(el("line",{x1:L,x2:L+iw,y1:fy(v),y2:fy(v),class:v===1?"ax":"gl"}));
      svg.appendChild(el("text",{x:L-8,y:fy(v)+4,class:"tick","text-anchor":"end"}, v.toFixed(1)+"\u00d7"));
    });
    svg.appendChild(el("text",{x:L+6,y:fy(1)-7,class:"tick"},"naive OPD"));
    [0,0.2,0.4,0.6,0.8,1].forEach(function(w){
      svg.appendChild(el("text",{x:fx(w),y:T+ih+17,class:"tick","text-anchor":"middle"}, w.toFixed(1)));
    });
    svg.appendChild(el("line",{x1:L,x2:L+iw,y1:T+ih,y2:T+ih,class:"ax"}));
    svg.appendChild(el("text",{x:L+iw/2,y:H-4,class:"tick","text-anchor":"middle"},"share of incorrect rollouts w"));
    svg.appendChild(el("text",{x:0,y:T-6,class:"tick","text-anchor":"start"},"compute vs naive OPD"));
    CFGS.forEach(function(c){
      var p = P[c.k], d = "";
      for (var i=0;i<=100;i++){ var w = i/100; d += (i?"L":"M")+fx(w).toFixed(2)+" "+fy(ratio(p,w)).toFixed(2); }
      svg.appendChild(el("path",{d:d,class:"ln",stroke:css(c.col),"stroke-width":2.4}));
      var ws = wstar(p);
      svg.appendChild(el("circle",{cx:fx(ws),cy:fy(1),r:4,fill:css("--surface"),stroke:css(c.col),"stroke-width":2}));
      var mw = p.w, mv = ratio(p, mw);
      svg.appendChild(el("circle",{cx:fx(mw),cy:fy(mv),r:6,fill:css(c.col),stroke:css("--surface"),"stroke-width":2}));
      var up = c.k==="2b";
      var lbl = (nw ? (c.k==="2b"?"2B run ":"8B run ") : (c.k==="2b"?"2B run, ":"8B run, "))
        + mv.toFixed(3)+"\u00d7";
      var t = el("text",{x:fx(mw)+(up?-10:10), y:fy(mv)+(up?-10:18), class:"tick",
        "text-anchor":up?"end":"start", style:"font-weight:700;fill:"+css(c.col)}, lbl);
      svg.appendChild(t);
    });
    var vline = el("line",{y1:T,y2:T+ih,class:"ax mv","stroke-dasharray":"3 4"});
    var dots = CFGS.map(function(c){ var d = el("circle",{r:4.2,fill:css(c.col),class:"mv",stroke:css("--surface"),"stroke-width":1.5}); return d; });
    svg.appendChild(vline); dots.forEach(function(d){ svg.appendChild(d); });
    return {fx:fx, fy:fy, vline:vline, dots:dots};
  }
  function paint(){
    if (!built) built = build();
    var w = parseFloat(inp.value);
    out.textContent = w.toFixed(3);
    built.vline.setAttribute("x1", built.fx(w)); built.vline.setAttribute("x2", built.fx(w));
    var r = CFGS.map(function(c,i){
      var v = ratio(P[c.k], w);
      built.dots[i].setAttribute("cx", built.fx(w)); built.dots[i].setAttribute("cy", built.fy(v));
      return v;
    });
    var pc = function(v){ var d = (v-1)*100; return (d>=0 ? d.toFixed(1)+"% more" : (-d).toFixed(1)+"% less"); };
    cap.innerHTML = "Per-step compute of minimal-edit distillation relative to naive OPD, from the paper's "
      + "FLOP model with the response and prompt lengths measured in each run. Filled points are the "
      + "measured runs; open points mark break-even, \\(w^* = "+wstar(P["2b"]).toFixed(3)+"\\) for the 2B run "
      + "and "+wstar(P["8b"]).toFixed(3)+" for the 8B run. At \\(w = "+w.toFixed(3)+"\\): <b>"+CFGS[0].name+", "+r[0].toFixed(3)+"\u00d7 ("
      + pc(r[0])+"); "+CFGS[1].name+", "+r[1].toFixed(3)+"\u00d7 ("+pc(r[1])+").</b>";
    typeset(cap);
  }
  inp.addEventListener("input", paint);
  paint();
  reflow(svg, function(){ built = null; paint(); });
})();

/* ════════════ stat counters ════════════ */
(function(){
  var ns = [].slice.call(document.querySelectorAll(".stat b[data-count]"));
  if (RM || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var n = e.target, target = parseFloat(n.dataset.count), dec = parseInt(n.dataset.dec||"2",10),
          pre = n.dataset.prefix||"", suf = n.dataset.suffix||"", t0 = null;
      function frame(ts){
        if (t0===null) t0 = ts;
        var p = Math.min(1,(ts-t0)/850), e2 = 1-Math.pow(1-p,3);
        n.textContent = pre + (target*e2).toFixed(dec) + suf;
        if (p<1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }, {threshold:0.5});
  ns.forEach(function(n){ io.observe(n); });
})();

/* ════════════ wide tables get a scroll cue ════════════ */
(function(){
  function sync(n){
    var over = n.scrollWidth > n.clientWidth + 2;
    n.classList.toggle("ovf", over);
    n.classList.toggle("end", over && n.scrollLeft + n.clientWidth >= n.scrollWidth - 2);
    var fig = n.closest("figure") || n.parentElement;
    if (fig) fig.classList.toggle("has-ovf", over);
  }
  var els = [].slice.call(document.querySelectorAll(".scroll"));
  els.forEach(function(n){
    var s = document.createElement("div");
    s.className = "scrollnote";
    s.textContent = n.classList.contains("ov-wrap") ? "scroll sideways to see the whole diagram"
                                                    : "scroll sideways for the rest of the columns";
    n.parentNode.insertBefore(s, n.nextSibling);
    n.addEventListener("scroll", function(){ sync(n); }, {passive:true});
  });
  var all = function(){ els.forEach(sync); };
  all();
  window.addEventListener("resize", all);
  document.addEventListener("toggle", all, true);
  if (window.ResizeObserver){ var ro = new ResizeObserver(all); els.forEach(function(e){ ro.observe(e); }); }
})();

/* ════════════ copy BibTeX ════════════ */
(function(){
  var b = $("cite-copy"), pre = $("bibtex");
  b.onclick = function(){
    var done = function(){ b.textContent = "Copied"; setTimeout(function(){ b.textContent = "Copy"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(done, function(){});
    else { var r = document.createRange(); r.selectNodeContents(pre); var s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand("copy"); done(); }
  };
})();

})();
